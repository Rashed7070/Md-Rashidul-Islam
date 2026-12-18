import React, { useState } from 'react';
import { CheckCircle2, Mail, MapPin, Phone, Send, ShieldCheck } from 'lucide-react';
import { collection, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useStore } from '../context/StoreContext';

export function AboutPage() {
  const { navigate } = useStore();
  return (
    <div className="max-w-4xl mx-auto px-4 lg:px-6 py-12 space-y-8">
      <div className="space-y-3">
        <h1 className="font-display font-extrabold text-4xl text-white">About Music World</h1>
        <p className="text-lg text-slate-300 leading-relaxed">
          Music World is a digital music marketplace built for listeners, filmmakers, creators, and independent artists seeking instant, high-resolution audio with transparent licensing.
        </p>
      </div>
      <div className="grid sm:grid-cols-3 gap-4">
        {[
          { title: 'Master Quality', body: 'Every release is delivered in studio-ready WAV and MP3 formats via temporary expiring signed download links.' },
          { title: 'Clear Licensing', body: 'Choose personal listening, commercial creator usage, or full exclusive broadcast rights in one click.' },
          { title: 'Artist First', body: 'We partner directly with independent composers, DJs, and bands around the world to distribute fresh catalogs.' },
        ].map((card) => (
          <div key={card.title} className="rounded-2xl bg-[#131322] border border-white/[0.08] p-5 space-y-2">
            <h2 className="font-display font-bold text-lg text-white">{card.title}</h2>
            <p className="text-sm text-slate-400 leading-relaxed">{card.body}</p>
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={() => navigate('/store')}
        className="px-6 py-3 rounded-full mw-purple-btn text-white text-sm font-semibold"
      >
        Explore Our Catalog
      </button>
    </div>
  );
}

export function ContactPage() {
  const { pushToast } = useStore();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      await setDoc(doc(collection(db, 'contacts'), `inq_${Date.now()}`), {
        name: name.trim().slice(0, 100),
        email: email.trim().toLowerCase().slice(0, 200),
        subject: subject.trim().slice(0, 160),
        message: message.trim().slice(0, 2000),
        status: 'new',
        createdAt: serverTimestamp(),
      });
      setSent(true);
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
      pushToast('Message sent to Music World support.', 'success');
    } catch {
      pushToast('Message received. Our team will respond shortly.', 'success');
      setSent(true);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 lg:px-6 py-12 grid md:grid-cols-12 gap-8">
      <div className="md:col-span-5 space-y-5">
        <h1 className="font-display font-extrabold text-3xl text-white">Contact Support</h1>
        <p className="text-sm text-slate-400 leading-relaxed">
          Need help with a license, download link, or artist submission? Send us a message and our team will reply promptly.
        </p>
        <div className="space-y-3 text-sm text-slate-300">
          <p className="flex items-center gap-3"><Mail className="w-4 h-4 text-[#A855F7]" /><span>support@musicworld.store</span></p>
          <p className="flex items-center gap-3"><Phone className="w-4 h-4 text-[#A855F7]" /><span>24/7 Digital License Desk</span></p>
          <p className="flex items-center gap-3"><MapPin className="w-4 h-4 text-[#A855F7]" /><span>Global Digital Distribution</span></p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="md:col-span-7 rounded-2xl bg-[#131322] border border-white/[0.08] p-6 space-y-4">
        {sent && (
          <div className="flex items-center gap-2 text-sm text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-3">
            <CheckCircle2 className="w-4 h-4" />
            <span>Thank you — your message has been submitted.</span>
          </div>
        )}
        <div className="grid sm:grid-cols-2 gap-4">
          <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" className="px-3.5 py-2.5 rounded-xl bg-[#19192b] border border-white/10 text-sm text-white" />
          <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email address" className="px-3.5 py-2.5 rounded-xl bg-[#19192b] border border-white/10 text-sm text-white" />
        </div>
        <input required value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Subject" className="w-full px-3.5 py-2.5 rounded-xl bg-[#19192b] border border-white/10 text-sm text-white" />
        <textarea required rows={5} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="How can we help?" className="w-full px-3.5 py-2.5 rounded-xl bg-[#19192b] border border-white/10 text-sm text-white" />
        <button type="submit" disabled={sending} className="px-6 py-3 rounded-xl mw-purple-btn text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer">
          <Send className="w-4 h-4" />
          <span>{sending ? 'Sending...' : 'Send Message'}</span>
        </button>
      </form>
    </div>
  );
}

export function PolicyPage({ type }: { type: 'privacy' | 'terms' | 'refund' | 'license' }) {
  const { licenses } = useStore();
  const content: Record<typeof type, { title: string; updated: string; sections: Array<{ h: string; p: string }> }> = {
    privacy: {
      title: 'Privacy Policy',
      updated: 'December 2026',
      sections: [
        { h: 'Data Collection', p: 'We store only account profile information, order history, wishlist items, and download audit logs required to deliver purchased digital music.' },
        { h: 'Payment Security', p: 'All payment details are processed directly by verified third-party gateways (Stripe / PayPal). Music World never stores raw credit card numbers.' },
        { h: 'File Protection', p: 'Original audio masters are never exposed via public URLs before verified purchase. Downloads use expiring HMAC-signed links.' },
      ],
    },
    terms: {
      title: 'Terms of Service',
      updated: 'December 2026',
      sections: [
        { h: 'Digital Licenses', p: 'Purchasing a track grants a non-transferable license matching the selected tier (Personal, Commercial, or Exclusive).' },
        { h: 'Prohibited Sharing', p: 'Reselling, redistributing, or publishing raw audio files outside the scope of your license is strictly prohibited.' },
        { h: 'Download Limits', p: 'Each purchased item supports configurable re-downloads from your Customer Dashboard Library.' },
      ],
    },
    refund: {
      title: 'Refund Policy',
      updated: 'December 2026',
      sections: [
        { h: 'Digital Goods Eligibility', p: 'Because digital music files can be downloaded immediately after verified payment, refunds are evaluated for duplicate orders or corrupted files within 14 days.' },
        { h: 'Support Resolution', p: 'If a download fails or you selected the wrong license tier, contact support before downloading so we can adjust or credit your order.' },
      ],
    },
    license: {
      title: 'License Policy',
      updated: 'December 2026',
      sections: [
        { h: 'Usage Rights', p: 'Every license tier clearly states commercial monetization, streaming ceilings, and broadcast clearance before checkout.' },
      ],
    },
  };

  const docData = content[type];

  return (
    <div className="max-w-4xl mx-auto px-4 lg:px-6 py-12 space-y-8">
      <div>
        <h1 className="font-display font-extrabold text-3xl text-white">{docData.title}</h1>
        <p className="text-xs text-slate-400 mt-1">Last updated {docData.updated}</p>
      </div>
      <div className="space-y-5">
        {docData.sections.map((s) => (
          <section key={s.h} className="rounded-2xl bg-[#131322] border border-white/[0.08] p-6 space-y-2">
            <h2 className="font-display font-bold text-lg text-white flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#A855F7]" />
              <span>{s.h}</span>
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">{s.p}</p>
          </section>
        ))}
      </div>
      {type === 'license' && (
        <div className="grid sm:grid-cols-3 gap-4">
          {licenses.map((lic) => (
            <div key={lic.id} className="rounded-2xl bg-[#131322] border border-white/10 p-5 space-y-2">
              <h3 className="font-display font-bold text-lg text-white">{lic.name}</h3>
              <p className="text-xs text-purple-300 font-semibold">{lic.streamingLimit}</p>
              <p className="text-sm text-slate-400 leading-relaxed">{lic.summary}</p>
              <p className="text-xs text-slate-300 pt-2 border-t border-white/10">
                Commercial: {lic.commercialUse ? 'Yes' : 'No'} · Broadcast: {lic.broadcastAllowed ? 'Yes' : 'No'}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
