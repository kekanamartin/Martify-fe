import PropTypes from 'prop-types';
import Icon from '../ui/Icon';
import { cx, formatDateTime } from '../../utils/format';

/** Customer-facing milestones. Internal statuses map onto the closest milestone. */
const MILESTONES = {
  'retail-point': ['Payment confirmed', 'Packed', 'In transit', 'Ready for collection', 'Collected'],
  home: ['Payment confirmed', 'Packed', 'In transit', 'Out for delivery', 'Delivered'],
};

const STAGE_OF = {
  'Pending payment': -1, 'Payment confirmed': 0, 'Awaiting vendor processing': 0, Picking: 0,
  Packed: 1, 'Ready for dispatch': 1,
  'Dispatched to DC': 2, 'Received at DC': 2, 'Dispatched to Retail Point': 2, 'Received at Retail Point': 2, 'In transit': 2,
  'Ready for collection': 3, 'Out for delivery': 3,
  Collected: 4, Delivered: 4,
};

/**
 * Horizontal (desktop) / vertical (phone) progress tracker for one sub-order,
 * with the detailed status history below.
 */
export default function OrderTimeline({ subOrder, method }) {
  const steps = MILESTONES[method] ?? MILESTONES.home;
  const current = STAGE_OF[subOrder.status] ?? 0;
  const when = (i) => [...subOrder.history].reverse().find((h) => (STAGE_OF[h.status] ?? -2) === i)?.at;

  return (
    <div>
      <ol className="flex flex-col sm:flex-row sm:items-start gap-md sm:gap-0" aria-label="Order progress">
        {steps.map((s, i) => {
          const done = i <= current;
          return (
            <li key={s} className="relative flex sm:flex-col sm:items-center sm:text-center gap-md sm:gap-sm sm:flex-1" aria-current={i === current ? 'step' : undefined}>
              {i > 0 && <span aria-hidden="true" className={cx('hidden sm:block absolute top-4 right-1/2 w-full h-[2px]', i <= current ? 'bg-primary' : 'bg-border')} />}
              <span className={cx('relative z-[1] inline-flex items-center justify-center w-8 h-8 rounded-full shrink-0 transition-colors duration-surface-enter', done ? 'bg-primary text-on-primary' : 'bg-surface border-2 border-border text-logo-slate', i === current && 'ring-4 ring-muted')}>
                <Icon name={done ? 'check' : 'radio_button_unchecked'} className="text-body" />
              </span>
              <span>
                <span className={cx('block font-label text-label', done ? 'text-on-surface' : 'text-logo-slate')}>{s}</span>
                {done && when(i) && <span className="block font-label text-[11px] text-logo-slate tabular-nums">{formatDateTime(when(i))}</span>}
              </span>
            </li>
          );
        })}
      </ol>
      <details className="mt-lg group">
        <summary className="cursor-pointer font-navigation text-navigation text-primary list-none inline-flex items-center gap-xs">
          <Icon name="expand_more" className="text-body transition-transform duration-state-change group-open:rotate-180" />
          Full tracking history
        </summary>
        <ul className="mt-md border-l-2 border-border pl-lg space-y-sm animate-fade-in">
          {[...subOrder.history].reverse().map((h) => (
            <li key={h.status + h.at} className="font-body text-body-sm">
              <span className="text-on-surface">{h.status}</span>
              <span className="text-logo-slate tabular-nums"> · {formatDateTime(h.at)}</span>
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
}

OrderTimeline.propTypes = {
  subOrder: PropTypes.shape({ status: PropTypes.string.isRequired, history: PropTypes.array.isRequired }).isRequired,
  method: PropTypes.oneOf(['home', 'retail-point']),
};
