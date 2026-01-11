/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Ultra-dark theme colors from spec
        drowsy: {
          'bg-primary': '#050508',
          'bg-secondary': '#0a0a10',
          'surface': '#0f0f18',
          'avatar-glow': '#4a3f6b',
          'avatar-glow-alt': '#2d3a5f',
          'text-primary': '#8888a0',
          'text-secondary': '#555566',
          'accent': '#6b5b8a',
          'listening': '#4a5568',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      fontWeight: {
        light: '300',
        normal: '400',
      },
      animation: {
        'pulse-slow': 'pulse 6s ease-in-out infinite',
        'pulse-medium': 'pulse 4s ease-in-out infinite',
        'fade-in': 'fadeIn 2s ease-in-out',
        'fade-out': 'fadeOut 2s ease-in-out',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        fadeOut: {
          '0%': { opacity: '1' },
          '100%': { opacity: '0' },
        },
      },
      transitionTimingFunction: {
        'sine': 'cubic-bezier(0.37, 0, 0.63, 1)',
      },
      transitionDuration: {
        '2000': '2000ms',
        '3000': '3000ms',
        '4000': '4000ms',
        '6000': '6000ms',
      }
    },
  },
  plugins: [],
}
