/** @type {import('tailwindcss').Config} */
module.exports = {
  // Scan the UI files for utility classes used in HTML and JS.
  content: ['./public/**/*.{html,js}'],
  theme: {
    extend: {
      colors: {
        // TrailHelp SG brand palette (from the action plan).
        forest: '#1E5B3A',
        accent: '#F2872B',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
