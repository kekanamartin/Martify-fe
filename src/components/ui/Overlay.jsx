import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import PropTypes from 'prop-types';
import useLockBodyScroll from '../../hooks/useLockBodyScroll';

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

/**
 * Shared behaviour for Modal and Drawer: portal, backdrop, Escape to close,
 * focus trap, scroll lock, and an exit animation before unmounting.
 */
export default function Overlay({ open, onClose, label, panelClassName, enterClass, exitClass, align, children }) {
  const [mounted, setMounted] = useState(open);
  const [closing, setClosing] = useState(false);
  const panelRef = useRef(null);
  const lastFocus = useRef(null);
  // Keep the latest onClose in a ref so a parent that re-renders (an inline arrow) does not re-run the focus effect and steal focus while typing.
  const closeRef = useRef(onClose);
  useEffect(() => { closeRef.current = onClose; });

  useEffect(() => {
    if (open) {
      setMounted(true);
      setClosing(false);
    } else if (mounted) {
      setClosing(true);
      const id = setTimeout(() => setMounted(false), 150);
      return () => clearTimeout(id);
    }
    return undefined;
  }, [open, mounted]);

  useLockBodyScroll(mounted);

  useEffect(() => {
    if (!mounted || closing) return undefined;
    lastFocus.current = document.activeElement;
    const panel = panelRef.current;
    const first = panel?.querySelector('[data-autofocus]') || panel?.querySelector(FOCUSABLE);
    (first || panel)?.focus({ preventScroll: true });

    const onKey = (e) => {
      if (e.key === 'Escape') closeRef.current();
      if (e.key !== 'Tab' || !panel) return;
      const items = [...panel.querySelectorAll(FOCUSABLE)];
      if (!items.length) return;
      const [firstEl, lastEl] = [items[0], items[items.length - 1]];
      if (e.shiftKey && document.activeElement === firstEl) {
        e.preventDefault();
        lastEl.focus();
      } else if (!e.shiftKey && document.activeElement === lastEl) {
        e.preventDefault();
        firstEl.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      lastFocus.current?.focus?.({ preventScroll: true });
    };
  }, [mounted, closing]);

  if (!mounted) return null;

  return createPortal(
    <div className={`fixed inset-0 z-[60] flex ${align}`}>
      <div className={`absolute inset-0 bg-secondary/50 ${closing ? 'animate-fade-out' : 'animate-fade-in'}`} onClick={onClose} aria-hidden="true" />
      <div ref={panelRef} role="dialog" aria-modal="true" aria-label={label} tabIndex={-1} className={`relative bg-surface outline-none ${panelClassName} ${closing ? exitClass : enterClass}`}>
        {children}
      </div>
    </div>,
    document.body,
  );
}

Overlay.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  label: PropTypes.string.isRequired,
  panelClassName: PropTypes.string,
  enterClass: PropTypes.string,
  exitClass: PropTypes.string,
  align: PropTypes.string,
  children: PropTypes.node,
};
