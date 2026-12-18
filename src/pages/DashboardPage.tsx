import React, { useEffect, useState } from 'react';
import {
  Download,
  Headphones,
  History,
  LayoutDashboard,
  Package,
  Save,
  User,
} from 'lucide-react';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useStore } from '../context/StoreContext';
import { DownloadLogRecord, LibraryEntry, OrderRecord } from '../lib/types';
import { formatDuration, formatPrice } from '../data/seedCatalog';
import { ArtworkCover } from '../components/ArtworkCover';

export function DashboardPage({ section }: { section: 'overview' | 'library' | 'orders' | 'downloads' }) {
  const { user, signInWithGoogle, navigate, pushToast } = useStore();
  const [library, setLibrary] = useState<LibraryEntry[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [downloads, setDownloads] = useState<DownloadLogRecord[]>([]);
  const [displayName, setDisplayName] = useState('');
  const [bio, setBio] = useState('');
  const [country, setCountry] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  useEffect(() => {
    if (!user || !user.emailVerified) return;
    const load = async () => {
      try {
        const [libSnap, ordSnap, dlSnap, profSnap] = await Promise.all([
          getDocs(query(collection(db, 'library'), where('userId', '==', user.uid), limit(50))),
          getDocs(query(collection(db, 'orders'), where('userId', '==', user.uid), limit(50))),
          getDocs(query(collection(db, 'downloads'), where('userId', '==', user.uid), limit(50))),
          getDoc(doc(db, 'users', user.uid)),
        ]);
        setLibrary(libSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<LibraryEntry, 'id'>) })));
        setOrders(ordSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<OrderRecord, 'id'>) })));
        setDownloads(dlSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<DownloadLogRecord, 'id'>) })));
        if (profSnap.exists()) {
          const p = profSnap.data() as { displayName?: string; bio?: string; country?: string };
          setDisplayName(p.displayName || user.displayName || '');
          setBio(p.bio || '');
          setCountry(p.country || '');
        }
      } catch (err) {
        console.warn('Dashboard load warning:', err);
      }
    };
    void load();
  }, [user]);

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-display font-bold text-2xl text-white">Customer Dashboard</h1>
        <p className="text-sm text-slate-400">Sign in to access your purchased music library, orders, and download history.</p>
        <button
          type="button"
          onClick={() => void signInWithGoogle()}
          className="px-6 py-3 rounded-full mw-purple-btn text-white text-sm font-semibold cursor-pointer"
        >
          Sign in with Google
        </button>
      </div>
    );
  }

  const handleSecureDownload = async (entry: LibraryEntry, format: 'WAV' | 'MP3') => {
    if (entry.downloadCount >= entry.maxDownloads) {
      pushToast('Download limit reached for this license.', 'error');
      return;
    }
    setDownloadingId(`${entry.id}_${format}`);
    try {
      const idToken = await user.getIdToken();
      const resp = await fetch('/api/downloads/sign', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          productId: entry.productId,
          orderId: entry.orderId,
          title: entry.title,
          artistName: entry.artistName,
          format,
          seed: entry.previewSeed || 101,
          bpm: entry.bpm || 118,
        }),
      });
      const data = (await resp.json()) as { downloadUrl?: string; error?: string };
      if (!resp.ok || !data.downloadUrl) {
        pushToast(data.error || 'Could not generate download link.', 'error');
        return;
      }

      // Increment downloadCount & log history in Firestore
      await updateDoc(doc(db, 'library', entry.id), {
        downloadCount: entry.downloadCount + 1,
        updatedAt: serverTimestamp(),
      });
      const logId = `dl_${Date.now()}`;
      await setDoc(doc(db, 'downloads', logId), {
        userId: user.uid,
        productId: entry.productId,
        orderId: entry.orderId,
        title: entry.title.slice(0, 120),
        format,
        downloadedAt: serverTimestamp(),
      });
      setLibrary((prev) =>
        prev.map((l) => (l.id === entry.id ? { ...l, downloadCount: l.downloadCount + 1 } : l))
      );
      setDownloads((prev) => [
        { id: logId, userId: user.uid, productId: entry.productId, orderId: entry.orderId, title: entry.title, format },
        ...prev,
      ]);

      // Trigger real temporary signed file download
      const a = document.createElement('a');
      a.href = data.downloadUrl;
      a.rel = 'noopener';
      document.body.appendChild(a);
      a.click();
      a.remove();
      pushToast(`Generated temporary ${format} link for "${entry.title}".`, 'success');
    } catch (error) {
      console.error('Download error:', error);
      pushToast('Download failed. Please try again.', 'error');
    } finally {
      setDownloadingId(null);
    }
  };

  const handleCancelOrder = async (ord: OrderRecord) => {
    try {
      await updateDoc(doc(db, 'orders', ord.id), {
        status: 'cancelled',
        updatedAt: serverTimestamp(),
      });
      setOrders((prev) => prev.map((o) => (o.id === ord.id ? { ...o, status: 'cancelled' } : o)));
      pushToast(`Order ${ord.orderNumber} cancelled.`, 'info');
    } catch {
      pushToast('Could not cancel this order.', 'error');
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        displayName: displayName.trim().slice(0, 100) || 'Listener',
        bio: bio.trim().slice(0, 400),
        country: country.trim().slice(0, 80),
        updatedAt: serverTimestamp(),
      });
      pushToast('Profile settings saved.', 'success');
    } catch {
      pushToast('Could not update profile right now.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const navTabs = [
    { id: 'overview', label: 'Overview', path: '/dashboard', icon: LayoutDashboard },
    { id: 'library', label: 'My Music Library', path: '/dashboard/library', icon: Headphones },
    { id: 'orders', label: 'My Orders', path: '/dashboard/orders', icon: Package },
    { id: 'downloads', label: 'Download History', path: '/dashboard/downloads', icon: History },
  ];

  return (
    <div className="max-w-[1380px] mx-auto px-4 lg:px-6 py-10 grid lg:grid-cols-12 gap-8 items-start">
      {/* Sidebar */}
      <aside className="lg:col-span-3 rounded-2xl bg-[#121220] border border-white/[0.08] p-4 space-y-2">
        <div className="px-3 py-3 border-b border-white/[0.08] mb-2">
          <p className="font-semibold text-white truncate">{user.displayName || 'Listener'}</p>
          <p className="text-xs text-slate-400 truncate">{user.email}</p>
        </div>
        {navTabs.map((t) => {
          const Icon = t.icon;
          const active = section === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => navigate(t.path)}
              className={`w-full px-3.5 py-2.5 rounded-xl text-sm font-medium flex items-center gap-2.5 transition-colors cursor-pointer ${
                active ? 'bg-[#7C3AED] text-white' : 'text-slate-300 hover:bg-white/5 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </aside>

      {/* Main Content */}
      <div className="lg:col-span-9 space-y-6">
        {section === 'overview' && (
          <>
            <div className="grid sm:grid-cols-3 gap-4">
              <div className="rounded-2xl bg-[#121220] border border-white/[0.08] p-5">
                <p className="text-xs text-slate-400">Owned Tracks</p>
                <p className="font-display font-bold text-3xl text-white tabular-nums mt-1">{library.length}</p>
              </div>
              <div className="rounded-2xl bg-[#121220] border border-white/[0.08] p-5">
                <p className="text-xs text-slate-400">Orders Placed</p>
                <p className="font-display font-bold text-3xl text-white tabular-nums mt-1">{orders.length}</p>
              </div>
              <div className="rounded-2xl bg-[#121220] border border-white/[0.08] p-5">
                <p className="text-xs text-slate-400">Total Downloads</p>
                <p className="font-display font-bold text-3xl text-white tabular-nums mt-1">{downloads.length}</p>
              </div>
            </div>

            <form
              onSubmit={handleSaveProfile}
              className="rounded-2xl bg-[#121220] border border-white/[0.08] p-6 space-y-4"
            >
              <div className="flex items-center gap-2">
                <User className="w-5 h-5 text-[#A855F7]" />
                <h2 className="font-display font-bold text-lg text-white">Profile Settings</h2>
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <label className="block space-y-1.5 text-sm">
                  <span className="text-slate-300">Display Name</span>
                  <input
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#19192b] border border-white/10 text-white"
                  />
                </label>
                <label className="block space-y-1.5 text-sm">
                  <span className="text-slate-300">Country</span>
                  <input
                    type="text"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    placeholder="e.g. Bangladesh"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#19192b] border border-white/10 text-white"
                  />
                </label>
              </div>
              <label className="block space-y-1.5 text-sm">
                <span className="text-slate-300">Bio</span>
                <textarea
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#19192b] border border-white/10 text-white"
                />
              </label>
              <button
                type="submit"
                disabled={savingProfile}
                className="px-5 py-2.5 rounded-xl mw-purple-btn text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>{savingProfile ? 'Saving...' : 'Save Changes'}</span>
              </button>
            </form>
          </>
        )}

        {section === 'library' && (
          <div className="space-y-4">
            <h1 className="font-display font-bold text-2xl text-white">My Music Library</h1>
            {library.length === 0 ? (
              <div className="rounded-2xl bg-[#121220] border border-white/[0.08] py-14 text-center space-y-3">
                <p className="text-white font-semibold">No tracks in your library yet</p>
                <p className="text-sm text-slate-400">Purchased releases appear here with temporary signed WAV & MP3 download links.</p>
                <button type="button" onClick={() => navigate('/store')} className="px-5 py-2.5 rounded-full mw-purple-btn text-white text-sm font-semibold">
                  Explore Store
                </button>
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 gap-4">
                {library.map((entry) => (
                  <div key={entry.id} className="rounded-2xl bg-[#121220] border border-white/[0.08] p-4 flex flex-col gap-4">
                    <div className="flex items-center gap-3">
                      <div className="w-16 h-12 rounded-lg overflow-hidden shrink-0">
                        <ArtworkCover coverUrl={entry.coverUrl} coverTheme={entry.coverTheme} title={entry.title} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-white truncate">{entry.title}</p>
                        <p className="text-xs text-slate-400 truncate capitalize">
                          {entry.artistName} · {entry.licenseType} · {formatDuration(entry.durationSec)}
                        </p>
                        <p className="text-[11px] text-purple-300 tabular-nums mt-0.5">
                          Downloads: {entry.downloadCount} / {entry.maxDownloads}
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={downloadingId === `${entry.id}_WAV`}
                        onClick={() => void handleSecureDownload(entry, 'WAV')}
                        className="flex-1 py-2 rounded-lg mw-purple-btn text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download WAV</span>
                      </button>
                      <button
                        type="button"
                        disabled={downloadingId === `${entry.id}_MP3`}
                        onClick={() => void handleSecureDownload(entry, 'MP3')}
                        className="flex-1 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download MP3</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {section === 'orders' && (
          <div className="space-y-4">
            <h1 className="font-display font-bold text-2xl text-white">My Orders</h1>
            {orders.length === 0 ? (
              <div className="rounded-2xl bg-[#121220] border border-white/[0.08] py-14 text-center text-sm text-slate-400">
                You have not placed any orders yet.
              </div>
            ) : (
              <div className="overflow-x-auto rounded-2xl bg-[#121220] border border-white/[0.08]">
                <table className="w-full text-sm text-left">
                  <thead className="border-b border-white/[0.08] text-xs text-slate-400">
                    <tr>
                      <th className="py-3 px-4">Order</th>
                      <th className="py-3 px-4">Gateway</th>
                      <th className="py-3 px-4">Total</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06]">
                    {orders.map((ord) => (
                      <tr key={ord.id}>
                        <td className="py-3 px-4 font-medium text-white tabular-nums">{ord.orderNumber}</td>
                        <td className="py-3 px-4 text-slate-300 capitalize">{ord.paymentProvider.replace('_', ' ')}</td>
                        <td className="py-3 px-4 text-white font-semibold tabular-nums">{formatPrice(ord.totalAmount)}</td>
                        <td className="py-3 px-4 capitalize text-slate-300">{ord.status}</td>
                        <td className="py-3 px-4 text-right">
                          {ord.status === 'pending' && (
                            <button
                              type="button"
                              onClick={() => void handleCancelOrder(ord)}
                              className="text-xs text-rose-300 hover:text-rose-200 underline"
                            >
                              Cancel
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {section === 'downloads' && (
          <div className="space-y-4">
            <h1 className="font-display font-bold text-2xl text-white">Download History</h1>
            {downloads.length === 0 ? (
              <div className="rounded-2xl bg-[#121220] border border-white/[0.08] py-14 text-center text-sm text-slate-400">
                No file downloads logged yet.
              </div>
            ) : (
              <div className="overflow-x-auto rounded-2xl bg-[#121220] border border-white/[0.08]">
                <table className="w-full text-sm text-left">
                  <thead className="border-b border-white/[0.08] text-xs text-slate-400">
                    <tr>
                      <th className="py-3 px-4">Track</th>
                      <th className="py-3 px-4">Format</th>
                      <th className="py-3 px-4">Order ID</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06]">
                    {downloads.map((d) => (
                      <tr key={d.id}>
                        <td className="py-3 px-4 text-white font-medium">{d.title}</td>
                        <td className="py-3 px-4 text-purple-300">{d.format}</td>
                        <td className="py-3 px-4 text-slate-400 tabular-nums">{d.orderId}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
