import { useState, useEffect } from 'react';
import {
  ArrowLeft,
  Check,
  Heart,
  Lock,
  Pause,
  Play,
  ShieldCheck,
  ShoppingCart,
  Star,
} from 'lucide-react';
import { useStore, getLicenseMultiplier } from '../context/StoreContext';
import { LicenseType } from '../lib/types';
import { formatDuration, formatPrice } from '../data/seedCatalog';
import { ArtworkCover } from '../components/ArtworkCover';
import { TrackCard } from '../components/TrackCard';

export function ProductDetailPage({ slug }: { slug: string }) {
  const {
    products,
    licenses,
    navigate,
    addToCart,
    isWishlisted,
    toggleWishlist,
    activeTrack,
    isPlaying,
    playTrack,
    elapsed,
    previewDuration,
    seekTrack,
  } = useStore();

  const product = products.find((p) => p.slug === slug || p.id === slug);
  const [selectedLicense, setSelectedLicense] = useState<LicenseType>(
    product?.licenseType || 'personal'
  );

  useEffect(() => {
    if (product) setSelectedLicense(product.licenseType);
  }, [product?.id]);

  if (!product) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-display font-bold text-2xl text-white">Track not found</h1>
        <p className="text-sm text-slate-400">
          This release may have been moved or unpublished.
        </p>
        <button
          type="button"
          onClick={() => navigate('/store')}
          className="px-5 py-2.5 rounded-full mw-purple-btn text-white text-sm font-semibold"
        >
          Back to Store
        </button>
      </div>
    );
  }

  const multiplier = getLicenseMultiplier(licenses, selectedLicense);
  const calculatedPrice = Number((product.price * multiplier).toFixed(2));
  const liked = isWishlisted(product.id);
  const playingThis = activeTrack?.id === product.id && isPlaying;
  const pct =
    activeTrack?.id === product.id && previewDuration > 0
      ? Math.min(100, (elapsed / previewDuration) * 100)
      : 0;

  const related = products
    .filter((p) => p.id !== product.id && (p.categoryId === product.categoryId || p.isFeatured))
    .slice(0, 4);

  const handleBuyNow = () => {
    addToCart(product, selectedLicense);
    navigate('/checkout');
  };

  return (
    <div className="max-w-[1380px] mx-auto px-4 lg:px-6 py-10 space-y-12">
      <button
        type="button"
        onClick={() => navigate('/store')}
        className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Music Store</span>
      </button>

      {/* Main Split Module */}
      <div className="grid lg:grid-cols-12 gap-8 items-start">
        {/* Artwork & Interactive Preview */}
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-2xl overflow-hidden border border-white/10 aspect-[4/3] bg-[#141422] relative">
            <ArtworkCover
              coverUrl={product.coverUrl}
              coverTheme={product.coverTheme}
              title={product.title}
              artistName={product.artistName}
            />
            <button
              type="button"
              onClick={() => playTrack(product)}
              aria-label={playingThis ? 'Pause preview' : 'Play 30-second preview'}
              className="absolute bottom-4 right-4 w-14 h-14 rounded-full mw-purple-btn text-white flex items-center justify-center shadow-2xl cursor-pointer"
            >
              {playingThis ? <Pause className="w-6 h-6 fill-current" /> : <Play className="w-6 h-6 fill-current ml-0.5" />}
            </button>
          </div>

          <div className="rounded-2xl bg-[#121220] border border-white/[0.08] p-4 space-y-3">
            <div className="flex items-center justify-between text-xs text-slate-300">
              <span>30-Second Studio Preview</span>
              <span className="tabular-nums text-slate-400">
                {activeTrack?.id === product.id ? formatDuration(elapsed) : '0:00'} / 0:30
              </span>
            </div>
            <div className="relative flex items-center gap-1 h-12">
              {Array.from({ length: 40 }).map((_, i) => {
                const height = 22 + ((Math.sin(i * 0.55 + product.previewSeed) + 1) * 38);
                const filled = (i / 40) * 100 <= pct;
                return (
                  <div
                    key={i}
                    className={`flex-1 rounded-full transition-colors ${
                      filled
                        ? 'bg-gradient-to-t from-[#7C3AED] to-[#3B82F6]'
                        : 'bg-white/15'
                    }`}
                    style={{ height: `${height}%` }}
                  />
                );
              })}
              <input
                type="range"
                min={0}
                max={30}
                step={0.1}
                value={activeTrack?.id === product.id ? elapsed : 0}
                onChange={(e) => {
                  if (activeTrack?.id !== product.id) playTrack(product);
                  seekTrack(Number(e.target.value));
                }}
                aria-label="Seek preview"
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <Lock className="w-3.5 h-3.5 text-[#A855F7]" />
              <span>Full uncompressed WAV/MP3 files unlock securely via temporary signed link after purchase.</span>
            </div>
          </div>
        </div>

        {/* Details & License Purchase Module */}
        <div className="lg:col-span-7 space-y-6">
          <div className="space-y-2">
            <p className="text-xs font-medium text-purple-300">
              {product.categoryName} · {product.bpm || 118} BPM · {product.musicalKey || 'C Minor'} · {formatDuration(product.durationSec)}
            </p>
            <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-white">
              {product.title}
            </h1>
            <div className="flex flex-wrap items-center gap-4 text-sm text-slate-300">
              <span>by <strong className="text-white">{product.artistName}</strong></span>
              <span className="inline-flex items-center gap-1 text-amber-400">
                <Star className="w-4 h-4 fill-current" />
                <strong className="text-white tabular-nums">{(product.rating || 4.8).toFixed(1)}</strong>
                <span className="text-slate-400 tabular-nums">({product.reviewCount || 42} reviews)</span>
              </span>
            </div>
          </div>

          <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
            {product.description}
          </p>

          {/* License Selector */}
          <div className="space-y-3">
            <h2 className="font-display font-semibold text-base text-white">Select License</h2>
            <div className="grid sm:grid-cols-3 gap-3">
              {licenses.map((lic) => {
                const licPrice = Number((product.price * lic.priceMultiplier).toFixed(2));
                const active = selectedLicense === lic.slug;
                return (
                  <button
                    key={lic.id}
                    type="button"
                    onClick={() => setSelectedLicense(lic.slug)}
                    className={`rounded-xl p-4 text-left border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#7C3AED]/18 border-[#8B3DFF]'
                        : 'bg-[#121220] border-white/10 hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-sm text-white">{lic.name}</span>
                      {active && <Check className="w-4 h-4 text-[#A855F7] shrink-0" />}
                    </div>
                    <p className="font-bold text-lg text-white tabular-nums mt-1.5">
                      {formatPrice(licPrice)}
                    </p>
                    <p className="text-xs text-slate-400 mt-1 leading-snug">
                      {lic.streamingLimit}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Purchase CTA Row */}
          <div className="rounded-2xl bg-[#121220] border border-white/[0.08] p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs text-slate-400">Selected Total</p>
              <p className="font-display font-extrabold text-3xl text-white tabular-nums">
                {formatPrice(calculatedPrice)}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => void toggleWishlist(product)}
                aria-label="Toggle wishlist"
                className={`p-3 rounded-xl border transition-colors cursor-pointer ${
                  liked
                    ? 'bg-rose-500/20 border-rose-500 text-rose-300'
                    : 'bg-white/5 border-white/15 text-white hover:bg-white/10'
                }`}
              >
                <Heart className={`w-5 h-5 ${liked ? 'fill-current' : ''}`} />
              </button>
              <button
                type="button"
                onClick={() => addToCart(product, selectedLicense)}
                className="px-5 py-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                <ShoppingCart className="w-4 h-4" />
                <span>Add to Cart</span>
              </button>
              <button
                type="button"
                onClick={handleBuyNow}
                className="px-6 py-3 rounded-xl mw-purple-btn text-white text-sm font-semibold cursor-pointer"
              >
                Buy Now
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-400">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>Verified server-side checkout · Instant WAV & MP3 library access · Download history tracking</span>
          </div>
        </div>
      </div>

      {/* Related Tracks */}
      <section className="space-y-5 pt-4 border-t border-white/[0.06]">
        <h2 className="font-display font-bold text-2xl text-white">Related Tracks</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {related.map((item) => (
            <TrackCard key={item.id} product={item} />
          ))}
        </div>
      </section>
    </div>
  );
}
