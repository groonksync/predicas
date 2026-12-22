/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'Arial', 'sans-serif'],
      },
      boxShadow: {
        'sn-popover': '0 18px 44px rgba(15, 23, 42, 0.14), 0 2px 8px rgba(15, 23, 42, 0.06)',
        'sn-dialog': '0 24px 64px rgba(15, 23, 42, 0.22)',
        'sn-btn': '0 2px 8px rgba(15, 23, 42, 0.06)',
        'sn-btn-hover': '0 6px 18px rgba(22, 58, 28, 0.12)',
      },
      colors: {
        sn: {
          bg: 'var(--sn-bg)',
          surface: 'var(--sn-surface)',
          surface2: 'var(--sn-surface-2)',
          border: 'var(--sn-border)',
          borderStrong: 'var(--sn-border-strong)',
          textStrong: 'var(--sn-text-strong)',
          text: 'var(--sn-text)',
          muted: 'var(--sn-muted)',
          dim: 'var(--sn-dim)',
          forest: 'var(--sn-forest)',
          forestHover: 'var(--sn-forest-hover)',
          forestInk: 'var(--sn-forest-ink)',
          lime: 'var(--sn-lime)',
          limeStrong: 'var(--sn-lime-strong)',
          limeInk: 'var(--sn-lime-ink)',
          emerald: 'var(--sn-emerald)',
          emeraldHover: 'var(--sn-emerald-hover)',
          coral: 'var(--sn-coral)',
          amber: 'var(--sn-amber)',
        }
      }
    },
  },
  plugins: [],
}
