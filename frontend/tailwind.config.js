/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: '#101D32',
          light: '#1A2C4A',
          dark: '#0A1322',
        },
        brand: {
          navy: '#101D32',
          orange: '#F59E0B',
          bg: '#F8FAFC',
          success: '#10B981',
          text: '#1E293B',
          muted: '#64748B',
        },
      },
      fontFamily: {
        heading: ['Poppins', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 3px 0 rgba(16, 29, 50, 0.06), 0 1px 2px -1px rgba(16, 29, 50, 0.04)',
        elevated: '0 10px 25px -5px rgba(16, 29, 50, 0.08), 0 8px 10px -6px rgba(16, 29, 50, 0.04)',
      },
    },
  },
  plugins: [],
};
