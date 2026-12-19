import { useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import useDebounce from '../../hooks/useDebounce';
import Button from '../../components/ui/Button';
import Icon from '../../components/ui/Icon';
import Skeleton from '../../components/ui/Skeleton';
import EmptyState from '../../components/ui/EmptyState';
import { getRetailPoints } from '../../services/apiStubs';
import { settings } from '../../data/mockSettings';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { cx } from '../../utils/format';

/** Retail Points locator (Stitch "Retail Points Locator"): searchable list + selected point detail. */
export default function RetailPointsLocatorPage() {
  usePageTitle('Retail Points');
  const [query, setQuery] = useState('');
  const debounced = useDebounce(query, 250);
  const { data, loading } = useAsync(() => getRetailPoints(debounced), [debounced]);
  const [selectedId, setSelectedId] = useState(null);
  const { setMethod } = useCart();
  const { user, setUser } = useAuth();
  const { toast } = useToast();
  const selected = data?.find((p) => p.id === selectedId) ?? data?.[0];

  const choose = (p) => {
    setMethod('retail-point');
    if (user) setUser({ ...user, preferredRetailPointId: p.id });
    toast(`${p.name} is now your preferred Retail Point.`);
  };

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-lg sm:px-xl py-xl lg:py-2xl">
      <div className="pb-xl border-b border-border mb-xl lg:mb-2xl flex flex-col md:flex-row md:items-end justify-between gap-lg">
        <div>
          <h1 className="font-display text-hero-display-mobile sm:text-hero-display text-on-surface mb-xs">Retail Points</h1>
          <p className="font-body text-body text-logo-slate">Collect orders up to {settings.retailPointMaxWeightKg} kg or drop off returns at a Martify Retail Point near you.</p>
        </div>
        <div className="relative w-full md:w-96" role="search">
          <label htmlFor="rp-q" className="sr-only">Suburb, city or store name</label>
          <Icon name="location_on" className="absolute left-md top-1/2 -translate-y-1/2 text-title-md text-logo-slate" />
          <input id="rp-q" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Suburb, city or store name" className="w-full rounded-full border border-border bg-surface pl-[44px] pr-lg py-sm font-body text-body-sm focus:border-primary focus:ring-0" />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-xl lg:gap-2xl items-start">
        <ul className="lg:col-span-5 flex flex-col gap-md" aria-label="Retail Points" aria-busy={loading}>
          {loading && !data ? [0, 1, 2].map((i) => <li key={i}><Skeleton className="h-32 w-full" /></li>) : null}
          {data?.length === 0 && <li><EmptyState icon="wrong_location" title="No Retail Points match">Try a nearby suburb or city.</EmptyState></li>}
          {data?.map((p, i) => {
            const active = selected?.id === p.id;
            return (
              <li key={p.id} className="stagger-item" style={{ '--i': i }}>
                <button type="button" onClick={() => setSelectedId(p.id)} aria-pressed={active} className={cx('w-full text-left rounded-md p-lg sm:p-xl transition-colors duration-state-change', active ? 'border-2 border-primary bg-muted/40' : 'border border-border bg-surface hover:border-primary')}>
                  <span className="flex items-start justify-between gap-md mb-xs">
                    <span className="font-title text-title-md text-on-surface">{p.name}</span>
                    <span className={cx('shrink-0 rounded-full px-sm py-xs font-label text-label tabular-nums', active ? 'bg-primary text-on-primary' : 'bg-muted text-on-muted')}>{p.distanceKm} km</span>
                  </span>
                  <span className="block font-body text-body-sm text-logo-slate mb-sm">{p.address}</span>
                  <span className="block font-label text-label text-primary">{p.hours}</span>
                </button>
              </li>
            );
          })}
        </ul>

        {selected && (
          <section key={selected.id} className="lg:col-span-7 lg:sticky lg:top-[148px] rounded-md border border-border bg-surface overflow-hidden animate-fade-in" aria-label={`${selected.name} details`}>
            {/* Map placeholder: TODO: replace with Google Maps once the API key is set up */}
            <div className="relative h-48 sm:h-64 bg-muted overflow-hidden" aria-hidden="true">
              <div className="absolute inset-0 opacity-60" style={{ backgroundImage: 'linear-gradient(#D5DCEF 1px, transparent 1px), linear-gradient(90deg, #D5DCEF 1px, transparent 1px)', backgroundSize: '32px 32px' }} />
              <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-full text-primary animate-pop"><Icon name="location_on" filled className="text-[48px]" /></span>
            </div>
            <div className="p-lg sm:p-xl space-y-lg">
              <div>
                <p className="font-label text-label text-logo-slate">{selected.id} · {selected.area}, {selected.city}</p>
                <h2 className="font-display text-hero-display-mobile sm:text-section-display text-on-surface">{selected.name}</h2>
                <p className="font-body text-body-sm text-logo-slate">{selected.address}</p>
              </div>
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-md font-body text-body-sm">
                <div className="rounded-md bg-muted p-md"><dt className="font-label text-label text-logo-slate">Opening hours</dt><dd className="text-on-surface">{selected.hours}</dd></div>
                <div className="rounded-md bg-muted p-md"><dt className="font-label text-label text-logo-slate">Collection</dt><dd className="text-on-surface">{selected.readyIn} · held {settings.retailPointHoldDays} days</dd></div>
              </dl>
              <ul className="space-y-sm font-body text-body-sm text-on-surface">
                <li className="flex items-center gap-sm"><Icon name="pin" className="text-title-md text-primary" />Show your SMS one-time PIN to collect</li>
                <li className="flex items-center gap-sm"><Icon name="assignment_return" className="text-title-md text-primary" />Returns drop-off accepted</li>
                <li className="flex items-center gap-sm"><Icon name="scale" className="text-title-md text-primary" />Parcels up to {settings.retailPointMaxWeightKg} kg</li>
              </ul>
              <div className="flex flex-col sm:flex-row gap-sm">
                <Button icon="check" onClick={() => choose(selected)}>Collect my orders here</Button>
                <Button variant="secondary" icon="directions" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(selected.address)}`}>Directions</Button>
              </div>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
