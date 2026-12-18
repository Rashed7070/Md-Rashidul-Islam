import { Heart, Pause, Play, ShoppingCart, Star } from 'lucide-react';
import { MusicProduct } from '../lib/types';
import { useStore } from '../context/StoreContext';
import { formatPrice } from '../data/seedCatalog';
import { ArtworkCover } from './ArtworkCover';

export function TrackCard({ product }: { product: MusicProduct }) {
  const { addToCart, isWishlisted, toggleWishlist, navigate, activeTrack, isPlaying, playTrack } =
    useStore();
  const liked = isWishlisted(product.id);
  const playingThis = activeTrack?.id === product.id && isPlaying;
  const hasRealImg = Boolean(product.coverUrl);

  return (
    <article className="mw-card rounded-2xl overflow-hidden flex flex-col h-full group">
      {/* Album artwork container */}
      <div className="relative aspect-[212/145] w-full overflow-hidden bg-[#18182a]">
        <button
          type="button"
          onClick={() => navigate(`/music/${product.slug}`)}
          className="w-full h-full block focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8B3DFF]"
          aria-label={`Open ${product.title}`}
        >
          <ArtworkCover
            coverUrl={product.coverUrl}
            coverTheme={product.coverTheme}
            title={product.title}
            artistName={product.artistName}
            className="transition-transform duration-300 group-hover:scale-105"
          />
        </button>

        {/* Sale badge — positioned cleanly over corner */}
        {product.onSale && (
          <span className="absolute top-2 left-2 z-10 px-3 py-1 rounded-full bg-gradient-to-r from-[#8B3DFF] to-[#A855F7] text-white text-[11px] font-semibold shadow-md pointer-events-none">
            Sale
          </span>
        )}

        {/* Wishlist toggle — solid dark backdrop covers any corner detail neatly */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            void toggleWishlist(product);
          }}
          aria-label={liked ? `Remove ${product.title} from wishlist` : `Save ${product.title} to wishlist`}
          className={`absolute top-1.5 right-1.5 z-10 w-8 h-8 rounded-full flex items-center justify-center transition-colors border ${
            liked
              ? 'bg-rose-500 border-rose-400 text-white'
              : hasRealImg
              ? 'bg-[#111328]/95 border-white/25 text-white hover:bg-[#7C3AED]'
              : 'bg-black/45 border-white/20 text-white hover:bg-[#7C3AED]'
          }`}
        >
          <Heart className={`w-4 h-4 ${liked ? 'fill-current' : ''}`} />
        </button>

        {/* Hover preview button */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            playTrack(product);
          }}
          aria-label={playingThis ? `Pause ${product.title} preview` : `Play ${product.title} preview`}
          className={`absolute bottom-2 left-2 z-10 w-9 h-9 rounded-full flex items-center justify-center text-white shadow-lg transition-all ${
            playingThis
              ? 'bg-[#7C3AED] opacity-100 scale-100'
              : 'bg-black/65 hover:bg-[#7C3AED] opacity-0 group-hover:opacity-100 scale-95 group-hover:scale-100'
          }`}
        >
          {playingThis ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
        </button>
      </div>

      {/* Card body */}
      <div className="p-3.5 flex flex-col flex-1 gap-1">
        <button
          type="button"
          onClick={() => navigate(`/music/${product.slug}`)}
          className="text-left focus:outline-none"
        >
          <h3 className="font-display font-semibold text-white text-[15px] leading-snug line-clamp-1 group-hover:text-[#A78BFA] transition-colors">
            {product.title}
          </h3>
        </button>
        <p className="text-xs text-slate-400 line-clamp-1">{product.artistName}</p>

        {/* Rating row */}
        <div className="flex items-center gap-1 mt-1 text-xs">
          <div className="flex items-center text-amber-400" aria-label={`Rated ${product.rating || 4.8} out of 5`}>
            {[0, 1, 2, 3, 4].map((idx) => (
              <Star key={idx} className="w-3 h-3 fill-current" />
            ))}
          </div>
          <span className="text-white font-semibold tabular-nums ml-0.5">
            {(product.rating || 4.8).toFixed(1)}
          </span>
          <span className="text-slate-400 tabular-nums">({product.reviewCount || 42})</span>
        </div>

        {/* Price row */}
        <div className="flex items-baseline gap-2 mt-1 mb-2.5">
          <span className="text-base font-bold text-white tabular-nums">
            {formatPrice(product.price)}
          </span>
          {product.compareAtPrice && product.compareAtPrice > product.price && (
            <span className="text-xs text-slate-500 line-through tabular-nums">
              {formatPrice(product.compareAtPrice)}
            </span>
          )}
        </div>

        {/* Add to Cart CTA */}
        <button
          type="button"
          onClick={() => addToCart(product)}
          className="mt-auto w-full py-2 px-3 rounded-lg mw-purple-btn text-white text-xs font-semibold flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
        >
          <ShoppingCart className="w-3.5 h-3.5" />
          <span>Add to Cart</span>
        </button>
      </div>
    </article>
  );
}
