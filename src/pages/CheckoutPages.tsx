import { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  CreditCard,
  Globe,
  Lock,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useStore } from '../context/StoreContext';
import { formatPrice } from '../data/seedCatalog';
import { ArtworkCover } from '../components/ArtworkCover';

export function CheckoutPage() {
  const {
    user,
    signInWithGoogle,
    cart,
    appliedCoupon,
    applyCouponCode,
    removeCoupon,
    gateways,
    navigate,
    pushToast,
    clearCart,
  } = useStore();

  const [provider, setProvider] = useState<'stripe' | 'paypal' | 'local_gateway'>('stripe');
  const [couponInput, setCouponInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState<{ kind: 'info' | 'error'; text: string; orderNumber?: string } | null>(null);

  const subtotal = cart.reduce((s, i) => s + i.price, 0);
  const discount = appliedCoupon
    ? Number(((subtotal * appliedCoupon.discountPercent) / 100).toFixed(2))
    : 0;
  const total = Math.max(0.5, Number((subtotal - discount).toFixed(2)));

  if (cart.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-display font-bold text-2xl text-white">Your cart is empty</h1>
        <p className="text-sm text-slate-400">Add a track or license before proceeding to checkout.</p>
        <button
          type="button"
          onClick={() => navigate('/store')}
          className="px-6 py-3 rounded-full mw-purple-btn text-white text-sm font-semibold"
        >
          Browse Music Store
        </button>
      </div>
    );
  }

  const handleCheckout = async () => {
    if (!user) {
      await signInWithGoogle();
      return;
    }
    if (!user.emailVerified) {
      setNotice({ kind: 'error', text: 'Please verify your email address before placing an order.' });
      return;
    }

    setSubmitting(true);
    setNotice(null);
    const orderId = `ord_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const orderNumber = `MW-${Date.now().toString().slice(-6)}`;

    try {
      // 1. Always create the order record as 'pending' in Firestore first
      await setDoc(doc(db, 'orders', orderId), {
        userId: user.uid,
        customerEmail: user.email || '',
        orderNumber,
        status: 'pending',
        currency: 'USD',
        subtotal: Number(subtotal.toFixed(2)),
        discountAmount: discount,
        couponCode: appliedCoupon?.code || '',
        totalAmount: total,
        paymentProvider: provider,
        paymentReference: '',
        itemsCount: cart.length,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      // Write order line items subcollection (checks product existence in rules)
      for (let idx = 0; idx < cart.length; idx++) {
        const item = cart[idx];
        try {
          await setDoc(doc(db, 'orders', orderId, 'items', `item_${idx + 1}`), {
            orderId,
            userId: user.uid,
            productId: item.product.id,
            title: item.product.title.slice(0, 120),
            artistName: item.product.artistName.slice(0, 100),
            licenseType: item.licenseType,
            price: item.price,
            coverUrl: (item.product.coverUrl || '').slice(0, 500),
          });
        } catch (itemErr) {
          console.warn('Order item sync deferred (initialize catalog in Admin first):', itemErr);
        }
      }

      // 2. Call server-side payment session creation (never fakes payment success)
      const idToken = await user.getIdToken();
      const resp = await fetch('/api/payments/create-checkout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          orderId,
          orderNumber,
          provider,
          currency: 'USD',
          totalAmount: total,
          items: cart.map((item) => ({
            productId: item.product.id,
            title: item.product.title,
            licenseType: item.licenseType,
            price: item.price,
          })),
        }),
      });

      const data = (await resp.json()) as {
        configured?: boolean;
        checkoutUrl?: string | null;
        error?: string;
      };

      if (resp.ok && data.checkoutUrl) {
        clearCart();
        window.location.href = data.checkoutUrl;
        return;
      }

      setNotice({
        kind: 'info',
        orderNumber,
        text:
          data.error ||
          'Live payment credentials are not configured yet. Your order was saved as Pending — add STRIPE_SECRET_KEY or PAYPAL_CLIENT_ID / PAYPAL_CLIENT_SECRET in server environment secrets to activate live checkout.',
      });
      pushToast(`Order ${orderNumber} saved as pending.`, 'info');
    } catch (error) {
      console.error('Checkout error:', error);
      setNotice({
        kind: 'error',
        text: 'Could not start checkout right now. Please confirm you are signed in and try again.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-[1160px] mx-auto px-4 lg:px-6 py-10 space-y-8">
      <div>
        <h1 className="font-display font-bold text-3xl text-white">Secure Checkout</h1>
        <p className="text-sm text-slate-400 mt-1">
          Orders are verified server-side. No raw card details ever touch Music World servers.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-6">
          {/* Account Verification Step */}
          <div className="rounded-2xl bg-[#131322] border border-white/[0.08] p-5 space-y-3">
            <h2 className="font-display font-semibold text-base text-white">1. Customer Account</h2>
            {user ? (
              <div className="flex items-center justify-between text-sm">
                <div>
                  <p className="text-white font-medium">{user.displayName || 'Customer'}</p>
                  <p className="text-xs text-slate-400">{user.email}</p>
                </div>
                <span className="inline-flex items-center gap-1 text-xs text-emerald-300 font-medium">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Verified</span>
                </span>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-slate-400">Sign in so your purchased licenses attach to your library.</p>
                <button
                  type="button"
                  onClick={() => void signInWithGoogle()}
                  className="px-4 py-2 rounded-lg mw-purple-btn text-white text-xs font-semibold cursor-pointer"
                >
                  Sign in with Google
                </button>
              </div>
            )}
          </div>

          {/* Payment Method Selection */}
          <div className="rounded-2xl bg-[#131322] border border-white/[0.08] p-5 space-y-4">
            <h2 className="font-display font-semibold text-base text-white">2. Payment Gateway</h2>
            <div className="space-y-3">
              {[
                {
                  id: 'stripe' as const,
                  title: 'Stripe Checkout (Debit / Credit Cards)',
                  desc: 'Visa, Mastercard, Amex via hosted Stripe Checkout',
                  configured: gateways?.stripe?.configured ?? false,
                  icon: CreditCard,
                },
                {
                  id: 'paypal' as const,
                  title: 'PayPal Checkout',
                  desc: 'Server-verified PayPal Orders & Capture API',
                  configured: gateways?.paypal?.configured ?? false,
                  icon: Wallet,
                },
                {
                  id: 'local_gateway' as const,
                  title: gateways?.local_gateway?.label || 'Local Payment Gateway',
                  desc: 'Configurable regional provider adapter (e.g. SSLCommerz, Razorpay, bKash)',
                  configured: gateways?.local_gateway?.configured ?? false,
                  icon: Globe,
                },
              ].map((opt) => {
                const Icon = opt.icon;
                const active = provider === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setProvider(opt.id)}
                    className={`w-full p-4 rounded-xl border text-left flex items-center gap-3.5 transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#7C3AED]/15 border-[#8B3DFF]'
                        : 'bg-[#18182a] border-white/10 hover:border-white/25'
                    }`}
                  >
                    <span className="w-10 h-10 rounded-lg bg-white/5 flex items-center justify-center shrink-0 text-[#A855F7]">
                      <Icon className="w-5 h-5" />
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm text-white">{opt.title}</p>
                      <p className="text-xs text-slate-400 mt-0.5">{opt.desc}</p>
                    </div>
                    <span className={`text-[11px] font-medium shrink-0 ${opt.configured ? 'text-emerald-400' : 'text-amber-300'}`}>
                      {opt.configured ? 'Live' : 'Setup Needed'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {notice && (
            <div
              className={`rounded-2xl p-4 border text-sm flex items-start gap-3 ${
                notice.kind === 'error'
                  ? 'bg-rose-500/10 border-rose-500/35 text-rose-200'
                  : 'bg-amber-500/10 border-amber-500/35 text-amber-100'
              }`}
            >
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
              <div className="space-y-1.5">
                {notice.orderNumber && (
                  <p className="font-semibold text-white">Pending Order {notice.orderNumber}</p>
                )}
                <p className="leading-relaxed">{notice.text}</p>
                {notice.orderNumber && (
                  <button
                    type="button"
                    onClick={() => navigate('/dashboard/orders')}
                    className="underline font-semibold text-white text-xs"
                  >
                    View Order in Dashboard
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Summary */}
        <aside className="lg:col-span-5 rounded-2xl bg-[#131322] border border-white/[0.08] p-5 space-y-5">
          <h2 className="font-display font-semibold text-base text-white">Order Summary</h2>
          <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
            {cart.map((item) => (
              <div key={item.product.id} className="flex items-center gap-3">
                <div className="w-14 h-11 rounded-lg overflow-hidden shrink-0">
                  <ArtworkCover
                    coverUrl={item.product.coverUrl}
                    coverTheme={item.product.coverTheme}
                    title={item.product.title}
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-white truncate">{item.product.title}</p>
                  <p className="text-xs text-slate-400 capitalize">{item.licenseType} license</p>
                </div>
                <span className="text-sm font-semibold text-white tabular-nums">
                  {formatPrice(item.price)}
                </span>
              </div>
            ))}
          </div>

          <div className="flex gap-2 pt-3 border-t border-white/10">
            <input
              type="text"
              value={couponInput}
              onChange={(e) => setCouponInput(e.target.value)}
              placeholder="Coupon (MUSIC20)"
              className="flex-1 px-3 py-2 rounded-lg bg-[#19192b] border border-white/10 text-sm text-white uppercase placeholder:normal-case"
            />
            <button
              type="button"
              onClick={async () => {
                const res = await applyCouponCode(couponInput);
                pushToast(res.message, res.ok ? 'success' : 'error');
                if (res.ok) setCouponInput('');
              }}
              className="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-sm font-semibold text-white"
            >
              Apply
            </button>
          </div>
          {appliedCoupon && (
            <div className="flex justify-between text-xs text-purple-200">
              <span>Applied: {appliedCoupon.code} (-{appliedCoupon.discountPercent}%)</span>
              <button type="button" onClick={removeCoupon} className="underline">Remove</button>
            </div>
          )}

          <div className="space-y-2 text-sm pt-3 border-t border-white/10">
            <div className="flex justify-between text-slate-400">
              <span>Subtotal</span>
              <span className="text-white tabular-nums">{formatPrice(subtotal)}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-emerald-400">
                <span>Discount</span>
                <span className="tabular-nums">-{formatPrice(discount)}</span>
              </div>
            )}
            <div className="flex justify-between text-lg font-bold text-white pt-2 border-t border-white/10">
              <span>Total (USD)</span>
              <span className="tabular-nums">{formatPrice(total)}</span>
            </div>
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={() => void handleCheckout()}
            className="w-full py-3.5 rounded-xl mw-purple-btn text-white font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            <Lock className="w-4 h-4" />
            <span>{submitting ? 'Preparing Secure Checkout...' : `Pay ${formatPrice(total)}`}</span>
          </button>

          <p className="flex items-center justify-center gap-1.5 text-xs text-slate-400">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>Server-verified payment & expiring download links</span>
          </p>
        </aside>
      </div>
    </div>
  );
}

export function SuccessPage() {
  const { user, navigate } = useStore();
  const [status, setStatus] = useState<'verifying' | 'verified' | 'unverified'>('verifying');
  const [detail, setDetail] = useState('Verifying payment with the payment provider...');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const provider = params.get('provider');
    const sessionId = params.get('session_id');
    const token = params.get('token');

    if (!user) return;

    const verify = async () => {
      try {
        const idToken = await user.getIdToken();
        if (provider === 'stripe' && sessionId) {
          const resp = await fetch('/api/payments/verify-stripe', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${idToken}` },
            body: JSON.stringify({ sessionId }),
          });
          const data = (await resp.json()) as { verified?: boolean; error?: string };
          if (resp.ok && data.verified) {
            setStatus('verified');
            setDetail('Stripe confirmed your payment. Your order is verified.');
          } else {
            setStatus('unverified');
            setDetail(data.error || 'Stripe has not confirmed this payment yet.');
          }
        } else if (provider === 'paypal' && token) {
          const resp = await fetch('/api/payments/capture-paypal', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${idToken}` },
            body: JSON.stringify({ paypalOrderId: token }),
          });
          const data = (await resp.json()) as { verified?: boolean; error?: string };
          if (resp.ok && data.verified) {
            setStatus('verified');
            setDetail('PayPal captured your payment. Your order is verified.');
          } else {
            setStatus('unverified');
            setDetail(data.error || 'PayPal capture could not be verified.');
          }
        } else {
          setStatus('unverified');
          setDetail('No verifiable payment session was attached to this return URL.');
        }
      } catch {
        setStatus('unverified');
        setDetail('Unable to reach verification endpoint.');
      }
    };
    void verify();
  }, [user]);

  return (
    <div className="max-w-lg mx-auto px-4 py-20 text-center space-y-5">
      <div className="rounded-2xl bg-[#131322] border border-white/10 p-8 space-y-4">
        <div className={`w-14 h-14 rounded-full mx-auto flex items-center justify-center ${
          status === 'verified' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'
        }`}>
          {status === 'verified' ? <CheckCircle2 className="w-7 h-7" /> : <AlertCircle className="w-7 h-7" />}
        </div>
        <h1 className="font-display font-bold text-2xl text-white">
          {status === 'verified' ? 'Payment Verified' : status === 'verifying' ? 'Checking Payment...' : 'Verification Pending'}
        </h1>
        <p className="text-sm text-slate-300">{detail}</p>
        <div className="flex justify-center gap-3 pt-2">
          <button type="button" onClick={() => navigate('/dashboard/library')} className="px-5 py-2.5 rounded-full mw-purple-btn text-white text-sm font-semibold">
            Open Library
          </button>
          <button type="button" onClick={() => navigate('/dashboard/orders')} className="px-5 py-2.5 rounded-full bg-white/10 text-white text-sm font-semibold">
            View Orders
          </button>
        </div>
      </div>
    </div>
  );
}

export function CancelPage() {
  const { navigate } = useStore();
  return (
    <div className="max-w-lg mx-auto px-4 py-20 text-center">
      <div className="rounded-2xl bg-[#131322] border border-white/10 p-8 space-y-4">
        <div className="w-14 h-14 rounded-full bg-rose-500/15 text-rose-300 mx-auto flex items-center justify-center">
          <AlertCircle className="w-7 h-7" />
        </div>
        <h1 className="font-display font-bold text-2xl text-white">Checkout Cancelled</h1>
        <p className="text-sm text-slate-400">
          No payment was captured. Your cart items remain saved if you want to try again.
        </p>
        <div className="flex justify-center gap-3 pt-2">
          <button type="button" onClick={() => navigate('/checkout')} className="px-5 py-2.5 rounded-full mw-purple-btn text-white text-sm font-semibold">
            Return to Checkout
          </button>
          <button type="button" onClick={() => navigate('/store')} className="px-5 py-2.5 rounded-full bg-white/10 text-white text-sm font-semibold">
            Continue Browsing
          </button>
        </div>
      </div>
    </div>
  );
}
