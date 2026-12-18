import React, { useState, useEffect } from 'react';
import {
  ArrowRight,
  Drum,
  Guitar,
  Headphones,
  Landmark,
  Mail,
  Music,
  Pause,
  Play,
  Radio,
  ShoppingCart,
  Sparkles,
  Star,
} from 'lucide-react';
import { collection, doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useStore } from '../context/StoreContext';
import { TrackCard } from '../components/TrackCard';
import { ArtworkCover } from '../components/ArtworkCover';
import { TrustStrip } from '../components/Footer';
import { TESTIMONIALS, formatDuration, formatPrice } from '../data/seedCatalog';

const HERO_SLIDES = [
  {
    badge: 'Your Ultimate Music Store',
    line1: 'Discover. Download.',
    highlight: 'Enjoy.',
    subtitle:
      'Get the latest hits, timeless classics, and exclusive tracks from your favorite artists — all in one place.',
    ctaLabel: 'Shop Now',
    ctaPath: '/store',
  },
  {
    badge: 'Studio-Mastered Quality',
    line1: 'License. Create.',
    highlight: 'Inspire.',
    subtitle:
      'Royalty-cleared WAV and MP3 downloads built for filmmakers, creators, podcasters, and global brands.',
    ctaLabel: 'Explore Licenses',
    ctaPath: '/license-policy',
  },
  {
    badge: 'First Order Special',
    line1: 'Save 20% With',
    highlight: 'MUSIC20.',
    subtitle:
      'Build your personal music library today and unlock instant temporary download links on every purchase.',
    ctaLabel: 'Browse Deals',
    ctaPath: '/store',
  },
];

function CategoryIcon({ name }: { name: string }) {
  switch (name) {
    case 'Headphones':
      return <Headphones className="w-5 h-5 text-white" />;
    case 'Guitar':
      return <Guitar className="w-5 h-5 text-white" />;
    case 'Drum':
      return <Drum className="w-5 h-5 text-white" />;
    case 'Music':
      return <Music className="w-5 h-5 text-white" />;
    case 'Sparkles':
      return <Sparkles className="w-5 h-5 text-white" />;
    case 'Landmark':
      return <Landmark className="w-5 h-5 text-white" />;
    case 'Star':
      return <Star className="w-5 h-5 text-white" />;
    case 'Radio':
      return <Radio className="w-5 h-5 text-white" />;
    default:
      return <Music className="w-5 h-5 text-white" />;
  }
}

export function HomePage() {
  const {
    categories,
    products,
    navigate,
    setVideoModalOpen,
    applyCouponCode,
    pushToast,
    activeTrack,
    isPlaying,
    playTrack,
    addToCart,
  } = useStore();

  const [slideIdx, setSlideIdx] = useState(0);
  const [collectionTab, setCollectionTab] = useState<'trending' | 'new' | 'best'>('trending');
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterSubmitting, setNewsletterSubmitting] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 7000);
    return () => window.clearInterval(id);
  }, []);

  const currentSlide = HERO_SLIDES[slideIdx];
  const featured = products.filter((p) => p.isFeatured).slice(0, 4);
  const featuredFallback = featured.length === 4 ? featured : products.slice(0, 4);

  const tabTracks =
    collectionTab === 'trending'
      ? products.filter((p) => p.isTrending).slice(0, 6)
      : collectionTab === 'new'
      ? products.filter((p) => p.isNewRelease).slice(0, 6)
      : products.filter((p) => p.isBestSeller).slice(0, 6);

  const uniqueArtists = Array.from(
    new Map(products.map((p) => [p.artistSlug, p])).values()
  ).slice(0, 5);

  const handlePromoClick = async () => {
    try {
      await navigator.clipboard?.writeText('MUSIC20');
    } catch {
      // ignore clipboard permissions
    }
    const res = await applyCouponCode('MUSIC20');
    if (res.ok) {
      pushToast('Code MUSIC20 copied and applied to your cart!', 'success');
    } else {
      pushToast('Code MUSIC20 copied — apply it at checkout for 20% off!', 'info');
    }
    navigate('/store');
  };

  const handleNewsletter = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = newsletterEmail.trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      pushToast('Please enter a valid email address.', 'error');
      return;
    }
    setNewsletterSubmitting(true);
    try {
      const subId = `sub_${Date.now()}`;
      await setDoc(doc(collection(db, 'newsletter'), subId), {
        email: email.slice(0, 200),
        createdAt: serverTimestamp(),
      });
      setNewsletterEmail('');
      pushToast('Thanks for subscribing to Music World releases!', 'success');
    } catch (error) {
      console.warn('Newsletter error:', error);
      pushToast('Subscription received. Stay tuned for new drops!', 'success');
      setNewsletterEmail('');
    } finally {
      setNewsletterSubmitting(false);
    }
  };

  return (
    <div className="bg-[#09090F]">
      {/* HERO SECTION */}
      <section className="relative overflow-hidden bg-gradient-to-r from-[#090916] via-[#130b2c] to-[#0c0a24] border-b border-white/[0.05]">
        {/* Ambient neon glows */}
        <div className="pointer-events-none absolute -top-20 -left-24 w-96 h-96 rounded-full bg-[#7C3AED]/25 blur-[110px]" />
        <div className="pointer-events-none absolute bottom-0 right-1/4 w-80 h-80 rounded-full bg-[#3B82F6]/20 blur-[100px]" />

        {/* Right portrait artwork cropped from user reference design */}
        <div className="pointer-events-none absolute inset-y-0 right-0 w-full md:w-[62%] lg:w-[56%] overflow-hidden">
          <img
            src="/assets/music-world/hero-portrait.jpg"
            alt="Listener enjoying music with headphones"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center hero-mask-right opacity-55 md:opacity-95"
          />
        </div>

        <div className="relative z-10 max-w-[1380px] mx-auto px-4 lg:px-6 pt-10 pb-14 lg:pt-12 lg:pb-16">
          <div className="max-w-xl space-y-5">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#241c4a]/90 border border-[#7C3AED]/40 text-xs font-medium text-purple-100">
              <Music className="w-3.5 h-3.5 text-[#A855F7]" />
              <span>{currentSlide.badge}</span>
            </div>

            <h1
              className="font-display font-extrabold text-white tracking-tight leading-[1.06]"
              style={{ fontSize: 'clamp(2.35rem, 4.4vw, 3.6rem)', textWrap: 'balance' }}
            >
              {currentSlide.line1}{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#A855F7] to-[#7C3AED]">
                {currentSlide.highlight}
              </span>
            </h1>

            <p className="text-base sm:text-lg text-slate-200/90 leading-relaxed max-w-lg">
              {currentSlide.subtitle}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => navigate(currentSlide.ctaPath)}
                className="px-6 py-3 rounded-full mw-purple-btn text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <ShoppingCart className="w-4 h-4" />
                <span>{currentSlide.ctaLabel}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => setVideoModalOpen(true)}
                className="px-6 py-3 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/40 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
              >
                <span className="w-5 h-5 rounded-full border border-white/70 flex items-center justify-center">
                  <Play className="w-2.5 h-2.5 fill-current ml-0.5" />
                </span>
                <span>Watch Video</span>
              </button>
            </div>
          </div>

          {/* Slide Dots */}
          <div className="mt-8 flex items-center justify-center md:justify-start md:pl-[44%] gap-2">
            {HERO_SLIDES.map((s, idx) => (
              <button
                key={s.badge}
                type="button"
                aria-label={`Hero slide ${idx + 1}`}
                onClick={() => setSlideIdx(idx)}
                className={`h-2 rounded-full transition-all cursor-pointer ${
                  idx === slideIdx ? 'w-5 bg-[#A855F7]' : 'w-2 bg-white/45 hover:bg-white/75'
                }`}
              />
            ))}
          </div>
        </div>
      </section>

      {/* CATEGORY ICON BAR */}
      <section className="relative z-20 max-w-[1380px] mx-auto px-4 lg:px-6 -mt-6">
        <div className="rounded-2xl bg-[#111122]/95 backdrop-blur-xl border border-white/[0.08] px-4 py-4 shadow-2xl flex items-center justify-between gap-4 overflow-x-auto">
          <div className="flex items-center justify-between gap-4 sm:gap-6 flex-1 min-w-max">
            {categories.slice(0, 8).map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => navigate(`/store?category=${encodeURIComponent(cat.slug)}`)}
                className="flex flex-col items-center gap-2 group cursor-pointer px-1.5"
              >
                <span
                  className="w-12 h-12 rounded-full flex items-center justify-center shadow-lg transition-transform duration-200 group-hover:scale-110"
                  style={{
                    background: `radial-gradient(circle at 30% 30%, ${cat.color}, ${cat.color}cc)`,
                    boxShadow: `0 6px 20px -4px ${cat.color}80`,
                  }}
                >
                  <CategoryIcon name={cat.icon} />
                </span>
                <span className="text-xs font-medium text-slate-200 group-hover:text-white whitespace-nowrap">
                  {cat.name}
                </span>
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => navigate('/categories')}
            className="hidden sm:flex items-center gap-1.5 pl-5 border-l border-white/10 text-xs font-semibold text-white hover:text-[#A855F7] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>View All</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </section>

      {/* FEATURED MUSIC + 20% OFF PROMO BANNER */}
      <section className="max-w-[1380px] mx-auto px-4 lg:px-6 pt-8 pb-10">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-display font-bold text-2xl text-white flex items-center gap-2.5">
            <span className="w-1.5 h-6 rounded-full bg-gradient-to-b from-[#A855F7] to-[#7C3AED]" />
            <span>Featured Music</span>
          </h2>
          <button
            type="button"
            onClick={() => navigate('/store')}
            className="text-sm font-medium text-purple-300 hover:text-white inline-flex items-center gap-1 transition-colors cursor-pointer"
          >
            <span>Explore Store</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-4 items-stretch">
          {/* 4 Featured Cards */}
          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {featuredFallback.map((product) => (
              <TrackCard key={product.id} product={product} />
            ))}
          </div>

          {/* 20% OFF Promo Banner */}
          <div className="lg:col-span-4 rounded-2xl overflow-hidden relative min-h-[260px] flex flex-col justify-center p-6 border border-[#A855F7]/30 shadow-2xl bg-gradient-to-br from-[#3b0b59] via-[#5b1196] to-[#2e0d6e]">
            <img
              src="/assets/music-world/promo-headphones.jpg"
              alt="Purple studio headphones"
              referrerPolicy="no-referrer"
              className="pointer-events-none absolute right-0 bottom-0 h-full w-[58%] object-cover object-left promo-mask-right opacity-95"
            />
            <div className="relative z-10 max-w-[66%] space-y-3">
              <div>
                <p className="font-display font-extrabold text-3xl text-white leading-none">
                  Get <span className="text-[#FACC15]">20% OFF</span>
                </p>
                <p className="text-sm text-purple-100 mt-1.5 font-medium">
                  On Your First Order
                </p>
              </div>

              <button
                type="button"
                onClick={handlePromoClick}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-dashed border-purple-200/80 bg-black/20 hover:bg-black/35 text-xs text-white transition-colors cursor-pointer"
              >
                <span>Use Code:</span>
                <strong className="text-[#FACC15] tracking-wider">MUSIC20</strong>
              </button>

              <div>
                <button
                  type="button"
                  onClick={handlePromoClick}
                  className="px-5 py-2.5 rounded-full bg-[#FACC15] hover:bg-[#fde047] text-[#140A29] font-bold text-sm inline-flex items-center gap-2 shadow-lg transition-transform hover:-translate-y-0.5 cursor-pointer"
                >
                  <span>Shop Now</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* TRUST STRIP (exact match to bottom of uploaded image) */}
      <TrustStrip />

      {/* TRENDING / NEW RELEASES / BEST SELLERS */}
      <section className="max-w-[1380px] mx-auto px-4 lg:px-6 py-14 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="font-display font-bold text-2xl text-white">
            Explore More Releases
          </h2>
          <div className="inline-flex p-1 rounded-xl bg-[#141422] border border-white/[0.08]">
            {[
              { id: 'trending', label: 'Trending Tracks' },
              { id: 'new', label: 'New Releases' },
              { id: 'best', label: 'Best Sellers' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCollectionTab(tab.id as 'trending' | 'new' | 'best')}
                className={`px-4 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  collectionTab === tab.id
                    ? 'bg-[#7C3AED] text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="divide-y divide-white/[0.07] rounded-2xl bg-[#121220] border border-white/[0.07] overflow-hidden">
          {tabTracks.map((track, idx) => {
            const playingThis = activeTrack?.id === track.id && isPlaying;
            return (
              <div
                key={track.id}
                className="flex items-center gap-4 p-3.5 sm:px-5 hover:bg-white/[0.03] transition-colors"
              >
                <span className="text-xs font-semibold text-slate-500 w-5 tabular-nums hidden sm:inline">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <button
                  type="button"
                  onClick={() => playTrack(track)}
                  aria-label={playingThis ? `Pause ${track.title}` : `Play ${track.title}`}
                  className="w-10 h-10 rounded-full bg-[#7C3AED]/20 hover:bg-[#7C3AED] text-[#A855F7] hover:text-white flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                >
                  {playingThis ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
                </button>
                <div className="w-12 h-10 rounded-lg overflow-hidden shrink-0 hidden sm:block">
                  <ArtworkCover
                    coverUrl={track.coverUrl}
                    coverTheme={track.coverTheme}
                    title={track.title}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => navigate(`/music/${track.slug}`)}
                  className="flex-1 min-w-0 text-left cursor-pointer"
                >
                  <p className="font-semibold text-sm text-white truncate hover:text-[#A855F7]">
                    {track.title}
                  </p>
                  <p className="text-xs text-slate-400 truncate">
                    {track.artistName} · {track.categoryName}
                  </p>
                </button>
                <span className="hidden md:inline text-xs text-slate-400 tabular-nums">
                  {track.bpm || 118} BPM
                </span>
                <span className="hidden sm:inline text-xs text-slate-400 tabular-nums w-12 text-right">
                  {formatDuration(track.durationSec)}
                </span>
                <span className="text-sm font-bold text-white tabular-nums w-16 text-right">
                  {formatPrice(track.price)}
                </span>
                <button
                  type="button"
                  onClick={() => addToCart(track)}
                  className="px-3.5 py-2 rounded-lg mw-purple-btn text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
                >
                  Add
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* FEATURED ARTISTS */}
      <section className="max-w-[1380px] mx-auto px-4 lg:px-6 pb-14 space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="font-display font-bold text-2xl text-white">Featured Artists</h2>
          <button
            type="button"
            onClick={() => navigate('/artists')}
            className="text-sm font-medium text-purple-300 hover:text-white inline-flex items-center gap-1"
          >
            <span>All Artists</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {uniqueArtists.map((artist) => (
            <button
              key={artist.artistSlug}
              type="button"
              onClick={() => navigate(`/store?artist=${encodeURIComponent(artist.artistSlug)}`)}
              className="mw-card rounded-2xl p-4 flex flex-col items-center text-center gap-3 cursor-pointer"
            >
              <div className="w-20 h-20 rounded-full overflow-hidden border-2 border-[#7C3AED]/40">
                <ArtworkCover
                  coverUrl={artist.coverUrl}
                  coverTheme={artist.coverTheme}
                  title={artist.artistName}
                  showLabel
                />
              </div>
              <div>
                <p className="font-semibold text-sm text-white line-clamp-1">
                  {artist.artistName}
                </p>
                <p className="text-xs text-slate-400 mt-0.5">{artist.categoryName}</p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section className="max-w-[1380px] mx-auto px-4 lg:px-6 pb-14 space-y-5">
        <h2 className="font-display font-bold text-2xl text-white">Trusted by Creators</h2>
        <div className="grid md:grid-cols-3 gap-4">
          {TESTIMONIALS.map((t) => (
            <blockquote
              key={t.id}
              className="rounded-2xl bg-[#121220] border border-white/[0.07] p-6 flex flex-col justify-between gap-4"
            >
              <p className="text-sm text-slate-200 leading-relaxed">“{t.quote}”</p>
              <div>
                <p className="font-semibold text-white text-sm">{t.name}</p>
                <p className="text-xs text-slate-400">
                  {t.role} · {t.org}
                </p>
              </div>
            </blockquote>
          ))}
        </div>
      </section>

      {/* NEWSLETTER */}
      <section className="max-w-[1380px] mx-auto px-4 lg:px-6 pb-16">
        <div className="rounded-2xl bg-gradient-to-r from-[#1b1138] via-[#26144d] to-[#131a3d] border border-[#7C3AED]/30 p-8 md:p-10 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-2 text-center md:text-left">
            <h2 className="font-display font-bold text-2xl text-white">
              Get Fresh Releases First
            </h2>
            <p className="text-sm text-purple-100/80 max-w-md">
              Join our newsletter for weekly featured tracks, exclusive discount codes, and producer licensing guides.
            </p>
          </div>
          <form onSubmit={handleNewsletter} className="flex w-full md:w-auto gap-2 max-w-md">
            <div className="relative flex-1">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder="you@studio.com"
                aria-label="Email address"
                className="w-full md:w-72 pl-10 pr-4 py-3 rounded-xl bg-[#0D0D1A]/85 border border-white/15 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-[#A855F7]"
              />
            </div>
            <button
              type="submit"
              disabled={newsletterSubmitting}
              className="px-6 py-3 rounded-xl mw-purple-btn text-white text-sm font-semibold whitespace-nowrap cursor-pointer disabled:opacity-60"
            >
              {newsletterSubmitting ? 'Joining...' : 'Subscribe'}
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
