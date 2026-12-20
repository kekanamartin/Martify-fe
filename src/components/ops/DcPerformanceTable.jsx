import PropTypes from 'prop-types';
import useAsync from '../../hooks/useAsync';
import Field from '../ui/Field';
import OpsList from './OpsList';
import { adminLogistics } from '../../services/logisticsApi';

const nice = (v) => (v === null || v === undefined ? '–' : typeof v === 'number' ? v.toLocaleString('en-ZA') : String(v));

/** Performance of every distribution centre (admin), with a start-date filter. */
export default function DcPerformanceTable({ from, onFrom }) {
  const query = useAsync(() => adminLogistics.dcPerformance(from ? { from } : {}), [from]);
  return (
    <div className="space-y-md">
      <Field label="Since" type="date" value={from} onChange={(e) => onFrom(e.target.value)} className="max-w-xs" />
      <OpsList query={query} rowKey={(r) => r.dc.id} empty="No distribution centres" emptyIcon="hub"
        columns={[
          { key: 'dc', header: 'Centre', render: (r) => <span className="font-medium">{r.dc.name}</span> },
          { key: 'received', header: 'Received', align: 'right', render: (r) => nice(r.received) },
          { key: 'sorted', header: 'Sorted', align: 'right', render: (r) => nice(r.sorted) },
          { key: 'dispatched', header: 'Sent on', align: 'right', render: (r) => nice(r.dispatched) },
          { key: 'inStock', header: 'At centre now', align: 'right', render: (r) => nice(r.inStock) },
          { key: 'hours', header: 'Avg hours at centre', align: 'right', render: (r) => nice(r.averageHoursAtDc) },
          { key: 'd', header: 'Differences (open)', align: 'right', render: (r) => `${nice(r.discrepancies.total)} (${nice(r.discrepancies.open)})` },
        ]} />
    </div>
  );
}
DcPerformanceTable.propTypes = { from: PropTypes.string, onFrom: PropTypes.func };
