import { useEffect, useRef } from 'react';
import { Pause, Play, ShoppingCart, Volume2, VolumeX, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { previewEngine } from '../lib/audioEngine';
import { formatDuration, formatPrice } from '../data/seedCatalog';
import { ArtworkCover } from './ArtworkCover';

export function AudioPlayerBar() {
  const {
    activeTrack,
    isPlaying,
    elapsed,
    previewDuration,
    volume,
    togglePlayPause,
    seekTrack,
    setPlayerVolume,
    closePlayer,
    addToCart,
    navigate,
  } = useStore();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!activeTrack) return;
    let rafId = 0;

    const draw = () => {
      const canvas = canvasRef.current;
      if (!canvas) {
        rafId = requestAnimationFrame(draw);
        return;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      const analyser = previewEngine.getAnalyser();
      const bars = 42;
      const gap = 2;
      const barW = (w - gap * (bars - 1)) / bars;

      let freqData: Uint8Array<ArrayBuffer> | null = null;
      if (analyser && isPlaying) {
        freqData = new Uint8Array(analyser.frequencyBinCount);
        analyser.getByteFrequencyData(freqData);
      }

      const ratio = previewDuration > 0 ? elapsed / previewDuration : 0;

      for (let i = 0; i < bars; i++) {
        const waveSeed = Math.sin(i * 0.65 + activeTrack.previewSeed * 0.1) * 0.35 + 0.55;
        const live = freqData ? freqData[i % freqData.length] / 255 : waveSeed * 0.45;
        const barH = Math.max(4, Math.min(h - 2, (isPlaying ? live * 0.92 + 0.14 : waveSeed * 0.55) * h));
        const x = i * (barW + gap);
        const y = (h - barH) / 2;
        const played = i / bars <= ratio;

        ctx.fillStyle = played
          ? i % 2 === 0
            ? '#8B3DFF'
            : '#3B82F6'
          : 'rgba(148, 163, 184, 0.32)';
        ctx.beginPath();
        ctx.roundRect(x, y, barW, barH, 2);
        ctx.fill();
      }
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [activeTrack, elapsed, isPlaying, previewDuration]);

  if (!activeTrack) return null;

  const progressPct = previewDuration > 0 ? Math.min(100, (elapsed / previewDuration) * 100) : 0;

  return (
    <div className="fixed bottom-0 inset-x-0 z-50 bg-[#0D0D1A]/95 backdrop-blur-xl border-t border-white/10 shadow-2xl">
      <div className="max-w-[1380px] mx-auto px-4 py-2.5 flex items-center gap-4">
        {/* Track meta */}
        <button
          type="button"
          onClick={() => navigate(`/music/${activeTrack.slug}`)}
          className="flex items-center gap-3 min-w-0 shrink-0 max-w-[220px] text-left"
        >
          <div className="w-11 h-11 rounded-lg overflow-hidden shrink-0 border border-white/10">
            <ArtworkCover
              coverUrl={activeTrack.coverUrl}
              coverTheme={activeTrack.coverTheme}
              title={activeTrack.title}
            />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-white truncate">{activeTrack.title}</p>
            <p className="text-xs text-slate-400 truncate">
              {activeTrack.artistName} · 30s Preview
            </p>
          </div>
        </button>

        {/* Playback & live waveform */}
        <div className="flex-1 flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={togglePlayPause}
            aria-label={isPlaying ? 'Pause preview' : 'Play preview'}
            className="w-10 h-10 rounded-full mw-purple-btn text-white flex items-center justify-center shrink-0 cursor-pointer"
          >
            {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
          </button>

          <span className="hidden sm:inline text-xs text-slate-400 tabular-nums w-9 text-right shrink-0">
            {formatDuration(elapsed)}
          </span>

          <div className="flex-1 flex flex-col gap-1 min-w-0">
            <div className="relative h-7 hidden md:block">
              <canvas ref={canvasRef} width={360} height={28} className="w-full h-7 block" />
              <input
                type="range"
                min={0}
                max={previewDuration}
                step={0.1}
                value={elapsed}
                onChange={(e) => seekTrack(Number(e.target.value))}
                aria-label="Seek audio preview"
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
            </div>
            <div className="relative h-1.5 rounded-full bg-white/10 overflow-hidden md:hidden">
              <div
                className="absolute inset-y-0 left-0 bg-gradient-to-r from-[#8B3DFF] to-[#3B82F6]"
                style={{ width: `${progressPct}%` }}
              />
              <input
                type="range"
                min={0}
                max={previewDuration}
                step={0.1}
                value={elapsed}
                onChange={(e) => seekTrack(Number(e.target.value))}
                aria-label="Seek audio preview"
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
            </div>
          </div>

          <span className="hidden sm:inline text-xs text-slate-400 tabular-nums w-9 shrink-0">
            {formatDuration(previewDuration)}
          </span>
        </div>

        {/* Volume */}
        <div className="hidden lg:flex items-center gap-2 shrink-0 w-28">
          <button
            type="button"
            onClick={() => setPlayerVolume(volume > 0 ? 0 : 0.72)}
            aria-label={volume > 0 ? 'Mute' : 'Unmute'}
            className="text-slate-300 hover:text-white"
          >
            {volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <input
            type="range"
            min={0}
            max={1}
            step={0.02}
            value={volume}
            onChange={(e) => setPlayerVolume(Number(e.target.value))}
            aria-label="Preview volume"
            className="w-full accent-[#8B3DFF] cursor-pointer"
          />
        </div>

        {/* Quick buy */}
        <button
          type="button"
          onClick={() => addToCart(activeTrack)}
          className="hidden sm:flex items-center gap-1.5 px-3.5 py-2 rounded-lg mw-purple-btn text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ShoppingCart className="w-3.5 h-3.5" />
          <span className="tabular-nums">{formatPrice(activeTrack.price)}</span>
        </button>

        <button
          type="button"
          onClick={closePlayer}
          aria-label="Close audio player"
          className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-white/10 shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
