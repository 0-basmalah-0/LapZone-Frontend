import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { AdminLayout } from '@/layouts/AdminLayout';
import { CheckoutLayout, StoreLayout } from '@/layouts/StoreLayout';
import { AboutPage } from '@/pages/AboutPage';
import { AccountPage } from '@/pages/AccountPage';
import { AddressesPage } from '@/pages/AddressesPage';
import { AdminBrandsPage } from '@/pages/admin/AdminBrandsPage';
import { AdminCategoriesPage } from '@/pages/admin/AdminCategoriesPage';
import { AdminCouponsPage } from '@/pages/admin/AdminCouponsPage';
import { AdminDashboardPage } from '@/pages/admin/AdminDashboardPage';
import { AdminOrderPage } from '@/pages/admin/AdminOrderPage';
import { AdminOrdersPage } from '@/pages/admin/AdminOrdersPage';
import { AdminProductFormPage } from '@/pages/admin/AdminProductFormPage';
import { AdminProductsPage } from '@/pages/admin/AdminProductsPage';
import { AdminStockPage } from '@/pages/admin/AdminStockPage';
import { AuthPage } from '@/pages/AuthPage';
import { BrandsPage } from '@/pages/BrandsPage';
import { CartPage } from '@/pages/CartPage';
import { CheckoutPage } from '@/pages/CheckoutPage';
import { ComparePage } from '@/pages/ComparePage';
import { ContactPage } from '@/pages/ContactPage';
import { FaqPage } from '@/pages/FaqPage';
import { ForgotPasswordPage } from '@/pages/ForgotPasswordPage';
import { HomePage } from '@/pages/HomePage';
import { LegalPage } from '@/pages/LegalPage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { OrderDetailsPage } from '@/pages/OrderDetailsPage';
import { OrdersPage } from '@/pages/OrdersPage';
import { PasswordPage } from '@/pages/PasswordPage';
import { PaymentPage } from '@/pages/PaymentPage';
import { ProductDetailsPage } from '@/pages/ProductDetailsPage';
import { ProductsPage } from '@/pages/ProductsPage';
import { ResetPasswordPage } from '@/pages/ResetPasswordPage';
import { WishlistPage } from '@/pages/WishlistPage';
import { useAuth } from '@/context/AuthContext';
import { EmptyState } from '@/components/ui';
import { isAdminRole } from '@/utils/parse';
import { safeNext } from '@/utils/errors';
import { Link } from 'react-router-dom';

function StoreShell() {
  const { pathname } = useLocation();
  const Layout = pathname.startsWith('/checkout') ? CheckoutLayout : StoreLayout;
  return (
    <Layout>
      <Outlet />
    </Layout>
  );
}

function RequireAuth() {
  const { user, ready } = useAuth();
  const location = useLocation();
  if (!ready) return <p className="page-wrap py-16 text-sm text-secondary">Loading your account…</p>;
  if (!user) {
    const next = safeNext(`${location.pathname}${location.search}`, '/account');
    return <Navigate to={`/login?next=${encodeURIComponent(next)}`} replace />;
  }
  return <Outlet />;
}

function RequireAdmin() {
  const { user, ready } = useAuth();
  const location = useLocation();
  if (!ready) return <p className="grid min-h-screen place-items-center text-sm text-secondary">Loading…</p>;
  if (!user) {
    const next = safeNext(location.pathname, '/admin');
    return <Navigate to={`/login?next=${encodeURIComponent(next)}`} replace />;
  }
  if (!isAdminRole(user.role)) {
    return (
      <StoreLayout>
        <div className="page-wrap py-16">
          <EmptyState
            title="Staff access only"
            message="This account is signed in, but the token role is not an admin role."
            action={<Link to="/" className="font-semibold text-primary">Back to the store</Link>}
          />
        </div>
      </StoreLayout>
    );
  }
  return (
    <AdminLayout>
      <Outlet />
    </AdminLayout>
  );
}

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<StoreShell />}>
        <Route index element={<HomePage />} />
        <Route path="products" element={<ProductsPage />} />
        <Route path="products/:id" element={<ProductDetailsPage />} />
        <Route path="deals" element={<ProductsPage />} />
        <Route path="brands" element={<BrandsPage />} />
        <Route path="compare" element={<ComparePage />} />
        <Route path="wishlist" element={<WishlistPage />} />
        <Route path="cart" element={<CartPage />} />
        <Route path="about" element={<AboutPage />} />
        <Route path="contact" element={<ContactPage />} />
        <Route path="faq" element={<FaqPage />} />
        <Route path="legal/:slug" element={<LegalPage />} />
        <Route path="login" element={<AuthPage mode="login" />} />
        <Route path="register" element={<AuthPage mode="register" />} />
        <Route path="forgot-password" element={<ForgotPasswordPage />} />
        <Route path="reset-password" element={<ResetPasswordPage />} />
        <Route element={<RequireAuth />}>
          <Route path="checkout" element={<CheckoutPage />} />
          <Route path="orders" element={<OrdersPage />} />
          <Route path="orders/:id" element={<OrderDetailsPage />} />
          <Route path="orders/:id/pay" element={<PaymentPage />} />
          <Route path="orders/:id/confirmation" element={<OrderDetailsPage confirmation />} />
          <Route path="account" element={<AccountPage />} />
          <Route path="account/addresses" element={<AddressesPage />} />
          <Route path="account/password" element={<PasswordPage />} />
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Route>
      <Route element={<RequireAdmin />}>
        <Route path="admin" element={<AdminDashboardPage />} />
        <Route path="admin/products" element={<AdminProductsPage />} />
        <Route path="admin/products/new" element={<AdminProductFormPage />} />
        <Route path="admin/products/:id" element={<AdminProductFormPage />} />
        <Route path="admin/orders" element={<AdminOrdersPage />} />
        <Route path="admin/orders/:id" element={<AdminOrderPage />} />
        <Route path="admin/brands" element={<AdminBrandsPage />} />
        <Route path="admin/categories" element={<AdminCategoriesPage />} />
        <Route path="admin/coupons" element={<AdminCouponsPage />} />
        <Route path="admin/stock" element={<AdminStockPage />} />
      </Route>
    </Routes>
  );
}
