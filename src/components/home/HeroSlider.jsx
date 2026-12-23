import { useCallback, useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { Link } from 'react-router-dom';
import Icon from '../ui/Icon';
import { ACCENT_CLASS } from '../../data/homeTheme';
import { cx } from '../../utils/format';

const FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';

/** True when the visitor asked the system for less motion. Updates live. */
function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(() => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!mq) return undefined;
    const on = () => setReduced(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return reduced;
}

/**
 * Home page banner slider (carousel). Data-driven: see HERO_SLIDES in src/data/homeTheme.js.
 * - All slides sit in the same grid cell, so the height is the tallest slide and nothing jumps when slides change.
 * - Auto-advances every `intervalMs`; paused on hover, while focus is inside, after the visitor presses Pause, and never
 *   when the visitor prefers reduced motion (then slides also change without animation).
 * - Previous / next buttons, dots, swipe on touch screens, left/right arrow keys when the slider has focus.
 */
export default function HeroSlider({ slides, intervalMs = 6000, ariaLabel = 'Featured offers' }) {
  const count = slides.length;
  const [index, setIndex] = useState(0);
  const [hover, setHover] = useState(false);
  const [focusIn, setFocusIn] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const reduced = usePrefersReducedMotion();
  const touchX = useRef(null);

  const go = useCallback((i) => setIndex(((i % count) + count) % count), [count]);
  const autoplay = !reduced && !userPaused && !hover && !focusIn && count > 1;

  useEffect(() => {
    if (!autoplay) return undefined;
    const t = setTimeout(() => setIndex((i) => (i + 1) % count), intervalMs);
    return () => clearTimeout(t);
  }, [autoplay, index, count, intervalMs]);

  const onKeyDown = (e) => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(index - 1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); go(index + 1); }
  };
  const onTouchStart = (e) => { touchX.current = e.touches[0].clientX; };
  const onTouchEnd = (e) => {
    if (touchX.current == null) return;
    const dx = e.changedTouches[0].clientX - touchX.current;
    touchX.current = null;
    if (Math.abs(dx) > 45) go(index + (dx < 0 ? 1 : -1));
  };

  if (!count) return null;
  return (
    <section
      role="region"
      aria-roledescription="carousel"
      aria-label={ariaLabel}
      className="relative overflow-hidden rounded-xl shadow-card animate-rise-in"
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onFocus={() => setFocusIn(true)}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setFocusIn(false); }}
      onKeyDown={onKeyDown}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      <div className="grid" aria-live={autoplay ? 'off' : 'polite'}>
        {slides.map((s, i) => {
          const active = i === index;
          const dark = s.tone === 'dark';
          return (
            <div
              key={s.id}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${count}`}
              aria-hidden={!active}
              inert={!active}
              className={cx(
                'col-start-1 row-start-1 relative min-h-[300px] sm:min-h-[340px] lg:min-h-[400px]',
                s.bg, ACCENT_CLASS[s.accent], dark ? 'text-on-primary' : 'text-secondary',
                reduced ? '' : 'transition-opacity duration-500',
                active ? 'opacity-100 z-[1]' : 'opacity-0 pointer-events-none',
              )}
            >
              <span aria-hidden="true" className="absolute -right-16 -top-16 w-64 h-64 rounded-full bg-white/20 blur-2xl" />
              <span aria-hidden="true" className="absolute right-1/3 -bottom-20 w-56 h-56 rounded-full bg-acc/30 blur-2xl" />
              <div className="relative grid h-full grid-cols-1 sm:grid-cols-2 items-center gap-lg px-xl sm:px-20 lg:px-24 pt-xl pb-[72px] sm:py-2xl">
                <div className="flex flex-col items-start gap-md">
                  <span className="rounded-full bg-acc px-md py-xs font-label text-label text-secondary">{s.label}</span>
                  <h2 className="font-display text-hero-display-mobile sm:text-hero-display text-balance">{s.title}</h2>
                  <p className="font-body text-body text-pretty max-w-md">{s.text}</p>
                  <Link
                    to={s.cta.to}
                    className={cx(
                      'inline-flex items-center gap-sm rounded-full px-xl py-md font-navigation text-navigation shadow-soft transition-colors duration-state-change',
                      dark ? 'bg-deal text-deal-ink hover:bg-white' : 'bg-secondary text-on-secondary hover:bg-primary',
                      'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2', dark ? 'focus-visible:outline-white' : 'focus-visible:outline-secondary',
                    )}
                  >
                    {s.cta.label}<Icon name="arrow_forward" className="text-body" />
                  </Link>
                </div>
                <div className="relative hidden sm:flex items-center justify-center h-full min-h-[200px]" aria-hidden="true">
                  {s.image ? (
                    <img src={s.image} alt="" loading={i === 0 ? 'eager' : 'lazy'} width="520" height="360" className="h-[240px] lg:h-[300px] w-full max-w-[420px] rounded-xl object-cover border-4 border-white shadow-lift" />
                  ) : (
                    <span className="flex h-[240px] lg:h-[300px] w-full max-w-[420px] items-center justify-center rounded-xl bg-white/35 border-4 border-white shadow-lift">
                      <Icon name={s.icon} className="text-[140px] text-secondary/60" />
                    </span>
                  )}
                  {s.badge && (
                    <span className="absolute right-0 top-2 flex h-24 w-24 -rotate-6 items-center justify-center rounded-full bg-tertiary px-sm text-center font-title text-body-sm leading-tight text-white shadow-lift">{s.badge}</span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {count > 1 && (
        <>
          <button type="button" aria-label="Previous slide" onClick={() => go(index - 1)} className={cx('absolute left-sm sm:left-md top-1/2 -translate-y-1/2 z-10 hidden sm:flex h-11 w-11 items-center justify-center rounded-full bg-white text-secondary shadow-card hover:bg-muted', FOCUS)}>
            <Icon name="chevron_left" />
          </button>
          <button type="button" aria-label="Next slide" onClick={() => go(index + 1)} className={cx('absolute right-sm sm:right-md top-1/2 -translate-y-1/2 z-10 hidden sm:flex h-11 w-11 items-center justify-center rounded-full bg-white text-secondary shadow-card hover:bg-muted', FOCUS)}>
            <Icon name="chevron_right" />
          </button>
          <div className="absolute bottom-md left-1/2 -translate-x-1/2 z-10 flex items-center gap-xs rounded-full bg-white px-sm py-xs shadow-card">
            <button type="button" aria-label="Previous slide" onClick={() => go(index - 1)} className={cx('sm:hidden flex h-9 w-9 items-center justify-center rounded-full text-secondary', FOCUS)}><Icon name="chevron_left" /></button>
            {slides.map((s, i) => (
              <button
                key={s.id}
                type="button"
                aria-label={`Go to slide ${i + 1}: ${s.label}`}
                aria-current={i === index ? 'true' : undefined}
                onClick={() => go(i)}
                className={cx('flex h-9 w-6 items-center justify-center rounded-full', FOCUS)}
              >
                <span className={cx('block h-2.5 rounded-full transition-all duration-state-change', i === index ? 'w-6 bg-primary' : 'w-2.5 bg-secondary/40')} />
              </button>
            ))}
            {!reduced && (
              <button type="button" aria-label={userPaused ? 'Start automatic sliding' : 'Pause automatic sliding'} onClick={() => setUserPaused((v) => !v)} className={cx('ml-xs flex h-9 w-9 items-center justify-center rounded-full text-secondary', FOCUS)}>
                <Icon name={userPaused ? 'play_arrow' : 'pause'} />
              </button>
            )}
            <button type="button" aria-label="Next slide" onClick={() => go(index + 1)} className={cx('sm:hidden flex h-9 w-9 items-center justify-center rounded-full text-secondary', FOCUS)}><Icon name="chevron_right" /></button>
          </div>
        </>
      )}
    </section>
  );
}

HeroSlider.propTypes = {
  slides: PropTypes.arrayOf(PropTypes.shape({
    id: PropTypes.string.isRequired,
    label: PropTypes.string,
    title: PropTypes.string.isRequired,
    text: PropTypes.string,
    cta: PropTypes.shape({ label: PropTypes.string, to: PropTypes.string }).isRequired,
    badge: PropTypes.string,
    image: PropTypes.string,
    icon: PropTypes.string,
    bg: PropTypes.string,
    tone: PropTypes.oneOf(['dark', 'light']),
    accent: PropTypes.string,
  })).isRequired,
  intervalMs: PropTypes.number,
  ariaLabel: PropTypes.string,
};
