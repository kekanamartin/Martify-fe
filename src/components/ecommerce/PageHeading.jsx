import PropTypes from 'prop-types';
import Breadcrumbs from '../ui/Breadcrumbs';

/** Breadcrumbs + serif page title + description, with a bottom rule (Stitch shop header). */
export default function PageHeading({ crumbs, title, children, actions }) {
  return (
    <div className="flex flex-col md:flex-row md:items-end justify-between gap-lg pb-xl border-b border-border mb-xl lg:mb-2xl">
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
