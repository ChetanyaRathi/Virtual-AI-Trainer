/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
         'brand-blue': '#3b82f6',
         'dark-bg': '#111827', // Make sure 'dark-bg' is defined here
         'dark-card': '#1f2937',
         'dark-input': '#374151',
         'dark-border': '#4b5563',
         'dark-text': '#f9fafb',
         'dark-text-secondary': '#9ca3af',
      }
    },
  },
  plugins: [],
  darkMode: 'class',
}