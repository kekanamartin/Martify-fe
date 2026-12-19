import PropTypes from 'prop-types';
import Icon from './Icon';

/** Friendly empty or error state with an optional action. */
export default function EmptyState({ icon = 'inventory_2', title, children, action }) {
  return (
    <div className="flex flex-col items-center text-center gap-md py-3xl px-xl rounded-lg bg-muted animate-fade-in">
      <span className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-surface text-primary">
        <Icon name={icon} className="text-section-display" />
      </span>
      <h2 className="font-display text-section-display text-on-surface">{title}</h2>
      {children && <div className="font-body text-body text-logo-slate max-w-md">{children}</div>}
      {action}
    </div>
  );
}

EmptyState.propTypes = { icon: PropTypes.string, title: PropTypes.string.isRequired, children: PropTypes.node, action: PropTypes.node };
