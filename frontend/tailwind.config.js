/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'ui-sans-serif', 'system-ui', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      colors: {
        /* green-tinted neutral — replaces grey (slate) across the whole UI */
        pine: {
          50: '#f3f8f4', 100: '#e6f0e9', 200: '#cde3d4', 300: '#a3c9ae',
          400: '#72a883', 500: '#4f8a63', 600: '#3c6f4f', 700: '#2f5940',
          800: '#264734', 900: '#0e2417',
        },
        brand: {
          50: '#f0fdf4', 100: '#dcfce7', 200: '#bbf7d0', 300: '#86efac',
          400: '#4ade80', 500: '#22c55e', 600: '#16a34a', 700: '#15803d',
          800: '#166534', 900: '#14532d',
        },
      },
      boxShadow: { soft: '0 8px 30px rgba(22,163,74,0.08)', glow: '0 0 0 3px rgba(34,197,94,0.25)' },
    },
  },
  plugins: [],
}
