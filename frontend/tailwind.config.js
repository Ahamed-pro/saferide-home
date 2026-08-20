/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // Deep indigo night sky — the app's base, not generic near-black
        night: {
          950: '#0a0d20',
          900: '#111530',
          850: '#141a3d',
          800: '#1b2150',
          700: '#262d63',
        },
        // "Taxi lantern" amber — primary brand accent, used deliberately (not everywhere)
        safe: {
          300: '#f7c874',
          400: '#f0a63a',
          500: '#e5901c',
          600: '#c77613',
        },
        // Confirmed / success states — kept distinct from the brand accent
        teal: {
          400: '#4fd1c5',
          500: '#2dbdae',
        },
        // Emergency only — never used decoratively
        alert: {
          500: '#ff5470',
          600: '#e6395a',
        },
        // Warm paper tone for the ticket-stub signature element
        paper: {
          100: '#faf6ec',
          200: '#f0e9d6',
        },
        muted: '#9aa1c4',
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui'],
        display: ['"Space Grotesk"', 'ui-sans-serif', 'system-ui'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'monospace'],
      },
      backgroundImage: {
        'night-grid': "radial-gradient(circle at 1px 1px, rgba(240,166,58,0.08) 1px, transparent 0)",
      },
    },
  },
  plugins: [],
};
