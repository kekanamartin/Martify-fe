import { Link } from 'react-router-dom';
import Button from '../ui/Button';
import useLocalStorage from '../../hooks/useLocalStorage';

/**
 * POPIA cookie notice. Defaults to essential-only cookies; marketing cookies need opt-in.
 * TODO: Wire the choice to the analytics loader once analytics is chosen.
 */
export default function CookieBanner() {
  const [choice, setChoice] = useLocalStorage('mf.cookies', null);
  if (choice) return null;
  return (
    <div role="region" aria-label="Cookie notice" className="fixed z-50 inset-x-lg bottom-[calc(var(--mf-bottom-nav)+12px)] lg:bottom-xl lg:left-auto lg:right-xl lg:max-w-md bg-surface border border-border rounded-lg p-lg shadow-[0_12px_32px_rgba(11,19,43,0.16)] animate-rise-in">
      <p className="font-body text-body-sm text-on-surface mb-md">
        We use essential cookies to run Martify (your cart and sign-in). With your permission we also use optional cookies to improve the store.{' '}
        <Link to="/privacy" className="text-primary underline decoration-dotted underline-offset-4">Privacy Policy</Link>
      </p>
      <div className="flex flex-wrap gap-sm">
        <Button size="sm" onClick={() => setChoice('all')}>Accept all</Button>
        <Button size="sm" variant="secondary" onClick={() => setChoice('essential')}>Essential only</Button>
      </div>
    </div>
  );
}
