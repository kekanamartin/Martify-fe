import { useState } from 'react';
import { Link } from 'react-router-dom';
import usePageTitle from '../../hooks/usePageTitle';
import useAsync from '../../hooks/useAsync';
import useAction from '../../hooks/useAction';
import useOpenParam from '../../hooks/useOpenParam';
import PortalPage from '../../components/portal/PortalPage';
import DataTable from '../../components/portal/DataTable';
import DetailList from '../../components/portal/DetailList';
import StatusBadge from '../../components/portal/StatusBadge';
import ReasonModal from '../../components/portal/ReasonModal';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Drawer from '../../components/ui/Drawer';
import Icon from '../../components/ui/Icon';
import { getProducts, moderateProduct } from '../../services/adminLive';
import { useAuth } from '../../context/AuthContext';
import { can } from '../../app/access';
import { formatDateTime, formatRand } from '../../utils/format';

const REJECT = ['Photos do not meet guidelines', 'Description incomplete or misleading', 'Possible counterfeit or prohibited item', 'Wrong category', 'Price looks wrong'];

/** Products list and approval queue (Stitch "Products (List, Detail & Approval)"). */
export default function AdminProductsPage() {
  usePageTitle('Products & Approvals');
  const { user } = useAuth();
  const canModerate = can(user, ['products.moderate']);
  const { data, loading, reload } = useAsync(() => getProducts(), []);
  const [openId, setOpenId] = useOpenParam();
  const [run, busy] = useAction();
  const [reject, setReject] = useState(null);
  const rows = data?.items ?? [];
  const p = rows.find((x) => x.uuid === openId);

  const act = async (action, reason, message) => {
    const ok = await run('act', () => moderateProduct(p.uuid, action, reason), message);
    if (ok) {
      setReject(null);
      reload();
    }
  };

  const checks = p && [
    ['Photos added', p.images.length > 0],
    ['Description of 30+ characters', p.description.length >= 30],
    ['Barcode supplied (or Martify label needed)', Boolean(p.barcode)],
    ['Weight and size given', Boolean(p.weightKg && p.dimensions)],
  ];

  const columns = [
    { key: 'name', header: 'Product', render: (x) => <div className="flex items-center gap-md"><img src={x.image ?? '/images/hero_marketplace.jpg'} alt="" className="w-10 h-10 rounded object-cover bg-muted" /><span className="text-on-surface max-w-[260px] truncate">{x.name}</span></div> },
    { key: 'vendor', header: 'Vendor', sort: (x) => x.vendor.name, render: (x) => <span>{x.vendor.name}{x.vendor.status !== 'APPROVED' && <Badge tone="muted" size="sm" className="ml-xs">vendor {x.vendor.status.toLowerCase()}</Badge>}</span> },
    { key: 'category', header: 'Category', sort: (x) => x.categoryName, render: (x) => x.categoryName },
    { key: 'price', header: 'Price', align: 'right', render: (x) => formatRand(x.price) },
    { key: 'status', header: 'Status', render: (x) => <span className="flex gap-xs"><StatusBadge status={x.status} size="sm" />{x.featured && <Badge tone="promo" size="sm">Featured</Badge>}</span> },
  ];

  return (
    <PortalPage title="Products & approvals" description="New listings are checked before they go live (switch this in Commercial Settings).">
      <DataTable
        columns={columns}
        rows={rows}
        rowKey={(r) => r.uuid}
        loading={loading}
        onRowClick={(x) => setOpenId(x.uuid)}
        searchText={(x) => `${x.name} ${x.sku} ${x.vendor.name}`}
        searchPlaceholder="Product, SKU or vendor"
        filters={[
          { value: 'review', label: `Awaiting review${data?.counts?.PENDING_REVIEW ? ` (${data.counts.PENDING_REVIEW})` : ''}`, test: (x) => x.status === 'Pending review' },
          { value: 'live', label: 'Live', test: (x) => x.status === 'Published' },
          { value: 'off', label: 'Rejected & archived', test: (x) => ['Rejected', 'Archived'].includes(x.status) },
          { value: 'all', label: 'All' },
        ]}
      />

      <Drawer
        padded
        open={Boolean(p)}
        onClose={() => setOpenId(null)}
        title={p?.name ?? ''}
        width="max-w-lg"
        footer={p && canModerate && (
          <div className="flex flex-wrap justify-end gap-sm">
            {p.status === 'Pending review' && (
              <>
                <Button variant="secondary" onClick={() => setReject('reject')}>Reject</Button>
                <Button icon="publish" loading={busy === 'act'} onClick={() => act('approve', undefined, `${p.name} is live.`)}>Approve & publish</Button>
              </>
            )}
            {p.status === 'Published' && (
              <>
                <Button variant="secondary" loading={busy === 'act'} onClick={() => act(p.featured ? 'unfeature' : 'feature', undefined, p.featured ? 'Removed from featured products.' : 'Shown under featured products.')}>{p.featured ? 'Unfeature' : 'Feature on home page'}</Button>
                <Button variant="danger" onClick={() => setReject('archive')}>Take down</Button>
              </>
            )}
            {p.status === 'Rejected' && <Button variant="secondary" loading={busy === 'act'} onClick={() => act('approve', undefined, 'Published.')}>Publish anyway</Button>}
            {p.status === 'Archived' && <Button variant="secondary" loading={busy === 'act'} onClick={() => act('restore', undefined, 'Moved back to review.')}>Restore to review</Button>}
          </div>
        )}
      >
        {p && (
          <div className="space-y-lg">
            <div className="grid grid-cols-3 gap-sm">
              {(p.images.length ? p.images : ['/images/hero_marketplace.jpg']).slice(0, 3).map((src) => <img key={src} src={src} alt="" className="w-full aspect-square object-cover rounded-md bg-muted" />)}
            </div>
            <StatusBadge status={p.status} />
            {p.statusReason && <p className="rounded-md bg-muted p-md font-body text-body-sm">Reason: {p.statusReason}</p>}
            <DetailList items={[
              ['Vendor', p.vendor.name],
              ['Category', p.categoryName],
              ['SKU', p.sku],
              ['Barcode', p.barcode || 'None (Martify label)'],
              ['Selling price', formatRand(p.regularPrice)],
              ['Discount price', p.discountPrice ? formatRand(p.discountPrice) : 'None'],
              ['Stock', `${p.vendorStock} at vendor · ${p.warehouseStock} in warehouse`],
              ['Weight', `${p.weightKg} kg`],
              ['Size', p.dimensions || 'Not given'],
              ['Returns', p.returnable ? 'Change-of-mind returns accepted' : 'Faulty goods only'],
              ['Fulfilment', p.fulfilment === 'warehouse' ? 'Martify warehouse' : 'Vendor ships'],
              ['Last change', formatDateTime(p.updatedAt)],
            ]} />
            <p className="font-body text-body-sm text-on-surface whitespace-pre-line">{p.description}</p>
            <ul className="space-y-xs font-body text-body-sm">
              {checks.map(([label, ok]) => <li key={label} className="flex items-center gap-sm"><Icon name={ok ? 'check_circle' : 'cancel'} className={ok ? 'text-success' : 'text-error'} />{label}</li>)}
            </ul>
            {p.status === 'Published' && <Link to={`/product/${p.id}`} className="font-navigation text-navigation text-primary hover:underline">Open in the store</Link>}
          </div>
        )}
      </Drawer>

      <ReasonModal
        open={Boolean(reject)}
        onClose={() => setReject(null)}
        title={reject === 'archive' ? 'Take this product down?' : 'Reject this product?'}
        description="The vendor sees this reason and can fix the listing."
        options={REJECT}
        confirmLabel={reject === 'archive' ? 'Take down' : 'Reject'}
        busy={busy === 'act'}
        onConfirm={(r) => act(reject, r, 'Vendor can see the reason in Vendor Central.')}
      />
    </PortalPage>
  );
}
