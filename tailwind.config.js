/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        tinta: {
          50: '#f3f6f5', 100: '#dfe8e5', 200: '#c0d2cc',
          300: '#97b3aa', 400: '#6d9186', 500: '#52766c',
          600: '#405e56', 700: '#364d47', 800: '#2e3f3b',
          900: '#293633', 950: '#141e1b',
        },
        papel: '#faf8f4',
        ambar: { 400: '#e8b04b', 500: '#d99a2b', 600: '#b87c1a' },
      },
      fontFamily: {
        display: ['Fraunces', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
