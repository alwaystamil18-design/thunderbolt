/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        canvas: '#FAFAF9',
        surface: '#FFFFFF',
        border: '#E7E5E4',
        ink: '#1C1917',
        muted: '#57534E',
        accent: '#1E3A8A',
        'accent-hover': '#172E6E',
        'status-green': '#15803D',
        'status-green-bg': '#DCFCE7',
        'status-amber': '#B45309',
        'status-amber-bg': '#FEF3C7',
        'status-red': '#B91C1C',
        'status-red-bg': '#FEE2E2',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
        serif: ['"Source Serif 4"', 'Georgia', 'Cambria', 'Times New Roman', 'serif'],
      },
      fontSize: {
        sm: ['14px', { lineHeight: '20px' }],
        base: ['16px', { lineHeight: '24px' }],
        xl: ['20px', { lineHeight: '28px' }],
        '3xl': ['30px', { lineHeight: '38px' }],
        '5xl': ['48px', { lineHeight: '56px' }],
      },
      borderRadius: {
        DEFAULT: '8px',
        lg: '8px',
      },
    },
  },
  plugins: [],
};
