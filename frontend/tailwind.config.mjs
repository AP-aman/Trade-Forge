/** @type {import('tailwindcss').Config} */
const config = {
  content: [
    './src/app/**/*.{js,jsx,mdx}',
    './src/components/**/*.{js,jsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        terminal: {
          bg: '#070a0e',
          surface: '#0e1218',
          panel: '#161b23',
          border: '#222c3c',
          muted: '#8b96a8',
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
