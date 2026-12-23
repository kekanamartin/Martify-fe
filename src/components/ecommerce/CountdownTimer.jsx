import PropTypes from 'prop-types';
import useCountdown from '../../hooks/useCountdown';
import { cx } from '../../utils/format';

/** HH : MM : SS countdown for One Day Only deals. */
export default function CountdownTimer({ endsAt, tone = 'light', className }) {
  const { hours, minutes, seconds, done } = useCountdown(endsAt);
  const box = cx('inline-flex flex-col items-center justify-center min-w-[52px] rounded-md px-sm py-xs tabular-nums', tone === 'dark' ? 'bg-on-primary/15 text-on-primary' : tone === 'deal' ? 'bg-secondary text-on-secondary shadow-soft' : 'bg-surface text-on-surface border border-border');
  if (done) return <p className="font-navigation text-navigation">This deal has ended.</p>;
  return (
    <div className={cx('inline-flex items-center gap-xs', className)} role="timer" aria-label={`Ends in ${hours} hours ${minutes} minutes`}>
      {[[hours, 'hrs'], [minutes, 'min'], [seconds, 'sec']].map(([v, l], i) => (
        <span key={l} className="inline-flex items-center gap-xs">
          {i > 0 && <span aria-hidden="true" className="font-title text-title-md opacity-60">:</span>}
          <span className={box}>
            <span className="font-title text-title-md leading-none">{v}</span>
            <span className="font-label text-[10px] opacity-70">{l}</span>
          </span>
        </span>
      ))}
    </div>
  );
}

CountdownTimer.propTypes = { endsAt: PropTypes.string.isRequired, tone: PropTypes.oneOf(['light', 'dark', 'deal']), className: PropTypes.string };
