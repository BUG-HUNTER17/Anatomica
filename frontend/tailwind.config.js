/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        lab: {
          bg: '#090b0e',
          panel: '#10141a',
          surface: '#161b23',
          elevated: '#1d2430',
          border: '#252d3b',
          accent: '#38bdf8',
          teal: '#2dd4bf',
          amber: '#f59e0b',
          rose: '#f43f5e',
          text: '#e6edf6',
          muted: '#8b99ad',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
    },
  },
  plugins: [],
};
