import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  CheckCircle2,
  Database,
  Edit3,
  FolderKanban,
  Mail,
  Music,
  Package,
  Pause,
  Play,
  Plus,
  Search,
  ShieldAlert,
  Tag,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useStore } from '../context/StoreContext';
import {
  ContactInquiryRecord,
  CouponRecord,
  LicenseType,
  MusicCategory,
  MusicProduct,
  OrderRecord,
  UserProfileRecord,
} from '../lib/types';
import { formatDuration, formatPrice } from '../data/seedCatalog';
import { ArtworkCover } from '../components/ArtworkCover';

function slugify(str: string): string {
  return (
    str
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 120) || 'item'
  );
}

const COVER_THEMES = [
  { id: 'sunset', label: 'Sunset' },
  { id: 'neon-blue', label: 'Neon Blue' },
  { id: 'amber-fire', label: 'Amber Fire' },
  { id: 'magenta', label: 'Magenta' },
  { id: 'violet-wave', label: 'Violet Wave' },
  { id: 'emerald-glow', label: 'Emerald' },
  { id: 'indigo-gold', label: 'Indigo Gold' },
  { id: 'cyan-aurora', label: 'Cyan Aurora' },
  { id: 'crimson-horizon', label: 'Crimson' },
  { id: 'amber-dusk', label: 'Golden Dusk' },
];

const CATEGORY_ICONS = [
  'Headphones',
  'Guitar',
  'Drum',
  'Music',
  'Sparkles',
  'Landmark',
  'Star',
  'Radio',
];

const ORDER_STATUSES: Array<OrderRecord['status']> = [
  'pending',
  'paid',
  'failed',
  'cancelled',
  'refunded',
];

interface NewsletterRow {
  id: string;
  email: string;
}

export function AdminPage({
  section,
}: {
  section: 'overview' | 'products' | 'orders' | 'customers' | 'categories';
}) {
  const {
    user,
    isAdmin,
    signInWithGoogle,
    navigate,
    products,
    categories,
    catalogLoadedFromDb,
    refreshCatalog,
    seedDatabaseCatalog,
    pushToast,
    activeTrack,
    isPlaying,
    playTrack,
  } = useStore();

  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [customers, setCustomers] = useState<UserProfileRecord[]>([]);
  const [coupons, setCoupons] = useState<CouponRecord[]>([]);
  const [inquiries, setInquiries] = useState<ContactInquiryRecord[]>([]);
  const [subscribers, setSubscribers] = useState<NewsletterRow[]>([]);
  const [seeding, setSeeding] = useState(false);

  // Music (Product) Add/Edit Form State
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [artistName, setArtistName] = useState('');
  const [categoryId, setCategoryId] = useState(categories[0]?.id || 'cat-pop');
  const [price, setPrice] = useState('9.99');
  const [compareAtPrice, setCompareAtPrice] = useState('');
  const [durationSec, setDurationSec] = useState('210');
  const [bpm, setBpm] = useState('120');
  const [musicalKey, setMusicalKey] = useState('C Minor');
  const [licenseType, setLicenseType] = useState<LicenseType>('personal');
  const [coverUrl, setCoverUrl] = useState('');
  const [coverTheme, setCoverTheme] = useState('violet-wave');
  const [description, setDescription] = useState('');
  const [isFeatured, setIsFeatured] = useState(false);
  const [isTrending, setIsTrending] = useState(true);
  const [isNewRelease, setIsNewRelease] = useState(true);
  const [isBestSeller, setIsBestSeller] = useState(false);
  const [onSale, setOnSale] = useState(false);
  const [active, setActive] = useState(true);
  const [savingProduct, setSavingProduct] = useState(false);
  const [productSearch, setProductSearch] = useState('');
  const [productCatFilter, setProductCatFilter] = useState('all');

  // Category Add/Edit Form State
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [catName, setCatName] = useState('');
  const [catColor, setCatColor] = useState('#7C3AED');
  const [catIcon, setCatIcon] = useState('Music');
  const [catDescription, setCatDescription] = useState('');

  // Coupon Form State
  const [couponCode, setCouponCode] = useState('');
  const [couponPct, setCouponPct] = useState('20');
  const [couponMin, setCouponMin] = useState('0');

  // Order Management State
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<'all' | OrderRecord['status']>('all');
  const [grantOrder, setGrantOrder] = useState<OrderRecord | null>(null);
  const [grantProductId, setGrantProductId] = useState<string>('');
  const [grantLicense, setGrantLicense] = useState<LicenseType>('personal');

  // Confirm delete state
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    if (!categories.find((c) => c.id === categoryId) && categories[0]) {
      setCategoryId(categories[0].id);
    }
  }, [categories, categoryId]);

  useEffect(() => {
    if (!grantProductId && products[0]) {
      setGrantProductId(products[0].id);
    }
  }, [grantProductId, products]);

  useEffect(() => {
    if (!user || !isAdmin) return;
    const loadAdmin = async () => {
      try {
        const [ordSnap, usrSnap, cpnSnap, cntSnap, newsSnap] = await Promise.all([
          getDocs(query(collection(db, 'orders'), limit(100))),
          getDocs(query(collection(db, 'users'), limit(100))),
          getDocs(query(collection(db, 'coupons'), limit(50))),
          getDocs(query(collection(db, 'contacts'), limit(50))),
          getDocs(query(collection(db, 'newsletter'), limit(100))),
        ]);
        setOrders(ordSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<OrderRecord, 'id'>) })));
        setCustomers(usrSnap.docs.map((d) => d.data() as UserProfileRecord));
        setCoupons(cpnSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CouponRecord, 'id'>) })));
        setInquiries(cntSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ContactInquiryRecord, 'id'>) })));
        setSubscribers(
          newsSnap.docs.map((d) => ({
            id: d.id,
            email: (d.data() as { email: string }).email,
          }))
        );
      } catch (err) {
        console.warn('Admin load warning:', err);
      }
    };
    void loadAdmin();
  }, [isAdmin, user]);

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    return products.filter((p) => {
      if (productCatFilter !== 'all' && p.categoryId !== productCatFilter) return false;
      if (!q) return true;
      return `${p.title} ${p.artistName} ${p.categoryName}`.toLowerCase().includes(q);
    });
  }, [productCatFilter, productSearch, products]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((o) => {
      if (orderStatusFilter !== 'all' && o.status !== orderStatusFilter) return false;
      if (!q) return true;
      return `${o.orderNumber} ${o.customerEmail} ${o.paymentProvider}`.toLowerCase().includes(q);
    });
  }, [orderSearch, orderStatusFilter, orders]);

  if (!user || !isAdmin) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center">
        <div className="rounded-2xl bg-[#131322] border border-white/10 p-8 space-y-4">
          <ShieldAlert className="w-10 h-10 text-amber-400 mx-auto" />
          <h1 className="font-display font-bold text-2xl text-white">
            Administrator Access Required
          </h1>
          <p className="text-sm text-slate-400 leading-relaxed">
            Sign in with your verified administrator Google account (
            <strong className="text-white">rashedrrr898@gmail.com</strong>) to manage music tracks,
            categories, coupons, and customer orders.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            {!user ? (
              <button
                type="button"
                onClick={() => void signInWithGoogle()}
                className="px-6 py-2.5 rounded-full mw-purple-btn text-white text-sm font-semibold cursor-pointer"
              >
                Sign In with Google
              </button>
            ) : (
              <button
                type="button"
                onClick={() => navigate('/dashboard')}
                className="px-6 py-2.5 rounded-full mw-purple-btn text-white text-sm font-semibold cursor-pointer"
              >
                Go to Customer Dashboard
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const paidRevenue = orders
    .filter((o) => o.status === 'paid')
    .reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);
  const pendingCount = orders.filter((o) => o.status === 'pending').length;

  const revenueByCategory = categories.slice(0, 8).map((cat) => ({
    name: cat.name,
    tracks: products.filter((p) => p.categoryId === cat.id).length,
  }));

  const resetProductForm = () => {
    setEditingProductId(null);
    setTitle('');
    setArtistName('');
    setCategoryId(categories[0]?.id || 'cat-pop');
    setPrice('9.99');
    setCompareAtPrice('');
    setDurationSec('210');
    setBpm('120');
    setMusicalKey('C Minor');
    setLicenseType('personal');
    setCoverUrl('');
    setCoverTheme('violet-wave');
    setDescription('');
    setIsFeatured(false);
    setIsTrending(true);
    setIsNewRelease(true);
    setIsBestSeller(false);
    setOnSale(false);
    setActive(true);
  };

  const startEditProduct = (p: MusicProduct) => {
    setEditingProductId(p.id);
    setTitle(p.title);
    setArtistName(p.artistName);
    setCategoryId(p.categoryId);
    setPrice(String(p.price));
    setCompareAtPrice(p.compareAtPrice && p.compareAtPrice > 0 ? String(p.compareAtPrice) : '');
    setDurationSec(String(p.durationSec || 210));
    setBpm(String(p.bpm || 120));
    setMusicalKey(p.musicalKey || 'C Minor');
    setLicenseType(p.licenseType || 'personal');
    setCoverUrl(p.coverUrl || '');
    setCoverTheme(p.coverTheme || 'violet-wave');
    setDescription(p.description || '');
    setIsFeatured(Boolean(p.isFeatured));
    setIsTrending(Boolean(p.isTrending));
    setIsNewRelease(Boolean(p.isNewRelease));
    setIsBestSeller(Boolean(p.isBestSeller));
    setOnSale(Boolean(p.onSale));
    setActive(p.active !== false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSeed = async () => {
    setSeeding(true);
    try {
      await seedDatabaseCatalog();
    } finally {
      setSeeding(false);
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !artistName.trim()) {
      pushToast('Track title and artist name are required.', 'error');
      return;
    }
    const cleanCoverUrl = coverUrl.trim();
    if (cleanCoverUrl && !/^(\/|https?:\/\/)/i.test(cleanCoverUrl)) {
      pushToast('Cover URL must start with https://, http://, or /assets/...', 'error');
      return;
    }
    setSavingProduct(true);
    const slug = slugify(title);
    const cat = categories.find((c) => c.id === categoryId) || categories[0];
    const prodId = editingProductId || `${slug}-${Date.now().toString().slice(-4)}`.slice(0, 128);
    const numericPrice = Math.max(0.5, Number(price) || 9.99);
    const numericCompare = compareAtPrice.trim() ? Math.max(0, Number(compareAtPrice) || 0) : 0;

    try {
      const payload = {
        title: title.trim().slice(0, 120),
        slug,
        artistName: artistName.trim().slice(0, 100),
        artistSlug: slugify(artistName),
        description:
          description.trim().slice(0, 1200) || 'Studio-mastered digital music release.',
        categoryId: cat?.id || 'cat-pop',
        categoryName: cat?.name || 'Pop',
        coverUrl: cleanCoverUrl.slice(0, 500),
        coverTheme,
        durationSec: Math.max(10, Math.min(7200, Number(durationSec) || 210)),
        bpm: Math.max(40, Math.min(260, Number(bpm) || 120)),
        musicalKey: musicalKey.trim().slice(0, 24) || 'C Minor',
        price: numericPrice,
        compareAtPrice: numericCompare,
        rating: 4.8,
        reviewCount: 0,
        licenseType,
        licenseSummary: 'Includes uncompressed WAV + 320kbps MP3 master files.',
        previewSeed: Math.floor(Math.random() * 9000) + 100,
        isFeatured,
        isTrending,
        isNewRelease,
        isBestSeller,
        onSale: onSale || numericCompare > numericPrice,
        active,
        updatedAt: serverTimestamp(),
      };

      if (editingProductId) {
        const existingProd = products.find((p) => p.id === editingProductId);
        await updateDoc(doc(db, 'products', editingProductId), {
          ...payload,
          rating: existingProd?.rating ?? 4.8,
          reviewCount: existingProd?.reviewCount ?? 0,
          previewSeed: existingProd?.previewSeed ?? payload.previewSeed,
        });
        pushToast(`Updated "${title.trim()}".`, 'success');
      } else {
        await setDoc(doc(db, 'products', prodId), {
          ...payload,
          createdAt: serverTimestamp(),
        });
        pushToast(`Added "${title.trim()}" to catalog!`, 'success');
      }
      resetProductForm();
      await refreshCatalog();
    } catch (error) {
      console.error('Save product error:', error);
      pushToast('Could not save track. Click "Initialize DB Catalog" first if database is empty.', 'error');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleDeleteProduct = async (prodId: string) => {
    try {
      await deleteDoc(doc(db, 'products', prodId));
      setConfirmDeleteId(null);
      await refreshCatalog();
      pushToast('Track deleted from catalog.', 'info');
    } catch {
      pushToast('Could not delete track.', 'error');
    }
  };

  const startEditCategory = (cat: MusicCategory) => {
    setEditingCategoryId(cat.id);
    setCatName(cat.name);
    setCatColor(cat.color);
    setCatIcon(cat.icon || 'Music');
    setCatDescription(cat.description || '');
  };

  const resetCategoryForm = () => {
    setEditingCategoryId(null);
    setCatName('');
    setCatColor('#7C3AED');
    setCatIcon('Music');
    setCatDescription('');
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;
    const slug = slugify(catName);
    const id = editingCategoryId || `cat-${slug}`.slice(0, 128);
    try {
      if (editingCategoryId) {
        await updateDoc(doc(db, 'categories', id), {
          name: catName.trim().slice(0, 60),
          slug,
          color: catColor,
          icon: catIcon,
          description: catDescription.trim().slice(0, 260),
          updatedAt: serverTimestamp(),
        });
        pushToast(`Updated category "${catName.trim()}".`, 'success');
      } else {
        await setDoc(doc(db, 'categories', id), {
          name: catName.trim().slice(0, 60),
          slug,
          color: catColor,
          icon: catIcon,
          description: catDescription.trim().slice(0, 260) || `${catName.trim()} tracks and licenses.`,
          sortOrder: categories.length + 1,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        pushToast(`Created category "${catName.trim()}".`, 'success');
      }
      resetCategoryForm();
      await refreshCatalog();
    } catch {
      pushToast('Could not save category. Click "Initialize DB Catalog" first if empty.', 'error');
    }
  };

  const handleDeleteCategory = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'categories', id));
      await refreshCatalog();
      pushToast('Category removed.', 'info');
    } catch {
      pushToast('Could not remove category.', 'error');
    }
  };

  const handleSaveCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = couponCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    if (code.length < 2) {
      pushToast('Coupon code must be at least 2 characters.', 'error');
      return;
    }
    const pct = Math.max(1, Math.min(95, Number(couponPct) || 20));
    const minAmt = Math.max(0, Number(couponMin) || 0);
    try {
      await setDoc(doc(db, 'coupons', code), {
        code,
        discountPercent: pct,
        minOrderAmount: minAmt,
        maxUses: 1000,
        usedCount: 0,
        active: true,
        description: `${pct}% promotional discount`,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setCoupons((prev) => [
        {
          id: code,
          code,
          discountPercent: pct,
          minOrderAmount: minAmt,
          maxUses: 1000,
          usedCount: 0,
          active: true,
        },
        ...prev.filter((c) => c.id !== code),
      ]);
      setCouponCode('');
      pushToast(`Coupon ${code} saved (${pct}% off).`, 'success');
    } catch {
      pushToast('Could not save coupon.', 'error');
    }
  };

  const handleToggleCoupon = async (cpn: CouponRecord) => {
    try {
      await updateDoc(doc(db, 'coupons', cpn.id), {
        active: !cpn.active,
        updatedAt: serverTimestamp(),
      });
      setCoupons((prev) => prev.map((c) => (c.id === cpn.id ? { ...c, active: !c.active } : c)));
      pushToast(`${cpn.code} is now ${!cpn.active ? 'active' : 'paused'}.`, 'info');
    } catch {
      pushToast('Could not update coupon status.', 'error');
    }
  };

  const handleDeleteCoupon = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'coupons', id));
      setCoupons((prev) => prev.filter((c) => c.id !== id));
      pushToast('Coupon deleted.', 'info');
    } catch {
      pushToast('Could not delete coupon.', 'error');
    }
  };

  const handleOrderStatusChange = async (ord: OrderRecord, status: OrderRecord['status']) => {
    try {
      await updateDoc(doc(db, 'orders', ord.id), {
        status,
        updatedAt: serverTimestamp(),
      });
      setOrders((prev) => prev.map((o) => (o.id === ord.id ? { ...o, status } : o)));
      pushToast(`Order ${ord.orderNumber} updated to ${status}.`, 'success');
    } catch {
      pushToast('Could not update order status.', 'error');
    }
  };

  const handleGrantLibraryLicense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!grantOrder) return;
    const track = products.find((p) => p.id === grantProductId) || products[0];
    if (!track) {
      pushToast('No tracks available in catalog.', 'error');
      return;
    }
    try {
      await updateDoc(doc(db, 'orders', grantOrder.id), {
        status: 'paid',
        paymentReference: grantOrder.paymentReference || `ADMIN-${Date.now()}`,
        updatedAt: serverTimestamp(),
      });
      const entryId = `${grantOrder.userId}_${track.id}_${Date.now().toString().slice(-4)}`.slice(
        0,
        128
      );
      await setDoc(doc(db, 'library', entryId), {
        userId: grantOrder.userId,
        productId: track.id,
        orderId: grantOrder.id,
        title: track.title.slice(0, 120),
        artistName: track.artistName.slice(0, 100),
        categoryName: track.categoryName.slice(0, 60),
        coverUrl: (track.coverUrl || '').slice(0, 500),
        coverTheme: track.coverTheme || 'violet-wave',
        licenseType: grantLicense,
        durationSec: track.durationSec,
        bpm: track.bpm || 118,
        previewSeed: track.previewSeed || 101,
        downloadCount: 0,
        maxDownloads: 10,
        purchasedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setOrders((prev) =>
        prev.map((o) => (o.id === grantOrder.id ? { ...o, status: 'paid' } : o))
      );
      pushToast(
        `Granted "${track.title}" (${grantLicense}) to ${grantOrder.customerEmail}.`,
        'success'
      );
      setGrantOrder(null);
    } catch {
      pushToast('Could not grant license. Make sure catalog is initialized in DB.', 'error');
    }
  };

  const handleDeleteOrder = async (ordId: string) => {
    try {
      await deleteDoc(doc(db, 'orders', ordId));
      setOrders((prev) => prev.filter((o) => o.id !== ordId));
      pushToast('Order deleted.', 'info');
    } catch {
      pushToast('Could not delete order.', 'error');
    }
  };

  const handleInquiryStatus = async (inq: ContactInquiryRecord, status: ContactInquiryRecord['status']) => {
    try {
      await updateDoc(doc(db, 'contacts', inq.id), { status });
      setInquiries((prev) => prev.map((i) => (i.id === inq.id ? { ...i, status } : i)));
      pushToast(`Inquiry marked ${status}.`, 'info');
    } catch {
      pushToast('Could not update inquiry status.', 'error');
    }
  };

  const tabs = [
    { id: 'overview', label: 'Analytics Overview', path: '/admin', icon: BarChart3 },
    { id: 'products', label: 'Add & Manage Music', path: '/admin/products', icon: Music },
    { id: 'categories', label: 'Categories & Coupons', path: '/admin/categories', icon: FolderKanban },
    { id: 'orders', label: 'Order Management', path: '/admin/orders', icon: Package },
    { id: 'customers', label: 'Customers & Leads', path: '/admin/customers', icon: Users },
  ];

  const statusTone = (status: OrderRecord['status']) => {
    switch (status) {
      case 'paid':
        return 'text-emerald-300 bg-emerald-500/15 border-emerald-500/30';
      case 'pending':
        return 'text-amber-300 bg-amber-500/15 border-amber-500/30';
      case 'cancelled':
      case 'failed':
        return 'text-rose-300 bg-rose-500/15 border-rose-500/30';
      default:
        return 'text-sky-300 bg-sky-500/15 border-sky-500/30';
    }
  };

  return (
    <div className="max-w-[1380px] mx-auto px-4 lg:px-6 py-8 grid lg:grid-cols-12 gap-6 items-start">
      {/* Admin Sidebar */}
      <aside className="lg:col-span-3 rounded-2xl bg-[#121220] border border-white/[0.08] p-4 space-y-1.5 lg:sticky lg:top-[88px]">
        <div className="px-3 py-2.5 border-b border-white/[0.08] mb-2">
          <p className="font-display font-bold text-lg text-white">Admin Panel</p>
          <p className="text-xs text-amber-300 truncate">{user.email}</p>
        </div>

        {tabs.map((t) => {
          const Icon = t.icon;
          const isCurrent = section === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => navigate(t.path)}
              className={`w-full px-3.5 py-2.5 rounded-xl text-sm font-medium flex items-center gap-2.5 transition-colors cursor-pointer ${
                isCurrent
                  ? 'bg-gradient-to-r from-[#7C3AED] to-[#9333EA] text-white shadow-lg'
                  : 'text-slate-300 hover:bg-white/5 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{t.label}</span>
            </button>
          );
        })}

        <div className="pt-3 mt-3 border-t border-white/[0.08] space-y-2">
          <button
            type="button"
            disabled={seeding}
            onClick={() => void handleSeed()}
            className="w-full py-2.5 px-3 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-white flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <Database className="w-3.5 h-3.5" />
            <span>
              {seeding
                ? 'Publishing...'
                : catalogLoadedFromDb
                ? 'Sync Starter Catalog'
                : 'Initialize DB Catalog'}
            </span>
          </button>
          <p className="text-[11px] text-slate-500 text-center">
            {catalogLoadedFromDb ? 'Database catalog synced' : 'Run once to save starter tracks to DB'}
          </p>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="lg:col-span-9 space-y-6">
        {/* OVERVIEW */}
        {section === 'overview' && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="font-display font-bold text-2xl sm:text-3xl text-white">
                  Store Analytics
                </h1>
                <p className="text-sm text-slate-400 mt-0.5">
                  Manage tracks, genres, orders, customers, and coupons from one workspace.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => navigate('/admin/products')}
                  className="px-4 py-2 rounded-xl mw-purple-btn text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Music</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/admin/categories')}
                  className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-semibold cursor-pointer"
                >
                  Categories
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/admin/orders')}
                  className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-semibold cursor-pointer"
                >
                  Orders ({pendingCount} pending)
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="rounded-2xl bg-[#121220] border border-white/[0.08] p-5">
                <p className="text-xs text-slate-400">Verified Revenue</p>
                <p className="font-display font-bold text-2xl text-white tabular-nums mt-1">
                  {formatPrice(paidRevenue)}
                </p>
              </div>
              <div className="rounded-2xl bg-[#121220] border border-white/[0.08] p-5">
                <p className="text-xs text-slate-400">Total Music Tracks</p>
                <p className="font-display font-bold text-2xl text-white tabular-nums mt-1">
                  {products.length}
                </p>
              </div>
              <div className="rounded-2xl bg-[#121220] border border-white/[0.08] p-5">
                <p className="text-xs text-slate-400">Orders / Pending</p>
                <p className="font-display font-bold text-2xl text-white tabular-nums mt-1">
                  {orders.length} / <span className="text-amber-300">{pendingCount}</span>
                </p>
              </div>
              <div className="rounded-2xl bg-[#121220] border border-white/[0.08] p-5">
                <p className="text-xs text-slate-400">Customers</p>
                <p className="font-display font-bold text-2xl text-white tabular-nums mt-1">
                  {customers.length}
                </p>
              </div>
            </div>

            <div className="rounded-2xl bg-[#121220] border border-white/[0.08] p-6 space-y-4">
              <h2 className="font-display font-bold text-lg text-white">Tracks by Category</h2>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={revenueByCategory}>
                    <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} />
                    <YAxis stroke="#94a3b8" fontSize={12} allowDecimals={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#141424',
                        border: '1px solid rgba(255,255,255,0.1)',
                        borderRadius: '10px',
                        color: '#fff',
                      }}
                    />
                    <Bar dataKey="tracks" fill="#8B3DFF" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </>
        )}

        {/* ADD & MANAGE MUSIC */}
        {section === 'products' && (
          <div className="space-y-6">
            <form
              onSubmit={handleSaveProduct}
              className="rounded-2xl bg-[#121220] border border-white/[0.08] p-6 space-y-5"
            >
              <div className="flex items-center justify-between gap-3">
                <h1 className="font-display font-bold text-xl text-white flex items-center gap-2">
                  <Plus className="w-5 h-5 text-[#A855F7]" />
                  <span>{editingProductId ? 'Edit Music Track' : 'Add New Music Track'}</span>
                </h1>
                {editingProductId && (
                  <button
                    type="button"
                    onClick={resetProductForm}
                    className="text-xs text-slate-300 hover:text-white inline-flex items-center gap-1"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Cancel Edit</span>
                  </button>
                )}
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <label className="space-y-1 text-xs text-slate-300">
                  <span>Track Title *</span>
                  <input
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Electric Night"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#19192b] border border-white/10 text-sm text-white focus:outline-none focus:border-[#8B3DFF]"
                  />
                </label>

                <label className="space-y-1 text-xs text-slate-300">
                  <span>Artist Name *</span>
                  <input
                    required
                    value={artistName}
                    onChange={(e) => setArtistName(e.target.value)}
                    placeholder="e.g. DJ Nova"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#19192b] border border-white/10 text-sm text-white focus:outline-none focus:border-[#8B3DFF]"
                  />
                </label>

                <label className="space-y-1 text-xs text-slate-300">
                  <span>Category *</span>
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#19192b] border border-white/10 text-sm text-white focus:outline-none focus:border-[#8B3DFF]"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1 text-xs text-slate-300">
                  <span>Price (USD) *</span>
                  <input
                    required
                    type="number"
                    step="0.01"
                    min="0.5"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#19192b] border border-white/10 text-sm text-white"
                  />
                </label>

                <label className="space-y-1 text-xs text-slate-300">
                  <span>Compare-at Sale Price (optional)</span>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={compareAtPrice}
                    onChange={(e) => setCompareAtPrice(e.target.value)}
                    placeholder="e.g. 14.99"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#19192b] border border-white/10 text-sm text-white"
                  />
                </label>

                <label className="space-y-1 text-xs text-slate-300">
                  <span>Default License</span>
                  <select
                    value={licenseType}
                    onChange={(e) => setLicenseType(e.target.value as LicenseType)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#19192b] border border-white/10 text-sm text-white"
                  >
                    <option value="personal">Personal Listening</option>
                    <option value="commercial">Commercial License</option>
                    <option value="exclusive">Exclusive Rights</option>
                  </select>
                </label>

                <label className="space-y-1 text-xs text-slate-300">
                  <span>Duration (seconds)</span>
                  <input
                    type="number"
                    min="10"
                    max="7200"
                    value={durationSec}
                    onChange={(e) => setDurationSec(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#19192b] border border-white/10 text-sm text-white"
                  />
                </label>

                <label className="space-y-1 text-xs text-slate-300">
                  <span>BPM</span>
                  <input
                    type="number"
                    min="40"
                    max="260"
                    value={bpm}
                    onChange={(e) => setBpm(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#19192b] border border-white/10 text-sm text-white"
                  />
                </label>

                <label className="space-y-1 text-xs text-slate-300">
                  <span>Musical Key</span>
                  <input
                    value={musicalKey}
                    onChange={(e) => setMusicalKey(e.target.value)}
                    placeholder="e.g. A Minor"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#19192b] border border-white/10 text-sm text-white"
                  />
                </label>
              </div>

              <div className="grid sm:grid-cols-12 gap-4 items-center">
                <div className="sm:col-span-8 space-y-3">
                  <label className="block space-y-1 text-xs text-slate-300">
                    <span>Album Cover Image URL (optional — leaves blank to use theme artwork)</span>
                    <input
                      value={coverUrl}
                      onChange={(e) => setCoverUrl(e.target.value)}
                      placeholder="/assets/music-world/cover-feel-the-beat.jpg or https://..."
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#19192b] border border-white/10 text-sm text-white"
                    />
                  </label>

                  <label className="block space-y-1 text-xs text-slate-300">
                    <span>Artwork Gradient Theme</span>
                    <select
                      value={coverTheme}
                      onChange={(e) => setCoverTheme(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#19192b] border border-white/10 text-sm text-white"
                    >
                      {COVER_THEMES.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="sm:col-span-4">
                  <div className="aspect-[4/3] w-full rounded-xl overflow-hidden border border-white/10">
                    <ArtworkCover
                      coverUrl={coverUrl || undefined}
                      coverTheme={coverTheme}
                      title={title || 'Preview Cover'}
                      artistName={artistName || 'Artist'}
                    />
                  </div>
                </div>
              </div>

              <label className="block space-y-1 text-xs text-slate-300">
                <span>Description & Licensing Notes</span>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe the mood, instruments, and ideal use cases..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#19192b] border border-white/10 text-sm text-white"
                />
              </label>

              <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-200">
                {[
                  { label: 'Featured', value: isFeatured, set: setIsFeatured },
                  { label: 'Trending', value: isTrending, set: setIsTrending },
                  { label: 'New Release', value: isNewRelease, set: setIsNewRelease },
                  { label: 'Best Seller', value: isBestSeller, set: setIsBestSeller },
                  { label: 'On Sale', value: onSale, set: setOnSale },
                  { label: 'Active in Store', value: active, set: setActive },
                ].map((flag) => (
                  <label key={flag.label} className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={flag.value}
                      onChange={(e) => flag.set(e.target.checked)}
                      className="accent-[#8B3DFF] w-4 h-4 rounded"
                    />
                    <span>{flag.label}</span>
                  </label>
                ))}
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="submit"
                  disabled={savingProduct}
                  className="px-6 py-2.5 rounded-xl mw-purple-btn text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
                >
                  {savingProduct
                    ? 'Saving...'
                    : editingProductId
                    ? 'Update Music Track'
                    : 'Publish Music Track'}
                </button>
                {editingProductId && (
                  <button
                    type="button"
                    onClick={resetProductForm}
                    className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-sm text-white"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>

            {/* Filter + Music List */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-3">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    placeholder="Filter tracks by title or artist..."
                    className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#121220] border border-white/10 text-sm text-white"
                  />
                </div>
                <select
                  value={productCatFilter}
                  onChange={(e) => setProductCatFilter(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-[#121220] border border-white/10 text-sm text-white"
                >
                  <option value="all">All Categories</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="overflow-x-auto rounded-2xl bg-[#121220] border border-white/[0.08]">
                <table className="w-full text-sm text-left">
                  <thead className="border-b border-white/[0.08] text-xs text-slate-400">
                    <tr>
                      <th className="py-3 px-4">Track</th>
                      <th className="py-3 px-4">Category</th>
                      <th className="py-3 px-4">Duration / BPM</th>
                      <th className="py-3 px-4">Price</th>
                      <th className="py-3 px-4">Flags</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06]">
                    {filteredProducts.map((p) => {
                      const playingThis = activeTrack?.id === p.id && isPlaying;
                      return (
                        <tr key={p.id} className="hover:bg-white/[0.02]">
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-3">
                              <button
                                type="button"
                                onClick={() => playTrack(p)}
                                aria-label={`Preview ${p.title}`}
                                className="w-8 h-8 rounded-full bg-[#7C3AED]/25 hover:bg-[#7C3AED] text-purple-200 hover:text-white flex items-center justify-center shrink-0 cursor-pointer"
                              >
                                {playingThis ? (
                                  <Pause className="w-3.5 h-3.5 fill-current" />
                                ) : (
                                  <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                                )}
                              </button>
                              <div className="w-11 h-8 rounded-md overflow-hidden shrink-0">
                                <ArtworkCover
                                  coverUrl={p.coverUrl}
                                  coverTheme={p.coverTheme}
                                  title={p.title}
                                />
                              </div>
                              <div className="min-w-0">
                                <p className="font-medium text-white truncate">{p.title}</p>
                                <p className="text-xs text-slate-400 truncate">{p.artistName}</p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-4 text-slate-300">{p.categoryName}</td>
                          <td className="py-3 px-4 text-slate-400 tabular-nums text-xs">
                            {formatDuration(p.durationSec)} · {p.bpm || 118} BPM
                          </td>
                          <td className="py-3 px-4 font-semibold text-white tabular-nums">
                            {formatPrice(p.price)}
                          </td>
                          <td className="py-3 px-4 text-xs text-purple-300">
                            {[
                              p.isFeatured ? 'Featured' : null,
                              p.onSale ? 'Sale' : null,
                              p.isTrending ? 'Trending' : null,
                            ]
                              .filter(Boolean)
                              .join(' · ') || 'Standard'}
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => startEditProduct(p)}
                              aria-label={`Edit ${p.title}`}
                              className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 mr-1 cursor-pointer"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            {confirmDeleteId === p.id ? (
                              <button
                                type="button"
                                onClick={() => void handleDeleteProduct(p.id)}
                                className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold cursor-pointer"
                              >
                                Confirm
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(p.id)}
                                aria-label={`Delete ${p.title}`}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* CATEGORIES & COUPONS */}
        {section === 'categories' && (
          <div className="grid md:grid-cols-12 gap-6 items-start">
            <div className="md:col-span-7 rounded-2xl bg-[#121220] border border-white/[0.08] p-6 space-y-5">
              <div className="flex items-center justify-between">
                <h1 className="font-display font-bold text-xl text-white">
                  {editingCategoryId ? 'Edit Category' : 'Add & Manage Categories'}
                </h1>
                {editingCategoryId && (
                  <button
                    type="button"
                    onClick={resetCategoryForm}
                    className="text-xs text-slate-400 hover:text-white"
                  >
                    Cancel
                  </button>
                )}
              </div>

              <form onSubmit={handleSaveCategory} className="space-y-3">
                <div className="grid sm:grid-cols-12 gap-3">
                  <input
                    required
                    value={catName}
                    onChange={(e) => setCatName(e.target.value)}
                    placeholder="Category name (e.g. Lo-Fi)"
                    className="sm:col-span-6 px-3.5 py-2.5 rounded-xl bg-[#19192b] border border-white/10 text-sm text-white"
                  />
                  <select
                    value={catIcon}
                    onChange={(e) => setCatIcon(e.target.value)}
                    className="sm:col-span-4 px-3 py-2.5 rounded-xl bg-[#19192b] border border-white/10 text-sm text-white"
                  >
                    {CATEGORY_ICONS.map((ic) => (
                      <option key={ic} value={ic}>
                        {ic}
                      </option>
                    ))}
                  </select>
                  <input
                    type="color"
                    value={catColor}
                    onChange={(e) => setCatColor(e.target.value)}
                    aria-label="Category badge color"
                    className="sm:col-span-2 w-full h-10 rounded-xl bg-transparent border border-white/10 cursor-pointer"
                  />
                </div>
                <input
                  value={catDescription}
                  onChange={(e) => setCatDescription(e.target.value)}
                  placeholder="Short description for this music category"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#19192b] border border-white/10 text-sm text-white"
                />
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl mw-purple-btn text-white text-sm font-semibold cursor-pointer"
                >
                  {editingCategoryId ? 'Update Category' : 'Add Category'}
                </button>
              </form>

              <div className="space-y-2 pt-2 border-t border-white/[0.08]">
                {categories.map((c) => {
                  const count = products.filter((p) => p.categoryId === c.id).length;
                  return (
                    <div
                      key={c.id}
                      className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-[#18182b] border border-white/[0.05]"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className="w-4 h-4 rounded-full shrink-0"
                          style={{ backgroundColor: c.color }}
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-white truncate">{c.name}</p>
                          <p className="text-xs text-slate-400 truncate">
                            {c.slug} · {count} tracks
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => startEditCategory(c)}
                          aria-label={`Edit ${c.name}`}
                          className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteCategory(c.id)}
                          aria-label={`Delete ${c.name}`}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="md:col-span-5 rounded-2xl bg-[#121220] border border-white/[0.08] p-6 space-y-4">
              <h2 className="font-display font-bold text-xl text-white flex items-center gap-2">
                <Tag className="w-5 h-5 text-[#FACC15]" />
                <span>Discount Coupons</span>
              </h2>
              <form onSubmit={handleSaveCoupon} className="space-y-3">
                <div className="grid grid-cols-2 gap-2.5">
                  <input
                    required
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value)}
                    placeholder="CODE (e.g. SAVE25)"
                    className="col-span-2 px-3.5 py-2.5 rounded-xl bg-[#19192b] border border-white/10 text-sm text-white uppercase placeholder:normal-case"
                  />
                  <label className="space-y-1 text-xs text-slate-400">
                    <span>Discount %</span>
                    <input
                      required
                      type="number"
                      min={1}
                      max={95}
                      value={couponPct}
                      onChange={(e) => setCouponPct(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-[#19192b] border border-white/10 text-sm text-white"
                    />
                  </label>
                  <label className="space-y-1 text-xs text-slate-400">
                    <span>Min Order ($)</span>
                    <input
                      type="number"
                      min={0}
                      value={couponMin}
                      onChange={(e) => setCouponMin(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-[#19192b] border border-white/10 text-sm text-white"
                    />
                  </label>
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl mw-purple-btn text-white text-sm font-semibold cursor-pointer"
                >
                  Save Coupon
                </button>
              </form>

              <div className="space-y-2 pt-2 border-t border-white/[0.08]">
                {coupons.length === 0 ? (
                  <p className="text-xs text-slate-400 py-4 text-center">
                    No coupons in DB yet — click Initialize DB Catalog or add one above.
                  </p>
                ) : (
                  coupons.map((cpn) => (
                    <div
                      key={cpn.id}
                      className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-[#18182b]"
                    >
                      <div>
                        <p className="text-sm font-bold text-[#FACC15]">{cpn.code}</p>
                        <p className="text-xs text-slate-400 tabular-nums">
                          {cpn.discountPercent}% off · min ${cpn.minOrderAmount}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void handleToggleCoupon(cpn)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                            cpn.active
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : 'bg-slate-600/30 text-slate-300'
                          }`}
                        >
                          {cpn.active ? 'Active' : 'Paused'}
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteCoupon(cpn.id)}
                          aria-label={`Delete ${cpn.code}`}
                          className="p-1 text-slate-400 hover:text-rose-400"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* ORDER MANAGEMENT */}
        {section === 'orders' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="font-display font-bold text-2xl text-white">Order Management</h1>
                <p className="text-sm text-slate-400">
                  Update payment statuses, verify pending orders, and grant downloadable licenses.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  placeholder="Search by order # or customer email..."
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#121220] border border-white/10 text-sm text-white"
                />
              </div>
              <select
                value={orderStatusFilter}
                onChange={(e) =>
                  setOrderStatusFilter(e.target.value as 'all' | OrderRecord['status'])
                }
                className="px-3.5 py-2.5 rounded-xl bg-[#121220] border border-white/10 text-sm text-white"
              >
                <option value="all">All Statuses</option>
                {ORDER_STATUSES.map((s) => (
                  <option key={s} value={s} className="capitalize">
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="overflow-x-auto rounded-2xl bg-[#121220] border border-white/[0.08]">
              <table className="w-full text-sm text-left">
                <thead className="border-b border-white/[0.08] text-xs text-slate-400">
                  <tr>
                    <th className="py-3 px-4">Order</th>
                    <th className="py-3 px-4">Customer</th>
                    <th className="py-3 px-4">Gateway</th>
                    <th className="py-3 px-4">Total</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {filteredOrders.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-slate-400">
                        No matching orders found.
                      </td>
                    </tr>
                  ) : (
                    filteredOrders.map((ord) => (
                      <tr key={ord.id} className="hover:bg-white/[0.02]">
                        <td className="py-3 px-4 text-white font-semibold tabular-nums">
                          {ord.orderNumber}
                        </td>
                        <td className="py-3 px-4 text-slate-300">{ord.customerEmail}</td>
                        <td className="py-3 px-4 text-slate-400 capitalize">
                          {ord.paymentProvider.replace('_', ' ')}
                        </td>
                        <td className="py-3 px-4 text-white font-semibold tabular-nums">
                          {formatPrice(ord.totalAmount)}
                        </td>
                        <td className="py-3 px-4">
                          <select
                            value={ord.status}
                            onChange={(e) =>
                              void handleOrderStatusChange(
                                ord,
                                e.target.value as OrderRecord['status']
                              )
                            }
                            aria-label={`Change status for ${ord.orderNumber}`}
                            className={`px-2.5 py-1 rounded-lg border text-xs font-semibold capitalize bg-[#151526] cursor-pointer ${statusTone(
                              ord.status
                            )}`}
                          >
                            {ORDER_STATUSES.map((s) => (
                              <option key={s} value={s} className="bg-[#151526] text-white">
                                {s}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => {
                              setGrantOrder(ord);
                              setGrantProductId(products[0]?.id || '');
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 text-xs font-semibold mr-1.5 cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Grant Track</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteOrder(ord.id)}
                            aria-label={`Delete order ${ord.orderNumber}`}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Grant Track Modal */}
            {grantOrder && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                <div
                  className="absolute inset-0 bg-black/75 backdrop-blur-sm"
                  onClick={() => setGrantOrder(null)}
                />
                <form
                  onSubmit={handleGrantLibraryLicense}
                  className="relative z-10 w-full max-w-md rounded-2xl bg-[#141425] border border-white/15 p-6 space-y-4 shadow-2xl"
                >
                  <div className="flex items-center justify-between">
                    <h2 className="font-display font-bold text-lg text-white">
                      Grant Library License
                    </h2>
                    <button
                      type="button"
                      onClick={() => setGrantOrder(null)}
                      className="text-slate-400 hover:text-white"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                  <p className="text-xs text-slate-400">
                    Fulfill order <strong className="text-white">{grantOrder.orderNumber}</strong> for{' '}
                    <strong className="text-white">{grantOrder.customerEmail}</strong>. This marks the
                    order Paid and unlocks downloads in their library.
                  </p>
                  <label className="block space-y-1 text-xs text-slate-300">
                    <span>Select Music Track</span>
                    <select
                      value={grantProductId}
                      onChange={(e) => setGrantProductId(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-[#1c1c30] border border-white/10 text-sm text-white"
                    >
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.title} — {p.artistName}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block space-y-1 text-xs text-slate-300">
                    <span>License Tier</span>
                    <select
                      value={grantLicense}
                      onChange={(e) => setGrantLicense(e.target.value as LicenseType)}
                      className="w-full px-3 py-2.5 rounded-xl bg-[#1c1c30] border border-white/10 text-sm text-white"
                    >
                      <option value="personal">Personal Listening</option>
                      <option value="commercial">Commercial License</option>
                      <option value="exclusive">Exclusive Rights</option>
                    </select>
                  </label>
                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setGrantOrder(null)}
                      className="px-4 py-2 rounded-xl bg-white/10 text-sm text-white"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 rounded-xl mw-purple-btn text-sm font-semibold text-white cursor-pointer"
                    >
                      Mark Paid & Grant
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        )}

        {/* CUSTOMERS & LEADS */}
        {section === 'customers' && (
          <div className="space-y-6">
            <h1 className="font-display font-bold text-2xl text-white">
              Customers, Inquiries & Newsletter
            </h1>

            <div className="overflow-x-auto rounded-2xl bg-[#121220] border border-white/[0.08]">
              <table className="w-full text-sm text-left">
                <thead className="border-b border-white/[0.08] text-xs text-slate-400">
                  <tr>
                    <th className="py-3 px-4">Customer Name</th>
                    <th className="py-3 px-4">Email</th>
                    <th className="py-3 px-4">Country</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {customers.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="py-8 text-center text-slate-400">
                        No registered customers synced yet.
                      </td>
                    </tr>
                  ) : (
                    customers.map((c) => (
                      <tr key={c.uid}>
                        <td className="py-3 px-4 text-white font-medium">{c.displayName}</td>
                        <td className="py-3 px-4 text-slate-300">{c.email}</td>
                        <td className="py-3 px-4 text-slate-400">{c.country || '—'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <div className="rounded-2xl bg-[#121220] border border-white/[0.08] p-5 space-y-3">
                <h2 className="font-display font-bold text-lg text-white">
                  Contact Messages ({inquiries.length})
                </h2>
                {inquiries.length === 0 ? (
                  <p className="text-xs text-slate-400">No support messages yet.</p>
                ) : (
                  inquiries.map((inq) => (
                    <div
                      key={inq.id}
                      className="rounded-xl bg-[#18182b] border border-white/[0.05] p-3.5 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2 text-xs">
                        <div>
                          <p className="font-semibold text-white">{inq.subject}</p>
                          <p className="text-slate-400">
                            {inq.name} · {inq.email}
                          </p>
                        </div>
                        <select
                          value={inq.status}
                          onChange={(e) =>
                            void handleInquiryStatus(
                              inq,
                              e.target.value as ContactInquiryRecord['status']
                            )
                          }
                          className="px-2 py-1 rounded bg-[#121220] border border-white/10 text-[11px] text-purple-200 capitalize"
                        >
                          <option value="new">new</option>
                          <option value="replied">replied</option>
                          <option value="closed">closed</option>
                        </select>
                      </div>
                      <p className="text-sm text-slate-300">{inq.message}</p>
                    </div>
                  ))
                )}
              </div>

              <div className="rounded-2xl bg-[#121220] border border-white/[0.08] p-5 space-y-3">
                <h2 className="font-display font-bold text-lg text-white flex items-center gap-2">
                  <Mail className="w-4 h-4 text-[#A855F7]" />
                  <span>Newsletter Subscribers ({subscribers.length})</span>
                </h2>
                {subscribers.length === 0 ? (
                  <p className="text-xs text-slate-400">No newsletter signups yet.</p>
                ) : (
                  <ul className="space-y-1.5 text-sm text-slate-300">
                    {subscribers.map((s) => (
                      <li
                        key={s.id}
                        className="px-3 py-2 rounded-lg bg-[#18182b] truncate"
                      >
                        {s.email}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
