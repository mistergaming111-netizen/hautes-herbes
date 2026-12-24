/** Couleurs pilotées par des variables CSS (thèmes visuels). */
const v = (name) => `rgb(var(--${name}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: { DEFAULT: v('paper'), 2: v('paper-2'), 3: v('paper-3'), tint: v('paper-tint') },
        ink: { 1: v('ink-1'), 2: v('ink-2'), 3: v('ink-3'), 4: v('ink-4'), 5: v('ink-5') },
        leaf: { DEFAULT: v('leaf'), 2: v('leaf-2'), deep: v('leaf-deep'), light: v('leaf-light') },
        sun: v('sun'),
        ok: v('ok'),
        mid: v('mid'),
        ko: v('ko'),
      },
      fontFamily: {
        display: ['"Bricolage Grotesque"', 'system-ui', 'sans-serif'],
        sans: ['"Open Sans"', '"Atkinson Hyperlegible"', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
