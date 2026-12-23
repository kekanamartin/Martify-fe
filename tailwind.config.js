/**
 * Martify Tailwind theme.
 * Colour tokens come from the CSS variables in src/styles/index.css (documented in DESIGN.md, "Colourful theme").
 * Do not add ad-hoc colours here: add a token to index.css and DESIGN.md first so design and code stay in step.
 *
 * @type {import('tailwindcss').Config}
 */
import forms from '@tailwindcss/forms';
import containerQueries from '@tailwindcss/container-queries';

const rgbVar = (name) => `rgb(var(--c-${name}) / <alpha-value>)`;
/** Accent colours for tiles, promo cards and categories (values live in src/styles/index.css). */
const ACCENTS = ['orange', 'pink', 'purple', 'teal', 'yellow', 'green', 'sky', 'rose'];

export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      // Every colour reads a CSS variable defined in src/styles/index.css (:root), so the whole palette is changed in ONE place.
      // The variables hold "R G B" channels, which keeps opacity utilities such as bg-primary/10 working.
      colors: {
        ...Object.fromEntries(
          [
            'primary', 'on-primary', 'secondary', 'on-secondary', 'tertiary', 'on-tertiary', 'neutral', 'surface', 'on-surface',
            'error', 'on-error', 'border', 'muted', 'on-muted', 'logo-royal', 'logo-crimson', 'logo-slate',
            'success', 'warning', 'warning-soft', 'info', 'info-soft', 'danger-soft', 'success-soft',
            'page', 'deal', 'deal-soft', 'deal-ink',
          ].map((n) => [n, rgbVar(n)]),
        ),
        // The current accent (set by a .mf-accent-<name> class): vivid fill, deep (white text passes AA) and soft tint.
        acc: rgbVar('acc'),
        'acc-deep': rgbVar('acc-deep'),
        'acc-soft': rgbVar('acc-soft'),
        // Named accents, for places that always use one colour.
        ...Object.fromEntries(
          ACCENTS.flatMap((a) => [
            [`acc-${a}`, rgbVar(`acc-${a}`)],
            [`acc-${a}-deep`, rgbVar(`acc-${a}-deep`)],
            [`acc-${a}-soft`, rgbVar(`acc-${a}-soft`)],
          ]),
        ),
      },
      backgroundImage: {
        'grad-hero': 'var(--grad-hero)',
        'grad-brand': 'var(--grad-brand)',
        'grad-strip': 'var(--grad-strip)',
        'grad-deal': 'var(--grad-deal)',
        'grad-soft': 'var(--grad-soft)',
        'grad-promo-1': 'var(--grad-promo-1)',
        'grad-promo-2': 'var(--grad-promo-2)',
        'grad-promo-3': 'var(--grad-promo-3)',
        'grad-promo-4': 'var(--grad-promo-4)',
      },
      boxShadow: {
        card: 'var(--shadow-card)',
        lift: 'var(--shadow-lift)',
        soft: 'var(--shadow-soft)',
      },
      borderRadius: {
        sm: '4px',
        DEFAULT: '8px',
        md: '12px',
        lg: '16px',
        xl: '24px',
        full: '9999px',
      },
      spacing: {
        xs: '4px',
        sm: '8px',
        md: '12px',
        lg: '16px',
        xl: '24px',
        '2xl': '32px',
        '3xl': '48px',
        section: '64px',
      },
      fontFamily: {
        display: ['"Newsreader"', 'Georgia', 'serif'],
        title: ['"DM Sans"', 'system-ui', 'sans-serif'],
        body: ['"DM Sans"', 'system-ui', 'sans-serif'],
        navigation: ['"DM Sans"', 'system-ui', 'sans-serif'],
        label: ['"DM Sans"', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        'hero-display': ['48px', { lineHeight: '52px', letterSpacing: '-0.5px', fontWeight: '300' }],
        'hero-display-mobile': ['32px', { lineHeight: '36px', letterSpacing: '-0.25px', fontWeight: '300' }],
        'section-display': ['32px', { lineHeight: '38px', letterSpacing: '0px', fontWeight: '300' }],
        'title-md': ['18px', { lineHeight: '26px', letterSpacing: '0px', fontWeight: '500' }],
        body: ['16px', { lineHeight: '26px', letterSpacing: '0px', fontWeight: '400' }],
        'body-medium': ['16px', { lineHeight: '26px', letterSpacing: '0px', fontWeight: '500' }],
        'body-sm': ['14px', { lineHeight: '21px', letterSpacing: '0px', fontWeight: '400' }],
        navigation: ['14px', { lineHeight: '20px', letterSpacing: '0px', fontWeight: '500' }],
        label: ['12px', { lineHeight: '17px', letterSpacing: '0.25px', fontWeight: '500' }],
      },
      transitionDuration: {
        'state-change': '120ms',
        'surface-enter': '240ms',
        'surface-exit': '150ms',
      },
      transitionTimingFunction: {
        'state-change': 'ease-out',
        'surface-enter': 'cubic-bezier(0.2, 0, 0, 1)',
        'surface-exit': 'cubic-bezier(0.3, 0, 1, 1)',
      },
      maxWidth: {
        container: '75rem',
      },
    },
  },
  plugins: [forms, containerQueries],
};
