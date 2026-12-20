import PropTypes from 'prop-types';
import { cx } from '../../utils/format';

/** A titled card used on staff screens. */
export default function Section({ title, actions, children, className }) {
  return (
    <section className={cx('bg-surface border border-border rounded-md p-lg sm:p-xl space-y-md', className)}>
      {(title || actions) && (
        <header className="flex flex-wrap items-center justify-between gap-md">
          {title && <h2 className="font-title text-body-medium text-on-surface">{title}</h2>}
          {actions && <div className="flex flex-wrap gap-sm">{actions}</div>}
        </header>
      )}
      {children}
    </section>
  );
}
Section.propTypes = { title: PropTypes.node, actions: PropTypes.node, children: PropTypes.node, className: PropTypes.string };
