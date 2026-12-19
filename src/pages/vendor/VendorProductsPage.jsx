import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import useDebounce from '../../hooks/useDebounce';
import PortalPage from '../../components/portal/PortalPage';
import StatusBadge from '../../components/portal/StatusBadge';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Icon from '../../components/ui/Icon';
import Tabs from '../../components/ui/Tabs';
import Skeleton from '../../components/ui/Skeleton';
import EmptyState from '../../components/ui/EmptyState';
import { getVendorProducts } from '../../services/vendorApi';
import { formatRand } from '../../utils/format';

/** Vendor › Products (Stitch "Products (List)"): search, status tabs, table/cards. */
export default function VendorProductsPage() {
  usePageTitle('Products');
  const { data, loading } = useAsync(() => getVendorProducts(), []);
  const [tab, setTab] = useState('all');
  const [query, setQuery] = useState('');
  const q = useDebounce(query, 200).trim().toLowerCase();

  const counts = useMemo(() => {
    const list = data ?? [];
    return { all: list.length, Published: list.filter((p) => p.status === 'Published').length, Draft: list.filter((p) => p.status === 'Draft').length, 'Pending review': list.filter((p) => p.status === 'Pending review').length };
  }, [data]);
  const list = (data ?? []).filter((p) => (tab === 'all' || p.status === tab) && (!q || `${p.name} ${p.sku} ${p.barcode}`.toLowerCase().includes(q)));
  const fulfil = (p) => (p.fulfilment === 'warehouse' ? 'Martify warehouse' : 'You ship (Shipday)');

  return (
    <PortalPage title="Products" description="Your listings, stock and how each product is fulfilled." actions={<Button icon="add" to="/vendor/products/new">Add product</Button>}>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-md">
        <Tabs value={tab} onChange={setTab} tabs={[{ value: 'all', label: `All (${counts.all})` }, { value: 'Published', label: `Live (${counts.Published})` }, { value: 'Pending review', label: `In review (${counts['Pending review']})` }, { value: 'Draft', label: `Drafts (${counts.Draft})` }]} />
        <div className="relative md:w-72" role="search">
          <label htmlFor="vp-q" className="sr-only">Search products</label>
          <Icon name="search" className="absolute left-md top-1/2 -translate-y-1/2 text-title-md text-logo-slate" />
          <input id="vp-q" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Name, SKU or barcode" className="w-full rounded-full border border-border bg-surface pl-[44px] pr-lg py-sm font-body text-body-sm focus:border-primary focus:ring-0" />
        </div>
      </div>

      {loading ? (
        <Skeleton className="h-64" />
      ) : list.length === 0 ? (
        <EmptyState icon="inventory_2" title={q ? 'No products match' : 'No products here'} action={<Button to="/vendor/products/new">Add a product</Button>} />
      ) : (
        <div className="bg-surface border border-border rounded-md overflow-hidden">
          <table className="hidden md:table w-full text-left font-body text-body-sm">
            <thead className="bg-muted/50 font-label text-label text-logo-slate">
              <tr>{['Product', 'SKU', 'Available', 'Price', 'Status', ''].map((h, i) => <th key={i} scope="col" className={`px-lg py-md font-normal ${['Available', 'Price'].includes(h) ? 'text-right' : ''}`}>{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-border">
              {list.map((p) => (
                <tr key={p.id} className="hover:bg-muted/30">
                  <td className="px-lg py-md">
                    <div className="flex items-center gap-md">
                      <img src={p.image} alt="" className="w-12 h-12 rounded object-cover bg-muted shrink-0" />
                      <div className="min-w-0">
                        <p className="text-on-surface font-medium truncate max-w-[260px]">{p.name}</p>
                        <p className="font-label text-label text-logo-slate">{p.categoryName} · {fulfil(p)}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-lg py-md tabular-nums text-logo-slate">{p.sku}</td>
                  <td className="px-lg py-md text-right tabular-nums">
                    {p.available}{p.lowStock && p.status === 'Published' && <Badge tone="danger" size="sm" className="ml-sm">Low</Badge>}
                  </td>
                  <td className="px-lg py-md text-right tabular-nums">{formatRand(p.price)}</td>
                  <td className="px-lg py-md"><StatusBadge status={p.status} size="sm" /></td>
                  <td className="px-lg py-md text-right whitespace-nowrap">
                    <Link to={`/vendor/products/${p.id}/edit`} className="font-navigation text-navigation text-primary hover:underline">Edit</Link>
                    {p.status === 'Published' && <Link to={`/product/${p.id}`} className="ml-md font-navigation text-navigation text-logo-slate hover:text-primary">View</Link>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <ul className="md:hidden divide-y divide-border">
            {list.map((p) => (
              <li key={p.id}>
                <Link to={`/vendor/products/${p.id}/edit`} className="flex items-center gap-md p-lg">
                  <img src={p.image} alt="" className="w-14 h-14 rounded object-cover bg-muted shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="font-body text-body-medium text-on-surface truncate">{p.name}</p>
                    <p className="font-label text-label text-logo-slate truncate">{p.sku} · {fulfil(p)}</p>
                    <div className="flex items-center gap-sm mt-xs"><StatusBadge status={p.status} size="sm" />{p.lowStock && p.status === 'Published' && <Badge tone="danger" size="sm">Low stock</Badge>}</div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-body text-body-medium tabular-nums">{formatRand(p.price)}</p>
                    <p className="font-label text-label text-logo-slate tabular-nums">{p.available} available</p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </PortalPage>
  );
}
