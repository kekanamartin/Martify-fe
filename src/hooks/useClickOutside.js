import { useEffect } from 'react';

/**
 * Calls `handler` when a pointer press lands outside `ref` (closes menus and popovers).
 * @param {React.RefObject<HTMLElement>} ref
 * @param {() => void} handler
 * @param {boolean} [active=true]
 */
export default function useClickOutside(ref, handler, active = true) {
  useEffect(() => {
    if (!active) return undefined;
    const onDown = (e) => {
      if (ref.current && !ref.current.contains(e.target)) handler();
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [ref, handler, active]);
}
