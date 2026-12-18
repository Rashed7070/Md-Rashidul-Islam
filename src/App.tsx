import { ErrorBoundary } from './components/ErrorBoundary';
import { StoreProvider, useStore } from './context/StoreContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { CartDrawer } from './components/CartDrawer';
import { AudioPlayerBar } from './components/AudioPlayerBar';
import { VideoModal } from './components/VideoModal';
import { ToastContainer } from './components/ToastContainer';

import { HomePage } from './pages/HomePage';
import { StorePage } from './pages/StorePage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { ArtistsPage, CategoriesPage } from './pages/CategoriesAndArtistsPage';
import { CancelPage, CheckoutPage, SuccessPage } from './pages/CheckoutPages';
import { AuthPage } from './pages/AuthPages';
import { DashboardPage } from './pages/DashboardPage';
import { AdminPage } from './pages/AdminPage';
import { AboutPage, ContactPage, PolicyPage } from './pages/InfoPages';

function RouterView() {
  const { route, activeTrack } = useStore();

  const renderPage = () => {
    if (route === '/' || route === '') return <HomePage />;
    if (route === '/store') return <StorePage />;
    if (route.startsWith('/music/')) {
      const slug = decodeURIComponent(route.slice('/music/'.length).replace(/\/+$/, ''));
      return <ProductDetailPage slug={slug} />;
    }
    if (route === '/categories') return <CategoriesPage />;
    if (route === '/artists') return <ArtistsPage />;
    if (route === '/checkout') return <CheckoutPage />;
    if (route === '/success') return <SuccessPage />;
    if (route === '/cancel') return <CancelPage />;
    if (route === '/login') return <AuthPage mode="login" />;
    if (route === '/register') return <AuthPage mode="register" />;
    if (route === '/dashboard') return <DashboardPage section="overview" />;
    if (route === '/dashboard/library') return <DashboardPage section="library" />;
    if (route === '/dashboard/orders') return <DashboardPage section="orders" />;
    if (route === '/dashboard/downloads') return <DashboardPage section="downloads" />;
    if (route === '/admin') return <AdminPage section="overview" />;
    if (route === '/admin/products') return <AdminPage section="products" />;
    if (route === '/admin/orders') return <AdminPage section="orders" />;
    if (route === '/admin/customers') return <AdminPage section="customers" />;
    if (route === '/admin/categories') return <AdminPage section="categories" />;
    if (route === '/about') return <AboutPage />;
    if (route === '/contact') return <ContactPage />;
    if (route === '/privacy-policy') return <PolicyPage type="privacy" />;
    if (route === '/terms') return <PolicyPage type="terms" />;
    if (route === '/refund-policy') return <PolicyPage type="refund" />;
    if (route === '/license-policy') return <PolicyPage type="license" />;
    return <HomePage />;
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#09090F] text-white">
      <Navbar />
      <main className={`flex-1 ${activeTrack ? 'pb-24' : ''}`}>{renderPage()}</main>
      <Footer />
      <CartDrawer />
      <VideoModal />
      <AudioPlayerBar />
      <ToastContainer />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <StoreProvider>
        <RouterView />
      </StoreProvider>
    </ErrorBoundary>
  );
}
