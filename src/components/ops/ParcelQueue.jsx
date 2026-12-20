import PropTypes from 'prop-types';
import ServerTable from '../portal/ServerTable';
import usePaged from '../../hooks/usePaged';
import { wh } from '../../services/logisticsApi';
import { formatDateTime } from '../../utils/format';
import Badge from '../ui/Badge';
import { label, tone } from './status';

/** Paged list of warehouse parcels in one stage. `onOpen` is called with the parcel. */
export default function ParcelQueue({ view, onOpen, extra, empty, emptyText }) {
  const { query, setPage } = usePaged(wh.parcels, { view });
  const dest = (p) => (p.destination.type === 'RETAIL_POINT' ? `${p.destination.name}` : `${p.destination.city ?? 'Home'}${p.destination.province ? `, ${p.destination.province}` : ''}`);
  return (
    <ServerTable query={query} onPage={setPage} onRowClick={onOpen} empty={empty} emptyText={emptyText}
      columns={[
        { key: 'trackingNumber', header: 'Parcel', render: (p) => <span><span className="font-medium text-primary">{p.trackingNumber}</span><span className="block font-label text-label text-logo-slate">{p.orderNumber}</span></span> },
        { key: 'to', header: 'Going to', render: (p) => <span>{dest(p)}<span className="block font-label text-label text-logo-slate">{label(p.deliveryMethod)}</span></span> },
        { key: 'units', header: 'Units', align: 'right' },
        { key: 'weight', header: 'Weight', align: 'right', render: (p) => `${p.packedWeightKg ?? p.weightKg ?? '–'} kg` },
        { key: 'paidAt', header: 'Paid', render: (p) => formatDateTime(p.paidAt) },
        ...(view === 'dispatched' ? [{ key: 'status', header: 'Status', render: (p) => <Badge tone={tone(p.status)}>{p.statusLabel}</Badge> }] : []),
        ...(extra ?? []),
      ]} />
  );
}
ParcelQueue.propTypes = { view: PropTypes.string.isRequired, onOpen: PropTypes.func, extra: PropTypes.array, empty: PropTypes.string, emptyText: PropTypes.string };
