/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        space: {
          950: '#04070D',
          900: '#080E1A',
          850: '#0B1220',
          card: 'rgba(13, 19, 31, 0.72)',
          drawer: 'rgba(9, 14, 24, 0.82)',
        },
        orbital: {
          emerald: '#34D399',
          emeraldDeep: '#10B981',
          sky: '#38BDF8',
        },
        risk: {
          low: '#10B981',
          moderate: '#FBBF24',
          high: '#F97316',
          critical: '#EF4444',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
    },
  },
  plugins: [],
};
