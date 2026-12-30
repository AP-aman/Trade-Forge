/** @type {import('tailwindcss').Config} */
const config = {
  content: [
    './src/app/**/*.{js,jsx,mdx}',
    './src/components/**/*.{js,jsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        emerald: {
          50: '#f3ffe8',
          100: '#e2ffc8',
          200: '#c2ff8f',
          300: '#8bff4d',
          400: '#5ef316',
          500: '#49d80c',
          600: '#36b505',
          700: '#258204',
          800: '#1b5e05',
          900: '#133d06',
          950: '#071c02',
        },
        terminal: {
          bg: '#08090a',
          surface: '#121315',
          panel: '#181a1d',
          border: '#26282b',
          muted: '#9ca3af',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
    },
  },
  plugins: [],
};

export default config;
