/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./public/index.html",
    "./public/scripts/**/*.js",
    "./hosting/app/**/*.{ts,tsx}",
    "./src/input.css"
  ],
  theme: {
    extend: {},
  },
  plugins: [],
}