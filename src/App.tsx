import { HashRouter } from 'react-router-dom';
import { AuthProvider } from '@/context/AuthContext';
import { CartProvider } from '@/context/CartContext';
import { SavedProvider } from '@/context/SavedContext';
import { ToastProvider } from '@/context/ToastContext';
import { AppRoutes } from '@/routes/AppRoutes';

export function App() {
  return (
    <HashRouter>
      <ToastProvider>
        <AuthProvider>
          <SavedProvider>
            <CartProvider>
              <AppRoutes />
            </CartProvider>
          </SavedProvider>
        </AuthProvider>
      </ToastProvider>
    </HashRouter>
  );
}
