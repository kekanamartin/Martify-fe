import { useMemo, useState } from 'react';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import PageHeading from '../../components/ecommerce/PageHeading';
import VendorCard from '../../components/ecommerce/VendorCard';
import Button from '../../components/ui/Button';
import Skeleton from '../../components/ui/Skeleton';
import { getVendors } from '../../services/apiStubs';
import { cx } from '../../utils/format';

/** Vendor directory (Stitch "Featured Vendors"). */
export default function FeaturedVendorsPage() {
  usePageTitle('Vendors');
  const { data, loading } = useAsync(() => getVendors(), []);
  const [province, setProvince] = useState('All');
  const provinces = useMemo(() => ['All', ...new Set((data ?? []).map((v) => v.province))], [data]);
  const list = (data ?? []).filter((v) => province === 'All' || v.province === province);

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-lg sm:px-xl py-xl lg:py-2xl">
      <PageHeading crumbs={[{ label: 'Home', to: '/' }, { label: 'Vendors' }]} title="Meet our vendors" actions={<Button variant="secondary" to="/sell-on-martify" icon="storefront">Sell on Martify</Button>}>
        Independent South African businesses, each verified by Martify before they can list.
      </PageHeading>
      <div className="flex gap-sm overflow-x-auto scrollbar-none mb-xl -mx-lg px-lg sm:mx-0 sm:px-0" role="group" aria-label="Filter by province">
        {provinces.map((p) => (
          <button key={p} type="button" aria-pressed={province === p} onClick={() => setProvince(p)} className={cx('shrink-0 rounded-full px-lg py-xs font-label text-label transition-colors duration-state-change', province === p ? 'bg-primary text-on-primary' : 'bg-muted text-on-muted hover:bg-border')}>{p}</button>
        ))}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-lg sm:gap-xl">
        {loading ? [0, 1, 2].map((i) => <Skeleton key={i} className="h-72" />) : list.map((v, i) => <VendorCard key={v.id} vendor={v} index={i} />)}
      </div>
    </main>
  );
}
