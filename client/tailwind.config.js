/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // New style guide colors
        romi: {
          red: '#E42535',
          black: '#1B1B1B',
          dark: '#2D2D2D',
          gray: '#888888',
        },
        // Theme-aware colors using CSS variables (rgb format for opacity support)
        roblox: {
          black: '#000000',
          dark: 'rgb(var(--theme-bg-dark-rgb) / <alpha-value>)',
          darker: 'rgb(var(--theme-bg-darker-rgb) / <alpha-value>)',
          blue: 'rgb(var(--theme-primary-rgb) / <alpha-value>)',
          'blue-hover': 'rgb(var(--theme-primary-dark-rgb) / <alpha-value>)',
          green: 'rgb(var(--theme-success-rgb) / <alpha-value>)',
          yellow: 'rgb(var(--theme-warning-rgb) / <alpha-value>)',
          red: 'rgb(var(--theme-danger-rgb) / <alpha-value>)',
          gray: 'rgb(var(--theme-border-rgb) / <alpha-value>)',
          'gray-light': 'rgb(var(--theme-text-secondary-rgb) / <alpha-value>)',
        }
      },
      fontFamily: {
        sans: ['Arial', 'Rubik', 'Assistant', 'sans-serif'],
        headline: ['Impact', 'Arial Black', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
