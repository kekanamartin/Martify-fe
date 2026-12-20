import { useParams } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import Breadcrumbs from '../../components/ui/Breadcrumbs';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Icon from '../../components/ui/Icon';
import Skeleton from '../../components/ui/Skeleton';
import EmptyState from '../../components/ui/EmptyState';
import CatalogView from '../../components/ecommerce/CatalogView';
import { getVendor } from '../../services/apiStubs';
import { formatDate } from '../../utils/format';

/** Vendor storefront (Stitch "Vendor Store"): banner, profile and the vendor's catalogue. */
export default function VendorStorePage() {
  const { vendorSlug } = useParams();
  const { data: vendor, loading, error } = useAsync(() => getVendor(vendorSlug), [vendorSlug]);
  usePageTitle(vendor?.name ?? 'Vendor');

  if (error) {
    return (
      <main className="flex-1 max-w-7xl w-full mx-auto px-lg sm:px-xl py-2xl">
        <EmptyState icon="storefront" title="Vendor not found" action={<Button to="/vendors">See all vendors</Button>} />
      </main>
    );
  }

  return (
    <main className="flex-1">
      <div className="max-w-7xl mx-auto px-lg sm:px-xl pt-xl lg:pt-2xl">
        {loading || !vendor ? (
          <Skeleton className="h-56 w-full" />
        ) : (
          <>
            <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Vendors', to: '/vendors' }, { label: vendor.name }]} />
            <section className="grid grid-cols-1 lg:grid-cols-12 rounded-md overflow-hidden bg-secondary text-on-secondary animate-rise-in">
              <div className="lg:col-span-7 p-xl sm:p-2xl lg:p-3xl flex flex-col justify-center">
                <div className="flex flex-wrap gap-sm mb-md">
                  <Badge tone="inverse"><Icon name="verified" className="text-body-sm mr-xs" />Verified vendor</Badge>
                  {vendor.fulfilment === 'warehouse' && <Badge tone="muted">Ships from Martify warehouse</Badge>}
                </div>
                <h1 className="font-display text-hero-display-mobile sm:text-hero-display mb-sm">{vendor.name}</h1>
                <p className="font-body text-body opacity-90 max-w-xl mb-lg">{vendor.about}</p>
                <dl className="flex flex-wrap gap-x-xl gap-y-sm font-body text-body-sm">
                  {vendor.rating > 0 && vendor.reviewCount > 0 && <div><dt className="font-label text-label opacity-70">Rating</dt><dd className="tabular-nums">★ {Number(vendor.rating).toFixed(1)} · {vendor.reviewCount.toLocaleString('en-ZA')} reviews</dd></div>}
                  <div><dt className="font-label text-label opacity-70">Based in</dt><dd>{vendor.city}, {vendor.province}</dd></div>
                  <div><dt className="font-label text-label opacity-70">On Martify since</dt><dd>{formatDate(vendor.joined, { month: 'long', year: 'numeric' })}</dd></div>
                </dl>
              </div>
              <div className="lg:col-span-5 min-h-[200px]"><img src={vendor.cover} alt="" className="w-full h-full object-cover" /></div>
            </section>
          </>
        )}
      </div>
      <section className="max-w-7xl mx-auto px-lg sm:px-xl py-2xl">
        <h2 className="font-display text-hero-display-mobile sm:text-section-display text-on-surface mb-xl">Shop {vendor?.name ?? 'this vendor'}</h2>
        <CatalogView fixed={{ vendor: vendorSlug }} showFilters={false} emptyTitle="This vendor has no live products yet" />
      </section>
    </main>
  );
}
