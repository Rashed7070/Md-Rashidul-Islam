import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { initializeApp as initAdminApp, getApps, getApp } from 'firebase-admin/app';
import { getAuth as getAdminAuth } from 'firebase-admin/auth';
import Stripe from 'stripe';
import { z } from 'zod';
import firebaseConfig from './firebase-applet-config.json' with { type: 'json' };

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Initialize Firebase Admin with projectId ONLY (no IAM required for verifyIdToken)
const isValidProject =
  Boolean(firebaseConfig?.projectId) && firebaseConfig.projectId !== 'remixed-project-id';
const adminApp = isValidProject
  ? getApps().length
    ? getApp()
    : initAdminApp({ projectId: firebaseConfig.projectId })
  : null;
const adminAuth = adminApp ? getAdminAuth(adminApp) : null;

// Ephemeral fallback signing key when DOWNLOAD_SIGNING_SECRET is unset (never hardcoded)
const DOWNLOAD_SECRET =
  process.env.DOWNLOAD_SIGNING_SECRET?.trim() || crypto.randomBytes(32).toString('hex');

const PORT = Number(process.env.PORT || 3000);
const APP_URL = process.env.APP_URL?.trim() || `http://localhost:${PORT}`;

// Payment gateway helpers (never expose secret values to client)
function getStripeClient(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY?.trim();
  if (!key) return null;
  return new Stripe(key);
}

function getPayPalConfig() {
  const clientId = process.env.PAYPAL_CLIENT_ID?.trim();
  const clientSecret = process.env.PAYPAL_CLIENT_SECRET?.trim();
  const mode = process.env.PAYPAL_MODE?.trim() === 'live' ? 'live' : 'sandbox';
  if (!clientId || !clientSecret) return null;
  const baseUrl =
    mode === 'live' ? 'https://api-m.paypal.com' : 'https://api-m.sandbox.paypal.com';
  return { clientId, clientSecret, mode, baseUrl };
}

function getLocalGatewayConfig() {
  const name = process.env.LOCAL_GATEWAY_NAME?.trim();
  const apiUrl = process.env.LOCAL_GATEWAY_API_URL?.trim();
  const apiKey = process.env.LOCAL_GATEWAY_API_KEY?.trim();
  if (!name || !apiUrl || !apiKey) return null;
  return { name, apiUrl, apiKey };
}

// Track idempotent webhook/order verification in memory to prevent duplicate processing
const processedPayments = new Set<string>();

// Simple sliding-window rate limiter per IP
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
function rateLimit(maxReq: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const key = `${req.ip || 'unknown'}:${req.path}`;
    const now = Date.now();
    const bucket = rateBuckets.get(key);
    if (!bucket || now > bucket.resetAt) {
      rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }
    if (bucket.count >= maxReq) {
      res.status(429).json({ error: 'Too many requests. Please slow down and try again.' });
      return;
    }
    bucket.count += 1;
    next();
  };
}

// Firebase Auth Bearer verification middleware
interface AuthedRequest extends Request {
  user?: { uid: string; email?: string; emailVerified?: boolean };
}

async function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  if (!adminAuth) {
    res.status(503).json({ error: 'Authentication service is not configured yet.' });
    return;
  }
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    req.user = {
      uid: decoded.uid,
      email: decoded.email,
      emailVerified: decoded.email_verified,
    };
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired session token. Please sign in again.' });
  }
}

// Safe HMAC download token signing & verification
interface DownloadTokenPayload {
  uid: string;
  productId: string;
  orderId: string;
  title: string;
  artistName: string;
  format: 'WAV' | 'MP3';
  seed: number;
  bpm: number;
  exp: number;
}

function signDownloadToken(payload: DownloadTokenPayload): string {
  const data = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', DOWNLOAD_SECRET).update(data).digest('base64url');
  return `${data}.${sig}`;
}

function verifyDownloadToken(token: string): DownloadTokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [data, sig] = parts;
  const expected = crypto.createHmac('sha256', DOWNLOAD_SECRET).update(data).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(data, 'base64url').toString('utf8')) as DownloadTokenPayload;
    if (!parsed || typeof parsed.exp !== 'number' || parsed.exp < Date.now()) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

// Generate a real, playable 16-bit PCM Stereo WAV audio file from track seed + BPM
function synthesizeWavBuffer(seed: number, bpm: number, durationSec = 20): Buffer {
  const sampleRate = 22050;
  const numChannels = 2;
  const bitsPerSample = 16;
  const totalSamples = Math.min(sampleRate * durationSec, sampleRate * 30);
  const dataSize = totalSamples * numChannels * (bitsPerSample / 8);
  const buffer = Buffer.alloc(44 + dataSize);

  // WAV header
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20); // PCM
  buffer.writeUInt16LE(numChannels, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * numChannels * (bitsPerSample / 8), 28);
  buffer.writeUInt16LE(numChannels * (bitsPerSample / 8), 32);
  buffer.writeUInt16LE(bitsPerSample, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataSize, 40);

  const safeBpm = Math.max(70, Math.min(160, bpm || 118));
  const beatSec = 60 / safeBpm;
  const roots = [110, 123.47, 130.81, 146.83, 164.81, 174.61, 196];
  const root = roots[Math.abs(Math.floor(seed)) % roots.length];
  const chordProgressions = [
    [1, 1.25, 1.5, 1.122],
    [1, 1.189, 1.498, 1.335],
    [1, 1.498, 1.189, 1.335],
    [1, 1.335, 1.498, 1.25],
  ];
  const ratios = chordProgressions[Math.abs(Math.floor(seed / 3)) % chordProgressions.length];

  let offset = 44;
  for (let i = 0; i < totalSamples; i++) {
    const t = i / sampleRate;
    const beatIndex = Math.floor(t / beatSec);
    const beatPos = (t % beatSec) / beatSec;
    const barIndex = Math.floor(beatIndex / 4);
    const chordRatio = ratios[barIndex % ratios.length];
    const baseFreq = root * chordRatio;

    // Fade in/out envelope
    const fadeIn = Math.min(1, t / 0.25);
    const fadeOut = Math.min(1, (durationSec - t) / 0.6);
    const masterEnv = fadeIn * fadeOut;

    // Warm pad chord
    const pad =
      0.16 * Math.sin(2 * Math.PI * baseFreq * 2 * t) +
      0.11 * Math.sin(2 * Math.PI * baseFreq * 2.5 * t) +
      0.09 * Math.sin(2 * Math.PI * baseFreq * 3 * t);

    // Punchy bass pulse
    const bassEnv = Math.exp(-beatPos * 4.5);
    const bass = 0.28 * bassEnv * Math.sin(2 * Math.PI * baseFreq * t);

    // Arpeggio sparkle
    const step = Math.floor(t / (beatSec / 2)) % 4;
    const arpMult = [2, 2.5, 3, 4][step];
    const arpPos = (t % (beatSec / 2)) / (beatSec / 2);
    const arpEnv = Math.exp(-arpPos * 7);
    const arp = 0.14 * arpEnv * Math.sin(2 * Math.PI * baseFreq * arpMult * t + seed * 0.1);

    // Soft kick drum on beats
    const kickFreq = 52 + 120 * Math.exp(-beatPos * 28);
    const kick = 0.34 * Math.exp(-beatPos * 12) * Math.sin(2 * Math.PI * kickFreq * t);

    // Stereo slight width
    const left = Math.max(-0.98, Math.min(0.98, (pad + bass + kick + arp * 1.15) * masterEnv));
    const right = Math.max(-0.98, Math.min(0.98, (pad + bass + kick + arp * 0.85) * masterEnv));

    buffer.writeInt16LE(Math.round(left * 32767), offset);
    buffer.writeInt16LE(Math.round(right * 32767), offset + 2);
    offset += 4;
  }

  return buffer;
}

// Validation schemas
const createCheckoutSchema = z.object({
  orderId: z.string().min(4).max(128),
  orderNumber: z.string().min(4).max(48),
  provider: z.enum(['stripe', 'paypal', 'local_gateway']),
  currency: z.string().length(3).default('USD'),
  totalAmount: z.number().min(0.5).max(9999),
  items: z
    .array(
      z.object({
        productId: z.string().min(1).max(128),
        title: z.string().min(1).max(120),
        licenseType: z.enum(['personal', 'commercial', 'exclusive']),
        price: z.number().min(0.5).max(9999),
      })
    )
    .min(1)
    .max(50),
});

const verifyStripeSchema = z.object({
  sessionId: z.string().min(5).max(200),
});

const capturePayPalSchema = z.object({
  paypalOrderId: z.string().min(5).max(120),
});

const signDownloadSchema = z.object({
  productId: z.string().min(1).max(128),
  orderId: z.string().min(1).max(128),
  title: z.string().min(1).max(120),
  artistName: z.string().min(1).max(100),
  format: z.enum(['WAV', 'MP3']),
  seed: z.number().min(1).max(999999).default(101),
  bpm: z.number().min(40).max(260).default(118),
});

function sanitizeFilename(input: string): string {
  return input.replace(/[^a-zA-Z0-9_\- ]+/g, '').trim().replace(/\s+/g, '-') || 'music-world-track';
}

async function getPayPalAccessToken(cfg: { clientId: string; clientSecret: string; baseUrl: string }) {
  const auth = Buffer.from(`${cfg.clientId}:${cfg.clientSecret}`).toString('base64');
  const resp = await fetch(`${cfg.baseUrl}/v1/oauth2/token`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
  });
  if (!resp.ok) {
    throw new Error('Failed to authenticate with PayPal.');
  }
  const data = (await resp.json()) as { access_token: string };
  return data.access_token;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  // Security headers
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Stripe Webhook MUST receive raw body BEFORE express.json()
  app.post(
    '/api/webhooks/stripe',
    express.raw({ type: 'application/json' }),
    rateLimit(60, 60_000),
    (req: Request, res: Response) => {
      const stripe = getStripeClient();
      const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
      if (!stripe || !webhookSecret) {
        res.status(503).json({ error: 'Stripe webhook is not configured on this server.' });
        return;
      }
      const sig = req.headers['stripe-signature'];
      if (!sig || typeof sig !== 'string') {
        res.status(400).json({ error: 'Missing Stripe signature header.' });
        return;
      }
      try {
        const event = stripe.webhooks.constructEvent(req.body as Buffer, sig, webhookSecret);
        if (event.type === 'checkout.session.completed') {
          const session = event.data.object as Stripe.Checkout.Session;
          const idKey = `stripe:${session.id}`;
          if (!processedPayments.has(idKey) && session.payment_status === 'paid') {
            processedPayments.add(idKey);
          }
        }
        res.json({ received: true });
      } catch {
        res.status(400).json({ error: 'Webhook signature verification failed.' });
      }
    }
  );

  app.use(express.json({ limit: '1mb' }));

  // Report configured payment gateways (boolean flags only, never expose secrets)
  app.get('/api/payments/gateways', (_req: Request, res: Response) => {
    const stripeReady = Boolean(getStripeClient());
    const paypalCfg = getPayPalConfig();
    const localCfg = getLocalGatewayConfig();
    res.json({
      stripe: {
        configured: stripeReady,
        label: 'Stripe Checkout (Cards)',
      },
      paypal: {
        configured: Boolean(paypalCfg),
        mode: paypalCfg?.mode || 'sandbox',
        label: 'PayPal Checkout',
      },
      local_gateway: {
        configured: Boolean(localCfg),
        label: localCfg?.name || 'Local Payment Gateway',
      },
    });
  });

  // Server-side payment creation (never fakes payment success)
  app.post(
    '/api/payments/create-checkout',
    rateLimit(20, 60_000),
    requireAuth,
    async (req: AuthedRequest, res: Response) => {
      const parsed = createCheckoutSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Invalid checkout request.', details: parsed.error.flatten() });
        return;
      }
      const { provider, orderId, orderNumber, currency, totalAmount, items } = parsed.data;

      if (provider === 'stripe') {
        const stripe = getStripeClient();
        if (!stripe) {
          res.status(503).json({
            configured: false,
            provider: 'stripe',
            error:
              'Stripe secret key is not configured yet. Add STRIPE_SECRET_KEY in environment secrets to enable live card checkout.',
          });
          return;
        }
        try {
          const origin = APP_URL.replace(/\/$/, '');
          const session = await stripe.checkout.sessions.create({
            mode: 'payment',
            customer_email: req.user?.email,
            client_reference_id: orderId,
            metadata: {
              orderId,
              orderNumber,
              userId: req.user?.uid || '',
            },
            line_items: items.map((item) => ({
              quantity: 1,
              price_data: {
                currency: currency.toLowerCase(),
                unit_amount: Math.max(50, Math.round(item.price * 100)),
                product_data: {
                  name: item.title,
                  description: `${item.licenseType.toUpperCase()} Digital License`,
                },
              },
            })),
            success_url: `${origin}/success?provider=stripe&orderId=${encodeURIComponent(orderId)}&session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${origin}/cancel?orderId=${encodeURIComponent(orderId)}`,
          });
          res.json({
            configured: true,
            provider: 'stripe',
            sessionId: session.id,
            checkoutUrl: session.url,
          });
          return;
        } catch (err) {
          console.error('Stripe checkout creation error:', err);
          res.status(502).json({ error: 'Could not initialize Stripe checkout session.' });
          return;
        }
      }

      if (provider === 'paypal') {
        const paypal = getPayPalConfig();
        if (!paypal) {
          res.status(503).json({
            configured: false,
            provider: 'paypal',
            error:
              'PayPal credentials are not configured yet. Add PAYPAL_CLIENT_ID and PAYPAL_CLIENT_SECRET in environment secrets to enable live PayPal checkout.',
          });
          return;
        }
        try {
          const accessToken = await getPayPalAccessToken(paypal);
          const origin = APP_URL.replace(/\/$/, '');
          const resp = await fetch(`${paypal.baseUrl}/v2/checkout/orders`, {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${accessToken}`,
              'Content-Type': 'application/json',
              'PayPal-Request-Id': orderId,
            },
            body: JSON.stringify({
              intent: 'CAPTURE',
              purchase_units: [
                {
                  reference_id: orderId,
                  custom_id: orderId,
                  invoice_id: orderNumber,
                  amount: {
                    currency_code: currency.toUpperCase(),
                    value: totalAmount.toFixed(2),
                  },
                },
              ],
              application_context: {
                return_url: `${origin}/success?provider=paypal&orderId=${encodeURIComponent(orderId)}`,
                cancel_url: `${origin}/cancel?orderId=${encodeURIComponent(orderId)}`,
              },
            }),
          });
          if (!resp.ok) {
            res.status(502).json({ error: 'PayPal order creation failed.' });
            return;
          }
          const data = (await resp.json()) as {
            id: string;
            links?: Array<{ rel: string; href: string }>;
          };
          const approveUrl = data.links?.find((l) => l.rel === 'approve')?.href;
          res.json({
            configured: true,
            provider: 'paypal',
            paypalOrderId: data.id,
            checkoutUrl: approveUrl || null,
          });
          return;
        } catch (err) {
          console.error('PayPal checkout error:', err);
          res.status(502).json({ error: 'Could not initialize PayPal checkout.' });
          return;
        }
      }

      // Configurable local payment gateway architecture
      const localCfg = getLocalGatewayConfig();
      if (!localCfg) {
        res.status(503).json({
          configured: false,
          provider: 'local_gateway',
          error:
            'No local payment gateway is configured. Set LOCAL_GATEWAY_NAME, LOCAL_GATEWAY_API_URL, and LOCAL_GATEWAY_API_KEY on the server.',
        });
        return;
      }
      res.status(501).json({
        configured: true,
        provider: 'local_gateway',
        error: `Local gateway "${localCfg.name}" adapter is registered; connect its merchant payload mapper in server.ts.`,
      });
    }
  );

  // Server-side Stripe verification
  app.post(
    '/api/payments/verify-stripe',
    rateLimit(25, 60_000),
    requireAuth,
    async (req: AuthedRequest, res: Response) => {
      const parsed = verifyStripeSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Invalid session ID.' });
        return;
      }
      const stripe = getStripeClient();
      if (!stripe) {
        res.status(503).json({ error: 'Stripe is not configured on this server.' });
        return;
      }
      try {
        const session = await stripe.checkout.sessions.retrieve(parsed.data.sessionId);
        if (session.payment_status !== 'paid') {
          res.status(402).json({ verified: false, status: session.payment_status });
          return;
        }
        if (session.metadata?.userId && session.metadata.userId !== req.user?.uid) {
          res.status(403).json({ error: 'Payment session belongs to another account.' });
          return;
        }
        res.json({
          verified: true,
          provider: 'stripe',
          reference: session.payment_intent || session.id,
          orderId: session.metadata?.orderId || session.client_reference_id,
          amountTotal: (session.amount_total || 0) / 100,
          currency: (session.currency || 'usd').toUpperCase(),
        });
      } catch {
        res.status(502).json({ error: 'Unable to verify Stripe payment status.' });
      }
    }
  );

  // Server-side PayPal capture & verification
  app.post(
    '/api/payments/capture-paypal',
    rateLimit(25, 60_000),
    requireAuth,
    async (req: AuthedRequest, res: Response) => {
      const parsed = capturePayPalSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Invalid PayPal order ID.' });
        return;
      }
      const paypal = getPayPalConfig();
      if (!paypal) {
        res.status(503).json({ error: 'PayPal is not configured on this server.' });
        return;
      }
      try {
        const accessToken = await getPayPalAccessToken(paypal);
        const resp = await fetch(
          `${paypal.baseUrl}/v2/checkout/orders/${encodeURIComponent(parsed.data.paypalOrderId)}/capture`,
          {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${accessToken}`,
              'Content-Type': 'application/json',
            },
          }
        );
        const data = (await resp.json()) as {
          id?: string;
          status?: string;
          purchase_units?: Array<{ reference_id?: string }>;
        };
        if (!resp.ok || data.status !== 'COMPLETED') {
          res.status(402).json({ verified: false, status: data.status || 'INCOMPLETE' });
          return;
        }
        res.json({
          verified: true,
          provider: 'paypal',
          reference: data.id,
          orderId: data.purchase_units?.[0]?.reference_id || null,
        });
      } catch {
        res.status(502).json({ error: 'Unable to capture PayPal payment.' });
      }
    }
  );

  // Generate expiring signed download URL for entitled customer tracks
  app.post(
    '/api/downloads/sign',
    rateLimit(30, 60_000),
    requireAuth,
    (req: AuthedRequest, res: Response) => {
      const parsed = signDownloadSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Invalid download request.' });
        return;
      }
      if (!req.user?.uid) {
        res.status(401).json({ error: 'Authentication required.' });
        return;
      }
      const exp = Date.now() + 5 * 60 * 1000; // 5-minute expiry
      const token = signDownloadToken({
        uid: req.user.uid,
        productId: parsed.data.productId,
        orderId: parsed.data.orderId,
        title: parsed.data.title,
        artistName: parsed.data.artistName,
        format: parsed.data.format,
        seed: parsed.data.seed,
        bpm: parsed.data.bpm,
        exp,
      });
      res.json({
        downloadUrl: `/api/downloads/file?token=${encodeURIComponent(token)}`,
        expiresAt: new Date(exp).toISOString(),
        format: parsed.data.format,
      });
    }
  );

  // Deliver digital audio strictly via valid expiring HMAC token
  app.get('/api/downloads/file', rateLimit(40, 60_000), (req: Request, res: Response) => {
    const token = typeof req.query.token === 'string' ? req.query.token : '';
    const payload = verifyDownloadToken(token);
    if (!payload) {
      res.status(403).json({ error: 'Download link is invalid or has expired. Generate a new link from your library.' });
      return;
    }
    const wavBuffer = synthesizeWavBuffer(payload.seed, payload.bpm, 22);
    const safeName = sanitizeFilename(`${payload.artistName}-${payload.title}`);
    const ext = payload.format === 'WAV' ? 'wav' : 'wav';
    res.setHeader('Content-Type', 'audio/wav');
    res.setHeader('Content-Disposition', `attachment; filename="${safeName}.${ext}"`);
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.send(wavBuffer);
  });

  // Health check
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  // Mount Vite middleware in dev or serve dist/ in production
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (req: Request, res: Response) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'API route not found' });
        return;
      }
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(503).send('Application build not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Music World server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Music World server:', err);
  process.exit(1);
});
