import PropTypes from 'prop-types';
import { cx } from '../../utils/format';

/**
 * Full-bleed coloured banner used at the top of Today's Deals (royal cobalt),
 * One Day Only (midnight navy) and similar pages in the Stitch designs.
 */
export default function PromoHero({ tone = 'primary', eyebrow, title, children, aside }) {
  const bg = tone === 'secondary' ? 'bg-secondary text-on-secondary' : tone === 'muted' ? 'bg-muted text-on-muted' : 'bg-primary text-on-primary';
  const onDark = tone !== 'muted';
  return (
    <section className={cx('w-full py-2xl', bg)}>
      <div className="max-w-7xl mx-auto px-lg sm:px-xl flex flex-col lg:flex-row lg:items-center justify-between gap-xl animate-rise-in">
        <div>
          {eyebrow && <span className={cx('inline-flex items-center rounded-full px-md py-xs font-label text-label mb-md', onDark ? 'bg-tertiary text-on-tertiary' : 'bg-surface text-primary')}>{eyebrow}</span>}
          <h1 className="font-display text-hero-display-mobile sm:text-hero-display mb-sm">{title}</h1>
          {children && <div className={cx('font-body text-body max-w-xl', onDark ? 'opacity-90' : 'text-logo-slate')}>{children}</div>}
        </div>
        {aside && <div className="shrink-0">{aside}</div>}
      </div>
    </section>
  );
}

PromoHero.propTypes = {
  tone: PropTypes.oneOf(['primary', 'secondary', 'muted']),
  eyebrow: PropTypes.node,
  title: PropTypes.node.isRequired,
  children: PropTypes.node,
  aside: PropTypes.node,
};
