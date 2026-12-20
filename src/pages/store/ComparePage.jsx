import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import Breadcrumbs from '../../components/ui/Breadcrumbs';
import Button from '../../components/ui/Button';
import Icon from '../../components/ui/Icon';
import Rating from '../../components/ui/Rating';
import EmptyState from '../../components/ui/EmptyState';
import { useEnsureProducts } from '../../services/catalogueCache';
import { useSaved, MAX_COMPARE } from '../../context/SavedContext';
import { useCart } from '../../context/CartContext';
import { productById } from '../../data/mockProducts';
import { vendorById } from '../../data/mockVendors';
import { settings } from '../../data/mockSettings';
import { cx, formatRand } from '../../utils/format';

/** Compare up to 4 products side by side (Stitch "Compare Products"). */
export default function ComparePage() {
  usePageTitle('Compare Products');
  const { compare, toggleCompare, clearCompare } = useSaved();
  const { addItem } = useCart();
  const [highlight, setHighlight] = useState(true);
  useEnsureProducts(compare);
  const items = compare.map((id) => productById[id]).filter(Boolean);

  const rows = useMemo(() => {
    const specLabels = [...new Set(items.flatMap((p) => p.specs.map((s) => s.label)))];
    return [
      { label: 'Price', values: items.map((p) => formatRand(p.price)) },
      { label: 'Customer rating', values: items.map((p) => (p.reviewCount > 0 ? `${p.rating.toFixed(1)} (${p.reviewCount})` : 'No reviews yet')) },
      { label: 'Vendor', values: items.map((p) => vendorById[p.vendorId]?.name ?? '—') },
      { label: 'Retail Point collection', values: items.map((p) => (p.weightKg <= settings.retailPointMaxWeightKg ? 'Available' : 'Home delivery only')) },
      { label: 'Stock', values: items.map((p) => (p.stock === 0 ? 'Out of stock' : p.stock <= 10 ? `Only ${p.stock} left` : 'In stock')) },
      { label: 'Change-of-mind return', values: items.map((p) => (p.returnable ? `${settings.changeOfMindReturnDays} days` : 'Not eligible')) },
      { label: 'Weight', values: items.map((p) => `${p.weightKg} kg`) },
      ...specLabels.map((label) => ({ label, values: items.map((p) => p.specs.find((s) => s.label === label)?.value ?? '—') })),
    ];
  }, [items]);

  if (!items.length) {
    return (
      <main className="flex-1 max-w-7xl w-full mx-auto px-lg sm:px-xl py-2xl">
        <EmptyState icon="compare_arrows" title="Nothing to compare yet" action={<Button to="/shop">Browse products</Button>}>
          Use the compare button on up to {MAX_COMPARE} products to see them side by side.
        </EmptyState>
      </main>
    );
  }

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-lg sm:px-xl py-xl lg:py-2xl">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-lg pb-xl border-b border-border mb-xl lg:mb-2xl">
        <div>
          <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Compare Products' }]} />
          <h1 className="font-display text-hero-display-mobile sm:text-section-display text-on-surface">Compare Products</h1>
          <p className="font-body text-body-sm text-logo-slate mt-xs">Specifications, vendor ratings and Retail Point availability, side by side.</p>
        </div>
        <div className="flex flex-wrap items-center gap-lg">
          <label className="inline-flex items-center gap-sm font-body text-body-sm text-on-surface cursor-pointer">
            <input type="checkbox" checked={highlight} onChange={(e) => setHighlight(e.target.checked)} className="rounded-sm border-border text-primary focus:ring-primary" />
            Highlight differences
          </label>
          <button type="button" onClick={clearCompare} className="font-navigation text-navigation text-primary underline decoration-dotted">Clear all</button>
        </div>
      </div>

      {/* Comparison Table: scrolls sideways on small screens, first column sticky */}
      <div className="overflow-x-auto border border-border rounded-md bg-surface">
        <table className="w-full text-left border-collapse">
          <caption className="sr-only">Product comparison</caption>
          <thead>
            <tr className="border-b border-border">
              <th scope="col" className="sticky left-0 z-[1] w-36 sm:w-56 p-md sm:p-xl align-bottom font-navigation text-navigation text-logo-slate bg-[#F6F7FB]">Specification</th>
              {items.map((p) => (
                <th key={p.id} scope="col" className="p-md sm:p-xl align-top min-w-[200px] sm:min-w-[240px] font-normal">
                  <div className="relative w-full aspect-square max-w-[180px] rounded-md overflow-hidden bg-muted mb-md">
                    <img src={p.images[0]} alt="" loading="lazy" className="w-full h-full object-cover" />
                    <button type="button" aria-label={`Remove ${p.name} from comparison`} onClick={() => toggleCompare(p.id)} className="absolute top-xs right-xs w-8 h-8 rounded-full bg-surface/90 inline-flex items-center justify-center text-logo-slate hover:text-error">
                      <Icon name="close" className="text-body" />
                    </button>
                  </div>
                  <p className="font-label text-label text-logo-slate">{vendorById[p.vendorId]?.name}</p>
                  <Link to={`/product/${p.id}`} className="block font-title text-body-medium sm:text-title-md text-on-surface hover:text-primary mb-xs">{p.name}</Link>
                  <Rating value={p.rating} count={p.reviewCount} className="mb-md" />
                  <Button size="sm" block disabled={p.stock === 0} onClick={() => addItem(p.id)}>Add to cart</Button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="font-body text-body-sm">
            {rows.map((r) => {
              const differs = new Set(r.values).size > 1;
              return (
                <tr key={r.label} className={cx('border-b border-border last:border-0', highlight && differs && 'bg-muted/50')}>
                  <th scope="row" className="sticky left-0 z-[1] p-md sm:px-xl sm:py-md font-label text-label text-logo-slate bg-[#F6F7FB] font-normal">{r.label}</th>
                  {r.values.map((v, i) => <td key={items[i].id} className="p-md sm:px-xl sm:py-md text-on-surface tabular-nums">{v}</td>)}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {items.length < MAX_COMPARE && (
        <p className="mt-lg font-body text-body-sm text-logo-slate">You can add {MAX_COMPARE - items.length} more. <Link to="/shop" className="text-primary underline decoration-dotted">Keep browsing</Link></p>
      )}
    </main>
  );
}
