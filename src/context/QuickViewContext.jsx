import { createContext, lazy, Suspense, useContext, useMemo, useState } from 'react';
import PropTypes from 'prop-types';

// The quick-view modal is only downloaded the first time someone opens it.
const QuickViewModal = lazy(() => import('../components/ecommerce/QuickViewModal'));

const QuickViewContext = createContext(null);

export function QuickViewProvider({ children }) {
  const [productId, setProductId] = useState(null);
  const value = useMemo(() => ({ openQuickView: setProductId, closeQuickView: () => setProductId(null) }), []);
  return (
    <QuickViewContext.Provider value={value}>
      {children}
      {productId && (
        <Suspense fallback={null}>
          <QuickViewModal productId={productId} onClose={() => setProductId(null)} />
        </Suspense>
      )}
    </QuickViewContext.Provider>
  );
}

QuickViewProvider.propTypes = { children: PropTypes.node };

export function useQuickView() {
  const ctx = useContext(QuickViewContext);
  if (!ctx) throw new Error('useQuickView must be used inside <QuickViewProvider>');
  return ctx;
}
