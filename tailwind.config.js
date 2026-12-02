/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: '#102A43',
        royal: '#2563EB',
        teal: '#0D9488',
        amber: '#F59E0B',
        red: '#DC2626',
      }
    },
  },
  plugins: [],
}