import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import {
  User,
  onAuthStateChanged,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  deleteDoc,
  query,
  where,
  limit,
  serverTimestamp,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  CartItem,
  CouponRecord,
  GatewayStatus,
  LicenseTier,
  LicenseType,
  MusicCategory,
  MusicProduct,
  WishlistItemRecord,
} from '../lib/types';
import {
  SEED_CATEGORIES,
  SEED_COUPONS,
  SEED_LICENSES,
  SEED_PRODUCTS,
} from '../data/seedCatalog';
import { previewEngine } from '../lib/audioEngine';

export interface ToastMessage {
  id: string;
  text: string;
  kind: 'success' | 'info' | 'error';
}

interface StoreContextValue {
  route: string;
  navigate: (to: string) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;

  // Auth
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;

  // Catalog
  categories: MusicCategory[];
  products: MusicProduct[];
  licenses: LicenseTier[];
  catalogLoadedFromDb: boolean;
  refreshCatalog: () => Promise<void>;
  seedDatabaseCatalog: () => Promise<void>;

  // Cart & Coupon
  cart: CartItem[];
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  addToCart: (product: MusicProduct, licenseType?: LicenseType) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  appliedCoupon: CouponRecord | null;
  applyCouponCode: (code: string) => Promise<{ ok: boolean; message: string }>;
  removeCoupon: () => void;

  // Wishlist
  wishlist: WishlistItemRecord[];
  wishlistOpen: boolean;
  setWishlistOpen: (open: boolean) => void;
  isWishlisted: (productId: string) => boolean;
  toggleWishlist: (product: MusicProduct) => Promise<void>;

  // Audio player
  activeTrack: MusicProduct | null;
  isPlaying: boolean;
  elapsed: number;
  previewDuration: number;
  volume: number;
  playTrack: (product: MusicProduct) => void;
  togglePlayPause: () => void;
  seekTrack: (sec: number) => void;
  setPlayerVolume: (vol: number) => void;
  closePlayer: () => void;

  // Video modal
  videoModalOpen: boolean;
  setVideoModalOpen: (open: boolean) => void;

  // Payment gateways
  gateways: GatewayStatus | null;

  // Toasts
  toasts: ToastMessage[];
  pushToast: (text: string, kind?: ToastMessage['kind']) => void;
  dismissToast: (id: string) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

const CART_STORAGE_KEY = 'mw_cart_v1';
const BOOTSTRAP_ADMIN_EMAIL = 'rashedrrr898@gmail.com';

export function getLicenseMultiplier(licenses: LicenseTier[], licenseType: LicenseType): number {
  const found = licenses.find((l) => l.slug === licenseType);
  return found ? found.priceMultiplier : 1;
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [route, setRoute] = useState<string>(() => window.location.pathname || '/');
  const [searchQuery, setSearchQuery] = useState('');

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  const [categories, setCategories] = useState<MusicCategory[]>(SEED_CATEGORIES);
  const [products, setProducts] = useState<MusicProduct[]>(SEED_PRODUCTS);
  const [licenses, setLicenses] = useState<LicenseTier[]>(SEED_LICENSES);
  const [catalogLoadedFromDb, setCatalogLoadedFromDb] = useState(false);

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      if (!saved) return [];
      const parsed = JSON.parse(saved) as CartItem[];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [cartOpen, setCartOpen] = useState(false);
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const [appliedCoupon, setAppliedCoupon] = useState<CouponRecord | null>(null);
  const [wishlist, setWishlist] = useState<WishlistItemRecord[]>([]);

  const [activeTrack, setActiveTrack] = useState<MusicProduct | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [previewDuration, setPreviewDuration] = useState(30);
  const [volume, setVolume] = useState(0.72);
  const [videoModalOpen, setVideoModalOpen] = useState(false);
  const [gateways, setGateways] = useState<GatewayStatus | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = useCallback((text: string, kind: ToastMessage['kind'] = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, text, kind }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const navigate = useCallback((to: string) => {
    if (to !== window.location.pathname + window.location.search) {
      window.history.pushState({}, '', to);
    }
    const cleanPath = to.split('?')[0] || '/';
    setRoute(cleanPath);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const handlePop = () => setRoute(window.location.pathname || '/');
    window.addEventListener('popstate', handlePop);
    return () => window.removeEventListener('popstate', handlePop);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage errors
    }
  }, [cart]);

  // Subscribe to Web Audio engine
  useEffect(() => {
    previewEngine.subscribe((state) => {
      setIsPlaying(state.playing);
      setElapsed(state.elapsed);
      setPreviewDuration(state.duration);
    });
  }, []);

  // Load gateway configuration flags (no secrets)
  useEffect(() => {
    fetch('/api/payments/gateways')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) setGateways(data as GatewayStatus);
      })
      .catch(() => {
        // ignore network hiccup
      });
  }, []);

  // Load public catalog from Firestore if populated, else display initial catalog
  const refreshCatalog = useCallback(async () => {
    try {
      const [catSnap, prodSnap, licSnap] = await Promise.all([
        getDocs(query(collection(db, 'categories'), limit(30))),
        getDocs(query(collection(db, 'products'), where('active', '==', true), limit(100))),
        getDocs(query(collection(db, 'licenses'), limit(10))),
      ]);
      if (!catSnap.empty) {
        const list = catSnap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<MusicCategory, 'id'>) }))
          .sort((a, b) => a.sortOrder - b.sortOrder);
        setCategories(list);
      }
      if (!prodSnap.empty) {
        const list = prodSnap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<MusicProduct, 'id'>),
        }));
        setProducts(list);
        setCatalogLoadedFromDb(true);
      }
      if (!licSnap.empty) {
        const list = licSnap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<LicenseTier, 'id'>) }))
          .sort((a, b) => a.sortOrder - b.sortOrder);
        setLicenses(list);
      }
    } catch (error) {
      console.warn('Using bundled catalog until database is initialized:', error);
    }
  }, []);

  useEffect(() => {
    void refreshCatalog();
  }, [refreshCatalog]);

  // Auth listener & profile/admin sync
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      setIsAdmin(false);
      if (currentUser && currentUser.emailVerified) {
        try {
          const userRef = doc(db, 'users', currentUser.uid);
          const snap = await getDoc(userRef);
          if (!snap.exists()) {
            await setDoc(userRef, {
              uid: currentUser.uid,
              email: currentUser.email || '',
              displayName: (currentUser.displayName || currentUser.email?.split('@')[0] || 'Listener').slice(0, 100),
              photoURL: (currentUser.photoURL || '').slice(0, 500),
              bio: '',
              country: '',
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        } catch (error) {
          console.warn('Profile sync deferred:', error);
        }

        // Check admin privilege
        if (currentUser.email === BOOTSTRAP_ADMIN_EMAIL) {
          setIsAdmin(true);
        } else {
          try {
            const adminDoc = await getDoc(doc(db, 'admins', currentUser.uid));
            setIsAdmin(adminDoc.exists());
          } catch {
            setIsAdmin(false);
          }
        }

        // Load wishlist
        try {
          const wSnap = await getDocs(
            query(collection(db, 'wishlists'), where('userId', '==', currentUser.uid), limit(50))
          );
          setWishlist(
            wSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<WishlistItemRecord, 'id'>) }))
          );
        } catch {
          setWishlist([]);
        }
      } else {
        setWishlist([]);
      }
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const signInWithGoogle = useCallback(async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
      pushToast('Signed in to Music World.', 'success');
    } catch (error) {
      console.error('Sign-in failed:', error);
      pushToast('Sign-in was cancelled or failed. Please try again.', 'error');
    }
  }, [pushToast]);

  const logout = useCallback(async () => {
    await signOut(auth);
    setWishlist([]);
    setIsAdmin(false);
    pushToast('Signed out successfully.', 'info');
    navigate('/');
  }, [navigate, pushToast]);

  // Explicit admin action to initialize catalog in Firestore (never auto-runs on mount)
  const seedDatabaseCatalog = useCallback(async () => {
    if (!user || !isAdmin) {
      pushToast('Admin access required to initialize catalog.', 'error');
      return;
    }
    try {
      for (const cat of SEED_CATEGORIES) {
        await setDoc(doc(db, 'categories', cat.id), {
          name: cat.name,
          slug: cat.slug,
          color: cat.color,
          icon: cat.icon,
          description: cat.description || '',
          sortOrder: cat.sortOrder,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      for (const lic of SEED_LICENSES) {
        await setDoc(doc(db, 'licenses', lic.id), {
          name: lic.name,
          slug: lic.slug,
          priceMultiplier: lic.priceMultiplier,
          summary: lic.summary,
          commercialUse: lic.commercialUse,
          streamingLimit: lic.streamingLimit,
          broadcastAllowed: lic.broadcastAllowed,
          sortOrder: lic.sortOrder,
        });
      }
      for (const prod of SEED_PRODUCTS) {
        await setDoc(doc(db, 'products', prod.id), {
          title: prod.title,
          slug: prod.slug,
          artistName: prod.artistName,
          artistSlug: prod.artistSlug,
          description: prod.description,
          categoryId: prod.categoryId,
          categoryName: prod.categoryName,
          coverUrl: prod.coverUrl || '',
          coverTheme: prod.coverTheme || 'violet-wave',
          durationSec: prod.durationSec,
          bpm: prod.bpm || 118,
          musicalKey: prod.musicalKey || 'C Minor',
          price: prod.price,
          compareAtPrice: prod.compareAtPrice || 0,
          rating: prod.rating || 4.8,
          reviewCount: prod.reviewCount || 0,
          licenseType: prod.licenseType,
          licenseSummary: prod.licenseSummary || 'Includes WAV + MP3 master files.',
          previewSeed: prod.previewSeed,
          isFeatured: Boolean(prod.isFeatured),
          isTrending: Boolean(prod.isTrending),
          isNewRelease: Boolean(prod.isNewRelease),
          isBestSeller: Boolean(prod.isBestSeller),
          onSale: Boolean(prod.onSale),
          active: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      for (const coupon of SEED_COUPONS) {
        await setDoc(doc(db, 'coupons', coupon.code), {
          code: coupon.code,
          discountPercent: coupon.discountPercent,
          minOrderAmount: coupon.minOrderAmount,
          maxUses: coupon.maxUses,
          usedCount: coupon.usedCount,
          active: coupon.active,
          description: coupon.description || '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await refreshCatalog();
      pushToast('Catalog, categories, licenses, and coupons published to database!', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'products');
    }
  }, [isAdmin, pushToast, refreshCatalog, user]);

  const addToCart = useCallback(
    (product: MusicProduct, licenseType: LicenseType = product.licenseType || 'personal') => {
      const multiplier = getLicenseMultiplier(licenses, licenseType);
      const calculatedPrice = Number((product.price * multiplier).toFixed(2));
      setCart((prev) => {
        const exists = prev.find((i) => i.product.id === product.id);
        if (exists) {
          return prev.map((i) =>
            i.product.id === product.id ? { product, licenseType, price: calculatedPrice } : i
          );
        }
        return [...prev, { product, licenseType, price: calculatedPrice }];
      });
      pushToast(`Added "${product.title}" (${licenseType}) to cart.`, 'success');
    },
    [licenses, pushToast]
  );

  const removeFromCart = useCallback((productId: string) => {
    setCart((prev) => prev.filter((i) => i.product.id !== productId));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
    setAppliedCoupon(null);
  }, []);

  const applyCouponCode = useCallback(
    async (rawCode: string): Promise<{ ok: boolean; message: string }> => {
      const code = rawCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
      if (!code) return { ok: false, message: 'Enter a promo code.' };
      const subtotal = cart.reduce((sum, i) => sum + i.price, 0);

      // Try Firestore first
      try {
        const snap = await getDoc(doc(db, 'coupons', code));
        if (snap.exists()) {
          const data = snap.data() as Omit<CouponRecord, 'id'>;
          if (!data.active) return { ok: false, message: 'This coupon is no longer active.' };
          if (subtotal < data.minOrderAmount) {
            return {
              ok: false,
              message: `Minimum order of $${data.minOrderAmount.toFixed(2)} required for ${code}.`,
            };
          }
          setAppliedCoupon({ id: snap.id, ...data });
          return { ok: true, message: `${code} applied — ${data.discountPercent}% off!` };
        }
      } catch {
        // fallback check for seeded promo before DB init
      }

      const fallback = SEED_COUPONS.find((c) => c.code === code && c.active);
      if (fallback) {
        if (subtotal < fallback.minOrderAmount) {
          return {
            ok: false,
            message: `Minimum order of $${fallback.minOrderAmount.toFixed(2)} required for ${code}.`,
          };
        }
        setAppliedCoupon(fallback);
        return { ok: true, message: `${code} applied — ${fallback.discountPercent}% off!` };
      }

      return { ok: false, message: 'Promo code not found or expired.' };
    },
    [cart]
  );

  const removeCoupon = useCallback(() => {
    setAppliedCoupon(null);
  }, []);

  const isWishlisted = useCallback(
    (productId: string) => wishlist.some((w) => w.productId === productId),
    [wishlist]
  );

  const toggleWishlist = useCallback(
    async (product: MusicProduct) => {
      if (!user) {
        pushToast('Sign in to save tracks to your wishlist.', 'info');
        navigate('/login');
        return;
      }
      const wishId = `${user.uid}_${product.id}`.slice(0, 128);
      const exists = wishlist.find((w) => w.productId === product.id);
      if (exists) {
        setWishlist((prev) => prev.filter((w) => w.productId !== product.id));
        try {
          await deleteDoc(doc(db, 'wishlists', exists.id));
          pushToast(`Removed "${product.title}" from wishlist.`, 'info');
        } catch (error) {
          console.warn('Wishlist remove error:', error);
        }
        return;
      }
      const optimistic: WishlistItemRecord = {
        id: wishId,
        userId: user.uid,
        productId: product.id,
        title: product.title,
        artistName: product.artistName,
        coverUrl: product.coverUrl || '',
        price: product.price,
      };
      setWishlist((prev) => [...prev, optimistic]);
      try {
        await setDoc(doc(db, 'wishlists', wishId), {
          userId: user.uid,
          productId: product.id,
          title: product.title.slice(0, 120),
          artistName: product.artistName.slice(0, 100),
          coverUrl: (product.coverUrl || '').slice(0, 500),
          price: product.price,
          createdAt: serverTimestamp(),
        });
        pushToast(`Saved "${product.title}" to wishlist.`, 'success');
      } catch (error) {
        setWishlist((prev) => prev.filter((w) => w.productId !== product.id));
        pushToast('Unable to update wishlist right now. Try initializing catalog in Admin.', 'error');
        console.warn('Wishlist write error:', error);
      }
    },
    [navigate, pushToast, user, wishlist]
  );

  // Audio player handlers
  const playTrack = useCallback(
    (product: MusicProduct) => {
      if (activeTrack?.id === product.id && isPlaying) {
        previewEngine.pause();
        return;
      }
      setActiveTrack(product);
      previewEngine.play(
        {
          id: product.id,
          title: product.title,
          artistName: product.artistName,
          bpm: product.bpm || 118,
          seed: product.previewSeed || 101,
          durationSec: product.durationSec || 210,
        },
        activeTrack?.id === product.id ? elapsed : 0
      );
    },
    [activeTrack?.id, elapsed, isPlaying]
  );

  const togglePlayPause = useCallback(() => {
    if (!activeTrack) return;
    if (isPlaying) {
      previewEngine.pause();
    } else {
      previewEngine.play(
        {
          id: activeTrack.id,
          title: activeTrack.title,
          artistName: activeTrack.artistName,
          bpm: activeTrack.bpm || 118,
          seed: activeTrack.previewSeed || 101,
          durationSec: activeTrack.durationSec || 210,
        },
        elapsed >= previewDuration ? 0 : elapsed
      );
    }
  }, [activeTrack, elapsed, isPlaying, previewDuration]);

  const seekTrack = useCallback((sec: number) => {
    previewEngine.seek(sec);
    setElapsed(sec);
  }, []);

  const setPlayerVolume = useCallback((vol: number) => {
    setVolume(vol);
    previewEngine.setVolume(vol);
  }, []);

  const closePlayer = useCallback(() => {
    previewEngine.stop();
    setActiveTrack(null);
  }, []);

  const value = useMemo<StoreContextValue>(
    () => ({
      route,
      navigate,
      searchQuery,
      setSearchQuery,
      user,
      authReady,
      isAdmin,
      signInWithGoogle,
      logout,
      categories,
      products,
      licenses,
      catalogLoadedFromDb,
      refreshCatalog,
      seedDatabaseCatalog,
      cart,
      cartOpen,
      setCartOpen,
      addToCart,
      removeFromCart,
      clearCart,
      appliedCoupon,
      applyCouponCode,
      removeCoupon,
      wishlist,
      wishlistOpen,
      setWishlistOpen,
      isWishlisted,
      toggleWishlist,
      activeTrack,
      isPlaying,
      elapsed,
      previewDuration,
      volume,
      playTrack,
      togglePlayPause,
      seekTrack,
      setPlayerVolume,
      closePlayer,
      videoModalOpen,
      setVideoModalOpen,
      gateways,
      toasts,
      pushToast,
      dismissToast,
    }),
    [
      activeTrack,
      addToCart,
      appliedCoupon,
      applyCouponCode,
      authReady,
      cart,
      cartOpen,
      catalogLoadedFromDb,
      categories,
      clearCart,
      closePlayer,
      dismissToast,
      elapsed,
      gateways,
      isAdmin,
      isPlaying,
      isWishlisted,
      licenses,
      logout,
      navigate,
      playTrack,
      previewDuration,
      products,
      pushToast,
      refreshCatalog,
      removeCoupon,
      removeFromCart,
      route,
      searchQuery,
      seedDatabaseCatalog,
      seekTrack,
      setPlayerVolume,
      signInWithGoogle,
      toasts,
      togglePlayPause,
      toggleWishlist,
      user,
      videoModalOpen,
      volume,
      wishlist,
      wishlistOpen,
    ]
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
