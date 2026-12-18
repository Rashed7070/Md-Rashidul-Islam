import { Disc3, Music2 } from 'lucide-react';
import { useState } from 'react';

const THEME_GRADIENTS: Record<string, { bg: string; glow: string }> = {
  sunset: {
    bg: 'linear-gradient(135deg, #4c1d95 0%, #c026d3 50%, #f97316 100%)',
    glow: 'rgba(249,115,22,0.4)',
  },
  'neon-blue': {
    bg: 'linear-gradient(135deg, #0f172a 0%, #1d4ed8 45%, #06b6d4 100%)',
    glow: 'rgba(6,182,212,0.4)',
  },
  'amber-fire': {
    bg: 'linear-gradient(135deg, #1e1b4b 0%, #2563eb 45%, #ea580c 100%)',
    glow: 'rgba(234,88,12,0.45)',
  },
  magenta: {
    bg: 'linear-gradient(135deg, #090920 0%, #6d28d9 52%, #ec4899 100%)',
    glow: 'rgba(236,72,153,0.4)',
  },
  'violet-wave': {
    bg: 'linear-gradient(135deg, #1e1038 0%, #6d28d9 55%, #3b82f6 100%)',
    glow: 'rgba(139,92,246,0.45)',
  },
  'emerald-glow': {
    bg: 'linear-gradient(135deg, #052e16 0%, #059669 55%, #0ea5e9 100%)',
    glow: 'rgba(16,185,129,0.4)',
  },
  'indigo-gold': {
    bg: 'linear-gradient(135deg, #1e1b4b 0%, #4338ca 52%, #f59e0b 100%)',
    glow: 'rgba(245,158,11,0.4)',
  },
  'cyan-aurora': {
    bg: 'linear-gradient(135deg, #083344 0%, #0284c7 52%, #8b5cf6 100%)',
    glow: 'rgba(14,165,233,0.45)',
  },
  'crimson-horizon': {
    bg: 'linear-gradient(135deg, #1f0a1d 0%, #be123c 55%, #f59e0b 100%)',
    glow: 'rgba(225,29,72,0.45)',
  },
  'amber-dusk': {
    bg: 'linear-gradient(135deg, #451a03 0%, #b45309 55%, #facc15 100%)',
    glow: 'rgba(245,158,11,0.45)',
  },
};

export function ArtworkCover({
  coverUrl,
  coverTheme = 'violet-wave',
  title,
  artistName,
  className = '',
  showLabel = false,
}: {
  coverUrl?: string;
  coverTheme?: string;
  title: string;
  artistName?: string;
  className?: string;
  showLabel?: boolean;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const theme = THEME_GRADIENTS[coverTheme] || THEME_GRADIENTS['violet-wave'];

  if (coverUrl && !imgFailed) {
    return (
      <img
        src={coverUrl}
        alt={`${title} album cover`}
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setImgFailed(true)}
        className={`w-full h-full object-cover ${className}`}
      />
    );
  }

  return (
    <div
      className={`relative w-full h-full flex flex-col items-center justify-center overflow-hidden p-4 ${className}`}
      style={{ background: theme.bg }}
    >
      <div
        className="absolute inset-0 opacity-40"
        style={{
          backgroundImage:
            'repeating-linear-gradient(90deg, rgba(255,255,255,0.14) 0px, rgba(255,255,255,0.14) 2px, transparent 2px, transparent 10px)',
          maskImage: 'linear-gradient(to top, rgba(0,0,0,0.8) 0%, rgba(0,0,0,0) 65%)',
          WebkitMaskImage: 'linear-gradient(to top, rgba(0,0,0,0.8) 0%, rgba(0,0,0,0) 65%)',
        }}
      />
      <div className="relative z-10 flex flex-col items-center text-center gap-1.5">
        <div className="w-11 h-11 rounded-full bg-black/25 backdrop-blur-sm border border-white/20 flex items-center justify-center">
          {showLabel ? (
            <Music2 className="w-5 h-5 text-white" />
          ) : (
            <Disc3 className="w-6 h-6 text-white" />
          )}
        </div>
        <span className="font-display font-bold text-white text-sm leading-tight tracking-tight drop-shadow line-clamp-1">
          {title}
        </span>
        {artistName && (
          <span className="text-[11px] text-white/80 font-medium line-clamp-1">{artistName}</span>
        )}
      </div>
    </div>
  );
}
