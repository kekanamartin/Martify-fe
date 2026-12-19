import PropTypes from 'prop-types';
import { ToastProvider } from './ToastContext';
import { AuthProvider } from './AuthContext';
import { CartProvider } from './CartContext';
import { SavedProvider } from './SavedContext';
import { QuickViewProvider } from './QuickViewContext';

/** All app-wide providers in one place. Order matters: later ones use earlier ones. */
export default function AppProviders({ children }) {
  return (
    <ToastProvider>
      <AuthProvider>
        <CartProvider>
          <SavedProvider>
            <QuickViewProvider>{children}</QuickViewProvider>
          </SavedProvider>
        </CartProvider>
      </AuthProvider>
    </ToastProvider>
  );
}

AppProviders.propTypes = { children: PropTypes.node };
