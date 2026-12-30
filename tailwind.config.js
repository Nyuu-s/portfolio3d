import scrollbarHide from "tailwind-scrollbar-hide"
/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.js"],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily:{
        raleway: ["RALEWAY", "sans-serif"]
      },
      backgroundColor: {
        'main-bg': '#FAFBFB',
        'main-dark-bg': '#20232A',
        'secondary-dark-bg': '#33373E',
        'light-gray': '#F7F7F7',
        'half-transparent': 'rgba(0, 0, 0, 0.5)',
      },
      textColor:{
        'main-dark': '#20232A',
      },
    },
  },
  plugins: [
    scrollbarHide
  ],
}
