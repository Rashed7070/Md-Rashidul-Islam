import {
  Download,
  Headphones,
  Instagram,
  RefreshCw,
  ShieldCheck,
  Twitter,
  Youtube,
  Facebook,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';

export function TrustStrip() {
  const { navigate } = useStore();
  const items = [
    { icon: Download, title: 'Instant Download', sub: 'On All Orders' },
    { icon: ShieldCheck, title: 'Secure Payments', sub: '100% Secure' },
    { icon: Headphones, title: '24/7 Support', sub: 'Always Here' },
    { icon: RefreshCw, title: 'Easy License', sub: 'Hassle Free' },
  ];

  return (
    <section className="bg-[#10101E] border-t border-white/[0.07]">
      <div className="max-w-[1380px] mx-auto px-4 lg:px-6 py-5 flex flex-wrap items-center justify-between gap-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-10 flex-1">
          {items.map((item, idx) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className={`flex items-center gap-3 ${
                  idx > 0 ? 'lg:border-l lg:border-white/10 lg:pl-8' : ''
                }`}
              >
                <div className="w-10 h-10 rounded-full bg-white/[0.04] flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5 text-white" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-white leading-tight">{item.title}</p>
                  <p className="text-xs text-slate-400 leading-tight mt-0.5">{item.sub}</p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex items-center gap-2.5 lg:border-l lg:border-white/10 lg:pl-8 shrink-0">
          {[
            { icon: Facebook, label: 'Facebook', color: 'bg-[#1877F2]' },
            { icon: Youtube, label: 'YouTube', color: 'bg-[#FF0000]' },
            { icon: Instagram, label: 'Instagram', color: 'bg-gradient-to-br from-[#833AB4] via-[#FD1D1D] to-[#F77737]' },
            { icon: Twitter, label: 'Twitter', color: 'bg-[#1DA1F2]' },
          ].map((social) => {
            const Icon = social.icon;
            return (
              <button
                key={social.label}
                type="button"
                onClick={() => navigate('/about')}
                aria-label={social.label}
                className={`w-8 h-8 rounded-full ${social.color} text-white flex items-center justify-center hover:scale-110 transition-transform cursor-pointer`}
              >
                <Icon className="w-4 h-4" />
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function Footer() {
  const { navigate } = useStore();
  return (
    <footer className="bg-[#08080E] border-t border-white/[0.06] text-slate-400">
      <div className="max-w-[1380px] mx-auto px-4 lg:px-6 py-12 grid grid-cols-2 md:grid-cols-4 gap-8">
        <div className="col-span-2 md:col-span-1 space-y-3">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-full bg-gradient-to-br from-[#7C3AED] to-[#A855F7] flex items-center justify-center">
              <Headphones className="w-4 h-4 text-white" />
            </span>
            <span className="font-display font-bold text-lg text-white">
              Music <span className="text-[#A855F7]">World</span>
            </span>
          </div>
          <p className="text-sm text-slate-400 leading-relaxed max-w-xs">
            Studio-mastered digital music tracks, royalty-cleared licenses, and instant secure WAV & MP3 downloads.
          </p>
        </div>

        <div>
          <h3 className="text-white font-semibold text-sm mb-3">Marketplace</h3>
          <ul className="space-y-2 text-sm">
            {[
              { label: 'Music Store', path: '/store' },
              { label: 'Categories', path: '/categories' },
              { label: 'Featured Artists', path: '/artists' },
              { label: 'My Library', path: '/dashboard/library' },
            ].map((l) => (
              <li key={l.path}>
                <button
                  type="button"
                  onClick={() => navigate(l.path)}
                  className="hover:text-white transition-colors"
                >
                  {l.label}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-white font-semibold text-sm mb-3">Company</h3>
          <ul className="space-y-2 text-sm">
            {[
              { label: 'About Us', path: '/about' },
              { label: 'Contact Support', path: '/contact' },
              { label: 'Customer Dashboard', path: '/dashboard' },
              { label: 'Admin Console', path: '/admin' },
            ].map((l) => (
              <li key={l.path}>
                <button
                  type="button"
                  onClick={() => navigate(l.path)}
                  className="hover:text-white transition-colors"
                >
                  {l.label}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-white font-semibold text-sm mb-3">Policies</h3>
          <ul className="space-y-2 text-sm">
            {[
              { label: 'License Policy', path: '/license-policy' },
              { label: 'Privacy Policy', path: '/privacy-policy' },
              { label: 'Terms of Service', path: '/terms' },
              { label: 'Refund Policy', path: '/refund-policy' },
            ].map((l) => (
              <li key={l.path}>
                <button
                  type="button"
                  onClick={() => navigate(l.path)}
                  className="hover:text-white transition-colors"
                >
                  {l.label}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="border-t border-white/[0.06] py-5 px-4 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} Music World. All rights reserved.
      </div>
    </footer>
  );
}
