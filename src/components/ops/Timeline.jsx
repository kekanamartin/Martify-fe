import PropTypes from 'prop-types';
import Icon from '../ui/Icon';
import { cx, formatDateTime } from '../../utils/format';

const ICONS = {
  WAREHOUSE_ASSIGNED: 'warehouse', PICK_STARTED: 'shopping_basket', PACKED: 'package_2', DISPATCHED_TO_DC: 'local_shipping', DISPATCHED: 'local_shipping',
  DRIVER_ASSIGNED: 'two_wheeler', PICKED_UP: 'directions_run', IN_TRANSIT: 'local_shipping', DC_SCAN_IN: 'hub', SORTED: 'sort', DISPATCHED_TO_RETAIL_POINT: 'local_shipping',
  RP_RECEIVED: 'storefront', READY_FOR_COLLECTION: 'inventory', COLLECTED: 'check_circle', DELIVERED: 'check_circle', DELIVERY_FAILED: 'report',
};

/** Scan events of a parcel, newest at the bottom. Only the fields that are safe to show a customer. */
export default function Timeline({ events, className }) {
  if (!events?.length) return <p className={cx('font-body text-body-sm text-logo-slate', className)}>No tracking updates yet.</p>;
  return (
    <ol className={cx('relative border-l-2 border-border ml-sm space-y-lg', className)}>
      {events.map((e, i) => {
        const last = i === events.length - 1;
        return (
          <li key={`${e.type}-${e.at}-${i}`} className="pl-lg relative">
            <span className={cx('absolute -left-[13px] top-0 w-6 h-6 rounded-full flex items-center justify-center', last ? 'bg-primary text-on-primary' : 'bg-muted text-primary')}>
              <Icon name={ICONS[e.type] ?? 'radio_button_checked'} className="text-[16px]" />
            </span>
            <p className={cx('font-body text-body-sm', last ? 'text-on-surface font-medium' : 'text-on-surface')}>{e.message}{e.internal && <span className="ml-sm font-label text-label text-logo-slate border border-border rounded px-xs">Staff only</span>}</p>
            <p className="font-label text-label text-logo-slate tabular-nums">{formatDateTime(e.at)}{e.location ? ` · ${e.location}` : ''}</p>
          </li>
        );
      })}
    </ol>
  );
}

Timeline.propTypes = { events: PropTypes.array, className: PropTypes.string };
