import React, { useState, useRef, useEffect } from 'react';
import {
  ChevronDown,
  Headphones,
  Heart,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  ShieldCheck,
  ShoppingCart,
  User,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';

export function Navbar() {
  const {
    route,
    navigate,
    searchQuery,
    setSearchQuery,
    cart,
    setCartOpen,
    wishlist,
    setWishlistOpen,
    user,
    isAdmin,
    logout,
  } = useStore();
  const [shopOpen, setShopOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const shopRef = useRef<HTMLDivElement>(null);
  const accountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (shopRef.current && !shopRef.current.contains(e.target as Node)) setShopOpen(false);
      if (accountRef.current && !accountRef.current.contains(e.target as Node)) setAccountOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    navigate('/store');
  };

  const navItems = [
    { label: 'Home', path: '/', icon: Home },
    { label: 'About', path: '/about' },
    { label: 'Artists', path: '/artists' },
    { label: 'Contact', path: '/contact' },
  ];

  return (
    <header className="sticky top-0 z-40 bg-[#0A0A14]/92 backdrop-blur-xl border-b border-white/[0.06]">
      <div className="max-w-[1380px] mx-auto px-4 lg:px-6 h-[72px] flex items-center justify-between gap-4">
        {/* Brand logo */}
        <button
          type="button"
          onClick={() => navigate('/')}
          className="flex items-center gap-2.5 shrink-0 text-left focus:outline-none cursor-pointer"
        >
          <span className="w-10 h-10 rounded-full bg-gradient-to-br from-[#7C3AED] to-[#A855F7] flex items-center justify-center shadow-[0_0_20px_rgba(139,61,255,0.5)]">
            <Headphones className="w-5 h-5 text-white" />
          </span>
          <span className="leading-tight hidden sm:block">
            <span className="block font-display font-bold text-[19px] tracking-tight text-white whitespace-nowrap">
              Music <span className="text-[#A855F7]">World</span>
            </span>
            <span className="block text-[10px] text-slate-300 tracking-wide whitespace-nowrap">
              Play More. Feel More.
            </span>
          </span>
        </button>

        {/* Desktop Nav */}
        <nav className="hidden lg:flex items-center gap-1.5 text-sm font-medium shrink-0">
          {navItems.slice(0, 1).map((item) => {
            const active = route === item.path;
            return (
              <button
                key={item.path}
                type="button"
                onClick={() => navigate(item.path)}
                className={`px-4 py-2 rounded-full flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-[#7C3AED] to-[#9333EA] text-white shadow-[0_4px_18px_rgba(124,58,237,0.5)]'
                    : 'text-slate-200 hover:text-white hover:bg-white/5'
                }`}
              >
                <Home className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}

          {/* Shop Dropdown */}
          <div className="relative" ref={shopRef}>
            <button
              type="button"
              onClick={() => setShopOpen((prev) => !prev)}
              className={`px-3.5 py-2 rounded-full flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                route.startsWith('/store') || route.startsWith('/categories') || route.startsWith('/music')
                  ? 'bg-white/10 text-white'
                  : 'text-slate-200 hover:text-white hover:bg-white/5'
              }`}
            >
              <span>Shop</span>
              <ChevronDown className={`w-3.5 h-3.5 transition-transform ${shopOpen ? 'rotate-180' : ''}`} />
            </button>
            {shopOpen && (
              <div className="absolute top-full left-0 mt-2 w-48 rounded-xl bg-[#141424] border border-white/10 shadow-2xl py-1.5 z-50">
                <button
                  type="button"
                  onClick={() => {
                    setShopOpen(false);
                    navigate('/store');
                  }}
                  className="w-full px-4 py-2 text-left text-sm text-slate-200 hover:bg-[#7C3AED]/20 hover:text-white transition-colors"
                >
                  All Music Tracks
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShopOpen(false);
                    navigate('/categories');
                  }}
                  className="w-full px-4 py-2 text-left text-sm text-slate-200 hover:bg-[#7C3AED]/20 hover:text-white transition-colors"
                >
                  Browse Categories
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShopOpen(false);
                    navigate('/artists');
                  }}
                  className="w-full px-4 py-2 text-left text-sm text-slate-200 hover:bg-[#7C3AED]/20 hover:text-white transition-colors"
                >
                  Featured Artists
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShopOpen(false);
                    navigate('/license-policy');
                  }}
                  className="w-full px-4 py-2 text-left text-sm text-slate-200 hover:bg-[#7C3AED]/20 hover:text-white transition-colors"
                >
                  License Tiers
                </button>
              </div>
            )}
          </div>

          {navItems.slice(1).map((item) => {
            const active = route === item.path;
            return (
              <button
                key={item.path}
                type="button"
                onClick={() => navigate(item.path)}
                className={`px-3.5 py-2 rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-[#7C3AED] to-[#9333EA] text-white'
                    : 'text-slate-200 hover:text-white hover:bg-white/5'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Search bar */}
        <form
          onSubmit={handleSearchSubmit}
          className="hidden md:flex items-center flex-1 max-w-[320px] relative"
        >
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search for music..."
            aria-label="Search for music"
            className="w-full pl-10 pr-4 py-2 rounded-full bg-[#171726] border border-white/10 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-[#8B3DFF] focus:ring-2 focus:ring-[#8B3DFF]/25 transition-all"
          />
        </form>

        {/* Right icon actions */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Admin Panel button placed directly before Account icon */}
          <button
            type="button"
            onClick={() => navigate('/admin')}
            aria-label="Admin Panel"
            title="Admin Panel"
            className={`h-10 px-2.5 sm:px-3 rounded-full flex items-center gap-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
              route.startsWith('/admin')
                ? 'bg-gradient-to-r from-[#7C3AED] to-[#9333EA] border-[#8B3DFF] text-white'
                : 'bg-amber-500/10 border-amber-400/30 text-amber-300 hover:bg-amber-500/20 hover:text-amber-200'
            }`}
          >
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span className="hidden sm:inline">Admin</span>
          </button>

          {/* Account menu */}
          <div className="relative" ref={accountRef}>
            <button
              type="button"
              onClick={() => (user ? setAccountOpen((p) => !p) : navigate('/login'))}
              aria-label="Account"
              className="w-10 h-10 rounded-full hover:bg-white/10 flex items-center justify-center text-white transition-colors cursor-pointer"
            >
              {user?.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || 'Account'}
                  referrerPolicy="no-referrer"
                  className="w-7 h-7 rounded-full object-cover border border-white/25"
                />
              ) : (
                <User className="w-5 h-5" />
              )}
            </button>
            {user && accountOpen && (
              <div className="absolute right-0 top-full mt-2 w-56 rounded-xl bg-[#141424] border border-white/10 shadow-2xl py-2 z-50">
                <div className="px-4 py-2 border-b border-white/10">
                  <p className="text-sm font-semibold text-white truncate">
                    {user.displayName || 'Listener'}
                  </p>
                  <p className="text-xs text-slate-400 truncate">{user.email}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setAccountOpen(false);
                    navigate('/dashboard');
                  }}
                  className="w-full px-4 py-2 text-left text-sm text-slate-200 hover:bg-[#7C3AED]/20 hover:text-white flex items-center gap-2"
                >
                  <LayoutDashboard className="w-4 h-4" />
                  <span>My Dashboard</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAccountOpen(false);
                    navigate('/dashboard/library');
                  }}
                  className="w-full px-4 py-2 text-left text-sm text-slate-200 hover:bg-[#7C3AED]/20 hover:text-white flex items-center gap-2"
                >
                  <Headphones className="w-4 h-4" />
                  <span>My Music Library</span>
                </button>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      setAccountOpen(false);
                      navigate('/admin');
                    }}
                    className="w-full px-4 py-2 text-left text-sm text-amber-300 hover:bg-amber-500/15 flex items-center gap-2"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>Admin Panel</span>
                  </button>
                )}
                <div className="border-t border-white/10 mt-1 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setAccountOpen(false);
                      void logout();
                    }}
                    className="w-full px-4 py-2 text-left text-sm text-rose-300 hover:bg-rose-500/15 flex items-center gap-2"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Wishlist button */}
          <button
            type="button"
            onClick={() => setWishlistOpen(true)}
            aria-label="Wishlist"
            className="relative w-10 h-10 rounded-full hover:bg-white/10 flex items-center justify-center text-white transition-colors cursor-pointer"
          >
            <Heart className="w-5 h-5" />
            <span className="absolute top-1 right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
              {wishlist.length}
            </span>
          </button>

          {/* Cart button */}
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            aria-label="Shopping cart"
            className="relative w-10 h-10 rounded-full hover:bg-white/10 flex items-center justify-center text-white transition-colors cursor-pointer"
          >
            <ShoppingCart className="w-5 h-5" />
            <span className="absolute top-1 right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
              {cart.length}
            </span>
          </button>

          {/* Mobile menu toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((p) => !p)}
            aria-label="Menu"
            className="lg:hidden w-10 h-10 rounded-full hover:bg-white/10 flex items-center justify-center text-white"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden bg-[#0E0E1A] border-t border-white/10 px-4 py-4 space-y-3">
          <form onSubmit={handleSearchSubmit} className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search for music..."
              className="w-full pl-10 pr-4 py-2.5 rounded-full bg-[#171726] border border-white/10 text-sm text-white"
            />
          </form>
          <div className="grid grid-cols-2 gap-2">
            {[
              { label: 'Home', path: '/' },
              { label: 'Store', path: '/store' },
              { label: 'Categories', path: '/categories' },
              { label: 'Artists', path: '/artists' },
              { label: 'About', path: '/about' },
              { label: 'Contact', path: '/contact' },
              { label: 'Dashboard', path: '/dashboard' },
              { label: 'Admin Panel', path: '/admin' },
            ].map((item) => (
              <button
                key={item.path}
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  navigate(item.path);
                }}
                className={`px-3 py-2.5 rounded-lg text-sm font-medium text-left ${
                  route === item.path
                    ? 'bg-[#7C3AED] text-white'
                    : 'bg-[#171726] text-slate-200 hover:bg-white/10'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}
