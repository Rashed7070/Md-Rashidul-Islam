import React, { useState } from 'react';
import { ArrowRight, Heart, ShoppingCart, Tag, Trash2, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatPrice } from '../data/seedCatalog';
import { ArtworkCover } from './ArtworkCover';

export function CartDrawer() {
  const {
    cart,
    cartOpen,
    setCartOpen,
    removeFromCart,
    appliedCoupon,
    applyCouponCode,
    removeCoupon,
    navigate,
    wishlist,
    wishlistOpen,
    setWishlistOpen,
    products,
    addToCart,
    toggleWishlist,
    pushToast,
  } = useStore();
  const [couponInput, setCouponInput] = useState('');
  const [couponMsg, setCouponMsg] = useState<string | null>(null);

  const subtotal = cart.reduce((sum, item) => sum + item.price, 0);
  const discount = appliedCoupon
    ? Number(((subtotal * appliedCoupon.discountPercent) / 100).toFixed(2))
    : 0;
  const total = Math.max(0, Number((subtotal - discount).toFixed(2)));

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await applyCouponCode(couponInput);
    setCouponMsg(res.message);
    if (res.ok) {
      setCouponInput('');
      pushToast(res.message, 'success');
    } else {
      pushToast(res.message, 'error');
    }
  };

  return (
    <>
      {/* Cart Slide-over */}
      {cartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="absolute inset-0 bg-black/65 backdrop-blur-sm"
            onClick={() => setCartOpen(false)}
          />
          <aside className="relative z-10 w-full max-w-md bg-[#111120] border-l border-white/10 h-full flex flex-col shadow-2xl">
            <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <ShoppingCart className="w-5 h-5 text-[#A855F7]" />
                <h2 className="font-display font-bold text-lg text-white">
                  Your Cart ({cart.length})
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                aria-label="Close cart"
                className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
              {cart.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-12 gap-3">
                  <div className="w-14 h-14 rounded-full bg-white/5 flex items-center justify-center">
                    <ShoppingCart className="w-6 h-6 text-slate-400" />
                  </div>
                  <p className="text-white font-semibold">Your cart is empty</p>
                  <p className="text-sm text-slate-400 max-w-xs">
                    Browse tracks, test 30-second previews, and add music licenses to your order.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setCartOpen(false);
                      navigate('/store');
                    }}
                    className="mt-2 px-5 py-2.5 rounded-full mw-purple-btn text-white text-sm font-semibold"
                  >
                    Browse Music Store
                  </button>
                </div>
              ) : (
                cart.map((item) => (
                  <div
                    key={item.product.id}
                    className="flex items-center gap-3 p-3 rounded-xl bg-[#18182b] border border-white/[0.06]"
                  >
                    <div className="w-16 h-12 rounded-lg overflow-hidden shrink-0">
                      <ArtworkCover
                        coverUrl={item.product.coverUrl}
                        coverTheme={item.product.coverTheme}
                        title={item.product.title}
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-white truncate">
                        {item.product.title}
                      </p>
                      <p className="text-xs text-slate-400 capitalize truncate">
                        {item.product.artistName} · {item.licenseType} license
                      </p>
                      <p className="text-sm font-bold text-[#A855F7] tabular-nums mt-0.5">
                        {formatPrice(item.price)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.product.id)}
                      aria-label={`Remove ${item.product.title}`}
                      className="p-2 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>

            {cart.length > 0 && (
              <div className="p-5 border-t border-white/10 bg-[#0D0D19] space-y-4">
                <form onSubmit={handleApplyCoupon} className="flex gap-2">
                  <div className="relative flex-1">
                    <Tag className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value)}
                      placeholder="Promo code (e.g. MUSIC20)"
                      className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#171726] border border-white/10 text-sm text-white uppercase placeholder:normal-case focus:outline-none focus:border-[#8B3DFF]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-white text-sm font-semibold whitespace-nowrap"
                  >
                    Apply
                  </button>
                </form>
                {couponMsg && <p className="text-xs text-slate-300">{couponMsg}</p>}
                {appliedCoupon && (
                  <div className="flex items-center justify-between text-xs px-3 py-2 rounded-lg bg-[#7C3AED]/20 border border-[#7C3AED]/40 text-purple-200">
                    <span>
                      Code <strong>{appliedCoupon.code}</strong> ({appliedCoupon.discountPercent}% off)
                    </span>
                    <button
                      type="button"
                      onClick={removeCoupon}
                      className="underline hover:text-white"
                    >
                      Remove
                    </button>
                  </div>
                )}

                <div className="space-y-1.5 text-sm">
                  <div className="flex justify-between text-slate-400">
                    <span>Subtotal</span>
                    <span className="tabular-nums text-white">{formatPrice(subtotal)}</span>
                  </div>
                  {discount > 0 && (
                    <div className="flex justify-between text-emerald-400">
                      <span>Discount</span>
                      <span className="tabular-nums">-{formatPrice(discount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-base font-bold text-white pt-2 border-t border-white/10">
                    <span>Total</span>
                    <span className="tabular-nums">{formatPrice(total)}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setCartOpen(false);
                    navigate('/checkout');
                  }}
                  className="w-full py-3 rounded-xl mw-purple-btn text-white font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Proceed to Checkout</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </aside>
        </div>
      )}

      {/* Wishlist Slide-over */}
      {wishlistOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="absolute inset-0 bg-black/65 backdrop-blur-sm"
            onClick={() => setWishlistOpen(false)}
          />
          <aside className="relative z-10 w-full max-w-md bg-[#111120] border-l border-white/10 h-full flex flex-col shadow-2xl">
            <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Heart className="w-5 h-5 text-rose-400" />
                <h2 className="font-display font-bold text-lg text-white">
                  Saved Wishlist ({wishlist.length})
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setWishlistOpen(false)}
                aria-label="Close wishlist"
                className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
              {wishlist.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-12 gap-3">
                  <div className="w-14 h-14 rounded-full bg-white/5 flex items-center justify-center">
                    <Heart className="w-6 h-6 text-slate-400" />
                  </div>
                  <p className="text-white font-semibold">No saved tracks yet</p>
                  <p className="text-sm text-slate-400 max-w-xs">
                    Tap the heart icon on any track to save it for later.
                  </p>
                </div>
              ) : (
                wishlist.map((item) => {
                  const full = products.find((p) => p.id === item.productId);
                  return (
                    <div
                      key={item.id}
                      className="flex items-center gap-3 p-3 rounded-xl bg-[#18182b] border border-white/[0.06]"
                    >
                      <div className="w-16 h-12 rounded-lg overflow-hidden shrink-0">
                        <ArtworkCover
                          coverUrl={item.coverUrl}
                          coverTheme={full?.coverTheme}
                          title={item.title}
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-white truncate">{item.title}</p>
                        <p className="text-xs text-slate-400 truncate">{item.artistName}</p>
                        <p className="text-sm font-bold text-[#A855F7] tabular-nums">
                          {formatPrice(item.price)}
                        </p>
                      </div>
                      <div className="flex flex-col gap-1.5">
                        {full && (
                          <button
                            type="button"
                            onClick={() => addToCart(full)}
                            className="px-2.5 py-1.5 rounded-lg bg-[#7C3AED] hover:bg-[#8B3DFF] text-white text-xs font-semibold"
                          >
                            Add
                          </button>
                        )}
                        {full && (
                          <button
                            type="button"
                            onClick={() => void toggleWishlist(full)}
                            className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-rose-500/20 text-slate-300 hover:text-rose-300 text-[11px]"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
