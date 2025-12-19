/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        christmas: {
          dark: '#050103',
          pink: '#FF69B4',
          lightPink: '#FFB7C5',
        }
      },
      fontFamily: {
        serif: ['"Times New Roman"', 'serif'],
      }
    },
  },
  plugins: [],
}
