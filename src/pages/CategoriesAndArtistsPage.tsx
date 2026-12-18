import { ArrowRight, Drum, Guitar, Headphones, Landmark, Music, Radio, Sparkles, Star } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ArtworkCover } from '../components/ArtworkCover';

function IconByName({ name }: { name: string }) {
  switch (name) {
    case 'Headphones': return <Headphones className="w-6 h-6 text-white" />;
    case 'Guitar': return <Guitar className="w-6 h-6 text-white" />;
    case 'Drum': return <Drum className="w-6 h-6 text-white" />;
    case 'Music': return <Music className="w-6 h-6 text-white" />;
    case 'Sparkles': return <Sparkles className="w-6 h-6 text-white" />;
    case 'Landmark': return <Landmark className="w-6 h-6 text-white" />;
    case 'Star': return <Star className="w-6 h-6 text-white" />;
    case 'Radio': return <Radio className="w-6 h-6 text-white" />;
    default: return <Music className="w-6 h-6 text-white" />;
  }
}

export function CategoriesPage() {
  const { categories, products, navigate } = useStore();
  return (
    <div className="max-w-[1380px] mx-auto px-4 lg:px-6 py-10 space-y-8">
      <div>
        <h1 className="font-display font-bold text-3xl text-white">Music Categories</h1>
        <p className="text-sm text-slate-400 mt-1">
          Explore curated genres ready for personal listening and commercial licensing.
        </p>
      </div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {categories.map((cat) => {
          const count = products.filter(
            (p) => p.categoryId === cat.id || p.categoryName.toLowerCase() === cat.name.toLowerCase()
          ).length;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => navigate(`/store?category=${encodeURIComponent(cat.slug)}`)}
              className="mw-card rounded-2xl p-6 text-left flex flex-col gap-4 cursor-pointer"
            >
              <span
                className="w-14 h-14 rounded-2xl flex items-center justify-center shadow-lg"
                style={{ backgroundColor: cat.color }}
              >
                <IconByName name={cat.icon} />
              </span>
              <div className="space-y-1 flex-1">
                <h2 className="font-display font-bold text-xl text-white">{cat.name}</h2>
                <p className="text-sm text-slate-400 leading-relaxed">
                  {cat.description || `Explore ${cat.name} releases.`}
                </p>
              </div>
              <div className="flex items-center justify-between text-xs font-semibold text-purple-300 pt-2 border-t border-white/[0.06]">
                <span className="tabular-nums">{count} Tracks</span>
                <ArrowRight className="w-4 h-4" />
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function ArtistsPage() {
  const { products, navigate } = useStore();
  const artists = Array.from(
    products.reduce((map, p) => {
      const existing = map.get(p.artistSlug);
      if (existing) {
        existing.tracks += 1;
      } else {
        map.set(p.artistSlug, {
          slug: p.artistSlug,
          name: p.artistName,
          genre: p.categoryName,
          coverUrl: p.coverUrl,
          coverTheme: p.coverTheme,
          tracks: 1,
        });
      }
      return map;
    }, new Map<string, { slug: string; name: string; genre: string; coverUrl?: string; coverTheme?: string; tracks: number }>())
  ).map(([, value]) => value);

  return (
    <div className="max-w-[1380px] mx-auto px-4 lg:px-6 py-10 space-y-8">
      <div>
        <h1 className="font-display font-bold text-3xl text-white">Featured Artists</h1>
        <p className="text-sm text-slate-400 mt-1">
          Discover independent producers, vocalists, composers, and DJs publishing exclusively on Music World.
        </p>
      </div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {artists.map((artist) => (
          <button
            key={artist.slug}
            type="button"
            onClick={() => navigate(`/store?artist=${encodeURIComponent(artist.slug)}`)}
            className="mw-card rounded-2xl p-6 text-center flex flex-col items-center gap-4 cursor-pointer"
          >
            <div className="w-24 h-24 rounded-full overflow-hidden border-2 border-[#8B3DFF]/50">
              <ArtworkCover
                coverUrl={artist.coverUrl}
                coverTheme={artist.coverTheme}
                title={artist.name}
                showLabel
              />
            </div>
            <div>
              <h2 className="font-display font-bold text-lg text-white">{artist.name}</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                {artist.genre} · {artist.tracks} {artist.tracks === 1 ? 'Release' : 'Releases'}
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-purple-300">
              <span>View Catalog</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
