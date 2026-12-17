/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        winter: {
          50: '#f0f7ff',
          100: '#e0effe',
          200: '#bae0fd',
          300: '#7cc8fb',
          400: '#38acf7',
          500: '#0e90e8',
          600: '#0272c6',
          700: '#035ba0',
          800: '#074d84',
          900: '#0c2340',
          950: '#08172b',
        },
        warm: {
          50: '#fff7ed',
          100: '#ffedd5',
          200: '#fed7aa',
          400: '#fb923c',
          500: '#f97316',
          600: '#ea580c',
          700: '#c2410c',
        },
      },
      boxShadow: {
        card: '0 1px 3px 0 rgba(12, 35, 64, 0.06), 0 1px 2px -1px rgba(12, 35, 64, 0.04)',
        elevated: '0 8px 24px -4px rgba(12, 35, 64, 0.10), 0 2px 6px -2px rgba(12, 35, 64, 0.05)',
      },
    },
  },
  plugins: [],
};
