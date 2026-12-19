import PropTypes from 'prop-types';
import PortalSidebar from '../layout/PortalSidebar';
import Breadcrumbs from '../ui/Breadcrumbs';

/**
 * Shared shell for account and portal pages: sidebar navigation (collapsible on
 * phones) plus a page header with title, description and actions.
 */
export default function PortalPage({ title, description, actions, crumbs, children, width = 'max-w-7xl' }) {
  return (
    <main className={`flex-1 ${width} w-full mx-auto px-lg sm:px-xl py-xl lg:py-2xl`}>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-xl lg:gap-2xl items-start">
        <PortalSidebar className="lg:col-span-3 bg-surface border border-border rounded-lg p-lg space-y-xl lg:sticky lg:top-[148px]" />
        <section className="lg:col-span-9 min-w-0 space-y-xl">
          <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-md pb-lg border-b border-border">
            <div className="min-w-0">
              {crumbs && <Breadcrumbs items={crumbs} />}
              <h1 className="font-display text-hero-display-mobile sm:text-section-display text-on-surface mb-xs">{title}</h1>
              {description && <p className="font-body text-body-sm text-logo-slate">{description}</p>}
            </div>
            {actions && <div className="flex flex-wrap items-center gap-sm shrink-0">{actions}</div>}
          </header>
          {children}
        </section>
      </div>
    </main>
  );
}

PortalPage.propTypes = {
  title: PropTypes.node.isRequired,
  description: PropTypes.node,
  actions: PropTypes.node,
  crumbs: PropTypes.array,
  children: PropTypes.node,
  width: PropTypes.string,
};
