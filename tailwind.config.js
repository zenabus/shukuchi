/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{js,jsx,ts,tsx}', './src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Canonical Shukuchi Abyssal (Dark) & Glacier (Light) surfaces
        abyss: {
          DEFAULT: '#071016',
          surface: '#0E1A24',
          elevated: '#162634',
          border: '#213647',
        },
        glacier: {
          DEFAULT: '#F4F8FA',
          surface: '#FFFFFF',
          elevated: '#E8F0F5',
          border: '#D4E1EA',
        },
        // Primary & Semantic Brand Accents
        accent: {
          DEFAULT: '#22D3EE',
          light: '#0E7490',
        },
        // Legacy aliases remapped to Abyssal/Glacier for smooth phased migration
        midnight: {
          DEFAULT: '#071016',
          surface: '#0E1A24',
          elevated: '#162634',
          border: '#213647',
        },
        daylight: {
          DEFAULT: '#F4F8FA',
          surface: '#FFFFFF',
          elevated: '#E8F0F5',
          border: '#D4E1EA',
        },
        violet: {
          DEFAULT: '#22D3EE',
        },
        mint: {
          DEFAULT: '#34D399',
        },
        amber: {
          DEFAULT: '#F5B952',
        },
      },
    },
  },
  plugins: [],
};
