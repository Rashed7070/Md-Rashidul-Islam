import { Pause, Play, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatDuration } from '../data/seedCatalog';
import { ArtworkCover } from './ArtworkCover';

export function VideoModal() {
  const { videoModalOpen, setVideoModalOpen, products, activeTrack, isPlaying, playTrack } =
    useStore();

  if (!videoModalOpen) return null;

  const featured = products.slice(0, 4);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/80 backdrop-blur-sm"
        onClick={() => setVideoModalOpen(false)}
      />
      <div className="relative z-10 w-full max-w-3xl rounded-2xl bg-[#121222] border border-white/15 overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10">
          <h2 className="font-display font-bold text-lg text-white">
            Music World Studio Showcase
          </h2>
          <button
            type="button"
            onClick={() => setVideoModalOpen(false)}
            aria-label="Close showcase"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="relative h-64 sm:h-72 bg-[#090913] overflow-hidden flex items-center justify-center">
          <img
            src="/assets/music-world/hero-portrait.jpg"
            alt="Music World studio showcase"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#121222] via-black/35 to-transparent" />
          <div className="relative z-10 text-center px-6 space-y-3">
            <p className="font-display font-bold text-2xl sm:text-3xl text-white">
              Experience Master-Quality Previews
            </p>
            <p className="text-sm text-slate-200 max-w-lg mx-auto">
              Every track in our catalog includes a real-time 30-second audio preview. Tap any featured release below to audition instantly.
            </p>
            <div className="flex items-end justify-center gap-1.5 h-10 pt-2">
              {Array.from({ length: 18 }).map((_, i) => (
                <span
                  key={i}
                  className={`w-1.5 rounded-full bg-gradient-to-t from-[#7C3AED] to-[#3B82F6] transition-all duration-300 ${
                    isPlaying ? 'animate-pulse' : ''
                  }`}
                  style={{
                    height: `${20 + ((i * 17) % 80)}%`,
                    animationDelay: `${i * 65}ms`,
                  }}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="p-5 grid sm:grid-cols-2 gap-3">
          {featured.map((track) => {
            const playingThis = activeTrack?.id === track.id && isPlaying;
            return (
              <button
                key={track.id}
                type="button"
                onClick={() => playTrack(track)}
                className={`flex items-center gap-3 p-2.5 rounded-xl border text-left transition-colors ${
                  playingThis
                    ? 'bg-[#7C3AED]/20 border-[#8B3DFF]'
                    : 'bg-[#19192c] border-white/10 hover:border-white/25'
                }`}
              >
                <div className="w-14 h-11 rounded-lg overflow-hidden shrink-0">
                  <ArtworkCover
                    coverUrl={track.coverUrl}
                    coverTheme={track.coverTheme}
                    title={track.title}
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-white truncate">{track.title}</p>
                  <p className="text-xs text-slate-400 truncate">
                    {track.artistName} · {formatDuration(track.durationSec)}
                  </p>
                </div>
                <span className="w-8 h-8 rounded-full bg-[#7C3AED] text-white flex items-center justify-center shrink-0">
                  {playingThis ? <Pause className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current ml-0.5" />}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
