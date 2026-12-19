import PropTypes from 'prop-types';
import { Link } from 'react-router-dom';
import Icon from './Icon';

/** Breadcrumb trail. The last item is the current page. */
export default function Breadcrumbs({ items }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-lg overflow-x-auto scrollbar-none">
      <ol className="flex items-center gap-xs font-label text-label text-logo-slate whitespace-nowrap">
        {items.map((item, i) => {
          const last = i === items.length - 1;
          return (
            <li key={item.label} className="inline-flex items-center gap-xs">
              {last || !item.to ? (
                <span aria-current={last ? 'page' : undefined} className={last ? 'text-on-surface' : undefined}>{item.label}</span>
              ) : (
                <Link to={item.to} className="hover:text-primary transition-colors duration-state-change">{item.label}</Link>
              )}
              {!last && <Icon name="chevron_right" className="text-body-sm" />}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

Breadcrumbs.propTypes = {
  items: PropTypes.arrayOf(PropTypes.shape({ label: PropTypes.string.isRequired, to: PropTypes.string })).isRequired,
};
