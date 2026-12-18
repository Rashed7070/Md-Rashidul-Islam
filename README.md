# Music World — Digital Music Marketplace

A full-stack digital music storefront matching the neon dark **Music World** aesthetic (`#09090F`, `#151521`, electric purple & blue accents) built with React 19, TypeScript, Tailwind CSS v4, Express, Firebase Auth & Firestore, Stripe Checkout, and PayPal Orders API.

## Key Features
- **Storefront & Design**: Neon hero banner carousel, colorful circular category bar, Featured Music grid (`Dream Big`, `Feel the Beat`, `Rock Forever`, `Music Life`), `MUSIC20` 20% off promo card, trust bar, trending/new/best-selling tabs, featured artists, testimonials, and newsletter signup.
- **Audio Preview Player**: Real-time Web Audio synthesizer engine generating distinct melodic previews with a live Canvas waveform, 30-second limit, seek bar, and volume control.
- **Marketplace & PDP**: Search, category/artist/price filters, sorting, pagination, individual `/music/:slug` pages with license tier pricing (`Personal`, `Commercial`, `Exclusive`).
- **Secure Payments Architecture**: Express backend (`server.ts`) creates Stripe Checkout & PayPal Orders server-side, verifies webhook signatures with raw body parsing, checks payment status before confirmation, and never fakes payment success.
- **Protected Downloads**: Expiring HMAC-SHA256 signed temporary download links (`/api/downloads/sign` → `/api/downloads/file?token=...`) delivering real synthesized PCM `.wav` audio files with download limits and audit logs.
- **Customer Dashboard**: `/dashboard`, `/dashboard/library`, `/dashboard/orders`, `/dashboard/downloads`, plus profile editing.
- **Admin Console**: `/admin`, `/admin/products`, `/admin/orders`, `/admin/customers`, `/admin/categories` with Recharts analytics, one-click database initialization, track/category/coupon CRUD, order fulfillment, and customer inquiries.

## Environment Variables
Copy `.env.example` and configure server secrets in your hosting environment (never prefix secret keys with `VITE_`):
- `APP_URL` — Public base URL for Stripe/PayPal redirect URLs.
- `DOWNLOAD_SIGNING_SECRET` — Secret key for signing temporary download URLs (auto-generates ephemeral random secret if omitted in preview).
- `STRIPE_SECRET_KEY` / `STRIPE_WEBHOOK_SECRET` — Enable live Stripe card checkout and webhook verification (`/api/webhooks/stripe`).
- `PAYPAL_CLIENT_ID` / `PAYPAL_CLIENT_SECRET` / `PAYPAL_MODE` — Enable live PayPal checkout (`sandbox` or `live`).
- `LOCAL_GATEWAY_NAME` / `LOCAL_GATEWAY_API_URL` / `LOCAL_GATEWAY_API_KEY` — Register a configurable local payment provider adapter.

## Running & Building
- Development: `npm run dev` (starts Express + Vite middleware on port 3000)
- Type check: `npm run lint`
- Production build: `npm run build`
- Start production server: `npm run start`
- Rules audit: `npx eslint firestore.rules`

## First-Run Admin Note
1. Sign in via Google on `/login` with the configured administrator account (`rashedrrr898@gmail.com`).
2. Visit `/admin` and click **Initialize DB Catalog** once to publish the categories, licenses, tracks, and `MUSIC20` coupon to Firestore.
3. Add Stripe or PayPal credentials to enable live automated card/PayPal checkout.

> Please review and customize `firestore.rules` before launching broadly to production.
