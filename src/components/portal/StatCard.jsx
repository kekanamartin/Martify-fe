import PropTypes from 'prop-types';
import { Link } from 'react-router-dom';
import Icon from '../ui/Icon';

/** Small KPI tile used on account dashboards and summaries. */
export default function StatCard({ icon, label, value, hint, to, index = 0 }) {
  const body = (
    <>
      <span className="flex items-center justify-between gap-sm mb-sm">
        <span className="font-label text-label text-logo-slate">{label}</span>
        <Icon name={icon} className="text-title-md text-primary" />
      </span>
      <span className="block font-title text-section-display text-on-surface tabular-nums leading-none mb-xs">{value}</span>
      {hint && <span className="block font-label text-label text-logo-slate">{hint}</span>}
    </>
  );
  const cls = 'stagger-item block bg-surface border border-border rounded-md p-lg transition-colors duration-state-change';
  return to ? (
    <Link to={to} className={`${cls} hover:border-primary`} style={{ '--i': index }}>{body}</Link>
  ) : (
    <div className={cls} style={{ '--i': index }}>{body}</div>
  );
}

StatCard.propTypes = { icon: PropTypes.string.isRequired, label: PropTypes.string.isRequired, value: PropTypes.node.isRequired, hint: PropTypes.node, to: PropTypes.string, index: PropTypes.number };
