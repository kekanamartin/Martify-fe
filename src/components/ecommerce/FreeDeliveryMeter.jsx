import PropTypes from 'prop-types';
import Icon from '../ui/Icon';
import { formatRand } from '../../utils/format';

/** "Spend R X more for free delivery" progress bar, from the server totals. */
export default function FreeDeliveryMeter({ totals }) {
  const threshold = totals.freeDeliveryThreshold;
  if (!threshold || threshold <= 0) return null;
  const remaining = totals.amountToFreeDelivery ?? 0;
  const pct = Math.max(0, Math.min(100, ((threshold - remaining) / threshold) * 100));
  return (
    <div className="rounded-md bg-muted px-lg py-md">
      <p className="flex items-center gap-sm font-body text-body-sm text-on-surface mb-sm">
        <Icon name="local_shipping" className="text-title-md text-primary" />
        {remaining > 0 ? (
          <span>Add <strong className="font-medium tabular-nums">{formatRand(remaining)}</strong> more for free delivery.</span>
        ) : (
          <span>You qualify for <strong className="font-medium">free delivery</strong>.</span>
        )}
      </p>
      <div className="h-1.5 rounded-full bg-surface overflow-hidden" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100} aria-label="Progress to free delivery">
        <div className="h-full bg-primary rounded-full origin-left transition-transform duration-surface-enter ease-surface-enter" style={{ transform: `scaleX(${pct / 100})` }} />
      </div>
    </div>
  );
}

FreeDeliveryMeter.propTypes = {
  totals: PropTypes.shape({ freeDeliveryThreshold: PropTypes.number, amountToFreeDelivery: PropTypes.number }).isRequired,
};
