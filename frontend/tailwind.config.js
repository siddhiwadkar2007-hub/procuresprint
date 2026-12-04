/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: '#102B4E',
          light: '#1A3E6C',
          dark: '#0A1E38',
        },
        teal: {
          DEFAULT: '#16A6A0',
          light: '#1FC4BD',
          dark: '#11837E',
        },
        surface: '#F2F5F9',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['Poppins', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 3px 0 rgba(16, 43, 78, 0.06), 0 1px 2px -1px rgba(16, 43, 78, 0.04)',
        elevated: '0 8px 24px -4px rgba(16, 43, 78, 0.08)',
      },
    },
  },
  plugins: [],
};
