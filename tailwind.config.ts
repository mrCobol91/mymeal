import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './src/**/*.{ts,tsx}'],
  theme: {
    screens: {
      xs: '380px',
      sm: '640px',
      md: '768px',
      lg: '1024px',
    },
    extend: {
      colors: {
        sand: {
          50: '#FBF7F0',
          100: '#F4EDE1',
          200: '#E8DAC4',
          300: '#D8C09C',
        },
        clay: {
          400: '#C8734A',
          500: '#B85C33',
          600: '#9C4A26',
        },
        zellige: {
          400: '#3FA796',
          500: '#2E8B7A',
          600: '#226B5E',
        },
        ink: {
          700: '#3B3229',
          800: '#2A231C',
          900: '#191411',
        },
      },
      fontFamily: {
        sans: ['ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      keyframes: {
        reel: {
          '0%': { transform: 'translateY(0)' },
          '100%': { transform: 'translateY(-50%)' },
        },
        pop: {
          '0%': { transform: 'scale(0.92)', opacity: '0' },
          '60%': { transform: 'scale(1.02)', opacity: '1' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
        shimmer: {
          '0%,100%': { opacity: '0.45' },
          '50%': { opacity: '1' },
        },
      },
      animation: {
        pop: 'pop 280ms cubic-bezier(.2,.8,.2,1) both',
        shimmer: 'shimmer 1.1s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};

export default config;
