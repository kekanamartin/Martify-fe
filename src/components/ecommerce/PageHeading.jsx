import PropTypes from 'prop-types';
import Breadcrumbs from '../ui/Breadcrumbs';

/** Breadcrumbs + serif page title + description, with a bottom rule (Stitch shop header). */
export default function PageHeading({ crumbs, title, children, actions }) {
  return (
    <div className="relative overflow-hidden flex flex-col md:flex-row md:items-end justify-between gap-lg rounded-xl bg-grad-soft shadow-soft p-lg sm:p-xl mb-xl lg:mb-2xl">
      <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-grad-brand" />
      <div className="min-w-0">
        {crumbs && <Breadcrumbs items={crumbs} />}
        <h1 className="font-display text-hero-display-mobile sm:text-section-display text-on-surface">{title}</h1>
        {children && <div className="font-body text-body-sm text-logo-slate mt-xs">{children}</div>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-md">{actions}</div>}
    </div>
  );
}

PageHeading.propTypes = { crumbs: PropTypes.array, title: PropTypes.node.isRequired, children: PropTypes.node, actions: PropTypes.node };
