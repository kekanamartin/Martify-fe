/**
 * Martify Tailwind theme.
 * Tokens are copied from the Stitch design system ("Martify — Design System")
 * and DESIGN.md in the repo root. Do not add ad-hoc colours here: extend
 * DESIGN.md first so design and code stay in step.
 *
 * @type {import('tailwindcss').Config}
 */
import forms from '@tailwindcss/forms';
import containerQueries from '@tailwindcss/container-queries';

export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        primary: '#001E8C',
        'on-primary': '#FFFFFF',
        secondary: '#0B132B',
        'on-secondary': '#FFFFFF',
        tertiary: '#DF060A',
        'on-tertiary': '#FFFFFF',
        neutral: '#FFFFFF',
        surface: '#FFFFFF',
        'on-surface': '#0B132B',
        error: '#B91C1C',
        'on-error': '#FFFFFF',
        border: '#E5E7EB',
        muted: '#E8ECF7',
        'on-muted': '#0B132B',
        'logo-royal': '#001E8C',
        'logo-crimson': '#DF060A',
        'logo-slate': '#4B5563',
        // Functional status colour (not in Stitch tokens; used sparingly for "success" states).
        success: '#047857',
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
