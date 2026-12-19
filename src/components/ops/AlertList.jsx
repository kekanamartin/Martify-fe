import PropTypes from 'prop-types';
import { Link } from 'react-router-dom';
import Icon from '../ui/Icon';
import { cx } from '../../utils/format';

const TONE = { danger: 'text-error', warning: 'text-[#9A6700]', info: 'text-primary', muted: 'text-logo-slate' };

/** A list of things needing attention on an ops dashboard, each linking to where it is fixed. */
export default function AlertList({ title = 'Needs attention', alerts, empty = 'Nothing needs attention right now.' }) {
  return (
    <section className="bg-surface border border-border rounded-md">
      <h2 className="font-title text-title-md px-lg py-md border-b border-border">{title}</h2>
      {alerts.length === 0 ? <p className="px-lg py-lg font-body text-body-sm text-logo-slate">{empty}</p> : (
        <ul className="divide-y divide-border">
          {alerts.map((a, i) => (
            <li key={i}>
              <Link to={a.to} className="flex items-start gap-md px-lg py-md hover:bg-muted/60 focus-visible:bg-muted/60">
                <Icon name={a.icon} className={cx('shrink-0 mt-[2px]', TONE[a.tone])} />
                <span className="flex-1 font-body text-body-sm text-on-surface">{a.text}</span>
                <Icon name="chevron_right" className="text-logo-slate shrink-0" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

AlertList.propTypes = {
  title: PropTypes.string,
  alerts: PropTypes.arrayOf(PropTypes.shape({ tone: PropTypes.string, icon: PropTypes.string, text: PropTypes.string, to: PropTypes.string })).isRequired,
  empty: PropTypes.string,
};
