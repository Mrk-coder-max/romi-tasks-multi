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
        // Keep legacy colors for backwards compatibility
        roblox: {
          black: '#000000',
          dark: '#1A1A1A',
          darker: '#121212',
          blue: '#0066FF',
          'blue-hover': '#0052CC',
          green: '#00D26A',
          yellow: '#FFB800',
          red: '#FF4444',
          gray: '#393939',
          'gray-light': '#5C5C5C',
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
