import PropTypes from 'prop-types';
import Icon from '../ui/Icon';
import { settings } from '../../data/mockSettings';
import { formatRand } from '../../utils/format';

/** "Spend R X more for free delivery" progress bar. */
export default function FreeDeliveryMeter({ remaining }) {
  const pct = Math.min(100, ((settings.freeDeliveryThreshold - remaining) / settings.freeDeliveryThreshold) * 100);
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

FreeDeliveryMeter.propTypes = { remaining: PropTypes.number.isRequired };
