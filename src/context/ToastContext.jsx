import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import Icon from '../components/ui/Icon';

const ToastContext = createContext(null);

const TONES = {
  info: { icon: 'info', cls: 'bg-secondary text-on-secondary' },
  success: { icon: 'check_circle', cls: 'bg-secondary text-on-secondary' },
  error: { icon: 'error', cls: 'bg-error text-on-error' },
};

/**
 * Small toast queue. Toasts announce through an aria-live region and leave after 3.5 s.
 */
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const idRef = useRef(0);

  const dismiss = useCallback((id) => setToasts((list) => list.filter((t) => t.id !== id)), []);

  const toast = useCallback(
    (message, { tone = 'success', action } = {}) => {
      const id = ++idRef.current;
      setToasts((list) => [...list.slice(-2), { id, message, tone, action }]);
      setTimeout(() => dismiss(id), 3500);
    },
    [dismiss],
  );

  const value = useMemo(() => ({ toast, dismiss }), [toast, dismiss]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div aria-live="polite" className="fixed z-[70] inset-x-0 bottom-[calc(var(--mf-bottom-nav)+12px)] lg:bottom-xl flex flex-col items-center gap-sm px-lg pointer-events-none">
        {toasts.map((t) => (
          <div key={t.id} role="status" className={`animate-toast-in pointer-events-auto flex items-center gap-md rounded-xl px-lg py-md shadow-[0_8px_24px_rgba(11,19,43,0.18)] max-w-md w-full sm:w-auto ${TONES[t.tone].cls}`}>
            <Icon name={TONES[t.tone].icon} className="text-title-md shrink-0" />
            <p className="font-body text-body-sm flex-1">{t.message}</p>
            {t.action && (
              <button type="button" onClick={() => { t.action.onClick(); dismiss(t.id); }} className="font-navigation text-navigation underline decoration-dotted underline-offset-4 shrink-0">
                {t.action.label}
              </button>
            )}
            <button type="button" aria-label="Dismiss" onClick={() => dismiss(t.id)} className="opacity-70 hover:opacity-100 shrink-0">
              <Icon name="close" className="text-body" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

ToastProvider.propTypes = { children: PropTypes.node };

/** @returns {{ toast: (message: string, opts?: { tone?: 'info'|'success'|'error', action?: { label: string, onClick: () => void } }) => void }} */
export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside <ToastProvider>');
  return ctx;
}
