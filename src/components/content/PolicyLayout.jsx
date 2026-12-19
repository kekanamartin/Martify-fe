import PropTypes from 'prop-types';
import { NavLink } from 'react-router-dom';
import { company } from '../../data/mockSettings';
import { cx, formatDate } from '../../utils/format';

const LINKS = [['/terms', 'Terms & Conditions'], ['/privacy', 'Privacy Policy'], ['/returns-policy', 'Returns & Refunds'], ['/delivery-policy', 'Delivery Policy']];

/**
 * Shared layout for legal and policy pages. `sections` is [{ id, title, body }]; numbers in
 * the body come from store settings so a settings change updates the page.
 */
export default function PolicyLayout({ title, intro, sections, draft = false }) {
  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-lg sm:px-xl py-2xl lg:py-3xl">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-xl lg:gap-3xl items-start">
        <aside className="lg:col-span-3 border border-border rounded-md p-lg bg-surface lg:sticky lg:top-[148px]">
          <p className="font-label text-label text-logo-slate mb-md">Legal & policies</p>
          <ul className="flex flex-col gap-xs font-navigation text-navigation">
            {LINKS.map(([to, label]) => <li key={to}><NavLink to={to} className={({ isActive }) => cx('block rounded-md px-md py-sm', isActive ? 'bg-muted text-primary' : 'text-on-surface hover:bg-muted')}>{label}</NavLink></li>)}
          </ul>
          <p className="font-label text-label text-logo-slate mt-lg mb-xs">On this page</p>
          <ul className="flex flex-col gap-xs font-body text-body-sm">
            {sections.map((s) => <li key={s.id}><a href={`#${s.id}`} className="text-logo-slate hover:text-primary">{s.title}</a></li>)}
          </ul>
        </aside>
        <article className="lg:col-span-9 max-w-prose space-y-xl">
          <header className="space-y-sm">
            <h1 className="font-display text-hero-display-mobile sm:text-section-display text-on-surface">{title}</h1>
            <p className="font-label text-label text-logo-slate">Last updated {formatDate(company.policiesUpdated)} · {company.legalName}</p>
            {draft && <p className="rounded-md bg-muted px-md py-sm font-body text-body-sm text-logo-slate">Draft for Martify's review. Items marked [to be confirmed] are still awaited.</p>}
            {intro && <p className="font-body text-body text-logo-slate text-pretty">{intro}</p>}
          </header>
          {sections.map((s, i) => (
            <section key={s.id} id={s.id} className="scroll-mt-[160px] space-y-sm stagger-item" style={{ '--i': i }}>
              <h2 className="font-title text-title-md text-on-surface">{i + 1}. {s.title}</h2>
              <div className="font-body text-body text-on-surface space-y-sm [&_ul]:list-disc [&_ul]:pl-lg [&_ul]:space-y-xs text-pretty">{s.body}</div>
            </section>
          ))}
        </article>
      </div>
    </main>
  );
}

PolicyLayout.propTypes = {
  title: PropTypes.string.isRequired,
  intro: PropTypes.node,
  sections: PropTypes.arrayOf(PropTypes.shape({ id: PropTypes.string, title: PropTypes.string, body: PropTypes.node })).isRequired,
  draft: PropTypes.bool,
};
