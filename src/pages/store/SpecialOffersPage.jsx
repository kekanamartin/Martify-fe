import usePageTitle from '../../hooks/usePageTitle';
import CatalogView from '../../components/ecommerce/CatalogView';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../context/ToastContext';
import { productById } from '../../data/mockProducts';
import { retailPoints } from '../../data/mockRetailPoints';
import { formatRand } from '../../utils/format';

/** Special Offers: longer promotions vendors propose and Martify approves (Q26). */
export default function SpecialOffersPage() {
  usePageTitle('Special Offers');
  const { addItem } = useCart();
  const { toast } = useToast();
  const bundle = [productById['precision-pour-over-kettle'], productById['walnut-coffee-station']];
  const bundleWas = bundle.reduce((s, p) => s + (p.compareAt ?? p.price), 0);
  const bundleNow = bundle.reduce((s, p) => s + p.price, 0);

  const copyCode = async (code) => {
    try {
      await navigator.clipboard.writeText(code);
      toast(`Code ${code} copied. Apply it at checkout.`);
    } catch {
      toast(`Use code ${code} at checkout.`, { tone: 'info' });
    }
  };

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-lg sm:px-xl py-xl lg:py-2xl">
      <div className="mb-2xl">
        <h1 className="font-display text-hero-display-mobile sm:text-hero-display text-on-surface mb-xs">Special Offers</h1>
        <p className="font-body text-body text-logo-slate">Vendor bundles, multi-buy savings and Retail Point exclusives.</p>
      </div>

      {/* Featured Offer Banners */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-xl mb-3xl">
        <div className="rounded-md bg-primary text-on-primary p-xl sm:p-2xl flex flex-col justify-between gap-lg animate-rise-in">
          <div>
            <Badge tone="promo" className="mb-md">Bundle &amp; save {formatRand(bundleWas - bundleNow)}</Badge>
            <h2 className="font-display text-hero-display-mobile sm:text-section-display mb-sm">Morning Coffee Ritual Set</h2>
            <p className="font-body text-body opacity-90">The Precision Pour-Over Kettle with the walnut coffee station from Hearth &amp; Brew.</p>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-md pt-md border-t border-on-primary/20">
            <span className="font-title text-title-md tabular-nums">
              {formatRand(bundleNow)} <span className="text-body-sm opacity-75 line-through">{formatRand(bundleWas)}</span>
            </span>
            <Button variant="inverse" onClick={() => bundle.forEach((p, i) => addItem(p.id, { openDrawer: i === bundle.length - 1 }))}>Add bundle to cart</Button>
          </div>
        </div>
        <div className="rounded-md bg-muted text-on-muted p-xl sm:p-2xl flex flex-col justify-between gap-lg border border-border animate-rise-in" style={{ animationDelay: '80ms' }}>
          <div>
            <Badge tone="inverse" className="border border-primary/20 mb-md">Big basket offer</Badge>
            <h2 className="font-display text-hero-display-mobile sm:text-section-display mb-sm">R150 off orders over R1 500</h2>
            <p className="font-body text-body text-logo-slate">
              Use code <button type="button" onClick={() => copyCode('MARTIFY150')} className="font-medium text-primary underline decoration-dotted underline-offset-4">MARTIFY150</button> at checkout. Collect free at any of our {retailPoints.length} Gauteng Retail Points.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-md pt-md border-t border-border">
            <span className="font-label text-label text-logo-slate">Valid until 31 January 2027</span>
            <Button to="/retail-points">Find a Retail Point</Button>
          </div>
        </div>
      </div>

      {/* Multi-Buy & Offer Cards */}
      <h2 className="font-display text-hero-display-mobile sm:text-section-display text-on-surface mb-xl">Offers ending soon</h2>
      <CatalogView fixed={{ collection: 'special' }} showFilters={false} />
    </main>
  );
}
