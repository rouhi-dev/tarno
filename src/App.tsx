import { Route, Routes, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { TopNav } from './components/layout/TopNav';
import { Footer } from './components/layout/Footer';
import { Toasts } from './components/ui/Toasts';
import { Landing } from './pages/Landing';
import { Dossier } from './pages/Dossier';
import { Report } from './pages/Report';
import { MvpLayout } from './pages/mvp/MvpLayout';
import { Marketplace } from './pages/mvp/Marketplace';
import { ListingDetail } from './pages/mvp/ListingDetail';
import { Login } from './pages/mvp/Login';
import { Signup } from './pages/mvp/Signup';
import { SellerDashboard } from './pages/mvp/SellerDashboard';
import { NewListing } from './pages/mvp/NewListing';
import { SellerRequests } from './pages/mvp/SellerRequests';
import { BuyerRequests } from './pages/mvp/BuyerRequests';
import { BuyerOrders } from './pages/mvp/BuyerOrders';
import { AdminPanel } from './pages/mvp/AdminPanel';
import { AdminListingDetail } from './pages/mvp/AdminListingDetail';
import { AdminData } from './pages/mvp/AdminData';
import { SourcingBoard } from './pages/mvp/SourcingBoard';
import { SellerOrders } from './pages/mvp/SellerOrders';
import { ProformaPage } from './pages/mvp/ProformaPage';
import { Profile } from './pages/mvp/Profile';
import { Notifications } from './pages/mvp/Notifications';
import { NotFound } from './pages/NotFound';

/** بازگشت به بالای صفحه در تغییر مسیر، با احترام به لنگر (#id) بخش‌های پرونده. */
const ScrollManager = () => {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      const el = document.getElementById(hash.slice(1));
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname, hash]);
  return null;
};

/**
 * قالب صفحه‌های معرفی (صفحه فرود و پرونده کسب‌وکار).
 *
 * محیط کاری بازارگاه قالب خودش را دارد: نوار کناری به جای نوار بالایی. این
 * تفکیک عمدی است تا کاربری که وارد سامانه شده، ابزار کار ببیند و نه صفحه
 * معرفی محصول.
 */
const PublicLayout = ({ children }: { children: React.ReactNode }) => (
  <div className="flex min-h-full flex-col">
    <TopNav />
    <div className="flex-1">{children}</div>
    <Footer />
  </div>
);

export const App = () => (
  <>
    <ScrollManager />
    <Routes>
      {/* صفحه‌های معرفی */}
      <Route
        path="/"
        element={
          <PublicLayout>
            <Landing />
          </PublicLayout>
        }
      />
      <Route
        path="/dossier"
        element={
          <PublicLayout>
            <Dossier />
          </PublicLayout>
        }
      />
      <Route
        path="/report"
        element={
          <PublicLayout>
            <Report />
          </PublicLayout>
        }
      />

      {/* احراز هویت — تمام‌صفحه و بیرون از پوسته محیط کاری */}
      <Route path="/mvp/login" element={<Login />} />
      <Route path="/mvp/signup" element={<Signup />} />

      {/* محیط کاری بازارگاه */}
      <Route path="/mvp" element={<MvpLayout />}>
        <Route index element={<Marketplace />} />
        <Route path="listing/:id" element={<ListingDetail />} />
        <Route path="seller" element={<SellerDashboard />} />
        <Route path="seller/new" element={<NewListing />} />
        <Route path="seller/requests" element={<SellerRequests />} />
        <Route path="seller/orders" element={<SellerOrders />} />
        <Route path="buyer/requests" element={<BuyerRequests />} />
        <Route path="buyer/orders" element={<BuyerOrders />} />
        <Route path="sourcing" element={<SourcingBoard />} />
        <Route path="order/:id/proforma" element={<ProformaPage />} />
        <Route path="profile" element={<Profile />} />
        <Route path="notifications" element={<Notifications />} />
        <Route path="report" element={<Report embedded />} />
        <Route path="admin" element={<AdminPanel />} />
        <Route path="admin/listing/:id" element={<AdminListingDetail />} />
        <Route path="admin/data" element={<AdminData />} />
        <Route path="*" element={<NotFound embedded />} />
      </Route>

      <Route
        path="*"
        element={
          <PublicLayout>
            <NotFound />
          </PublicLayout>
        }
      />
    </Routes>
    <Toasts />
  </>
);
