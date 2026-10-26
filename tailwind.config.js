/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx,css}'],
  darkMode: ['class', '.theme-dark'],
  theme: {
    extend: {
      colors: {
        flexius: {
          green: '#928bc9',
          cyan: '#8b7cc4',
          blue: '#6d5da8',
          purple: '#928bc9',
          lavender: '#928bc9',
          'lavender-light': '#b2abea',
          'lavender-dark': '#6d5da8',
          charcoal: '#2c2e33',
          cream: '#f8f6f0',
          dark: '#2c2e33',
          surface: '#f2f0e6',
          elevated: '#ffffff',
        },
        brand: {
          primary: '#928bc9',
          dark: '#6d5da8',
          secondary: '#8b7cc4',
          teal: '#928bc9',
          sidebar: '#2c2e33',
        },
      },
      fontFamily: {
        sans: ['Outfit', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['Fraunces', 'Georgia', 'serif'],
      },
      borderRadius: {
        card: '16px',
      },
      boxShadow: {
        glow: '0 0 24px rgba(146,139,201,0.35)',
        'glow-purple': '0 0 24px rgba(146,139,201,0.35)',
        'glow-blue': '0 0 20px rgba(109,93,168,0.35)',
        card: '0 4px 16px rgba(44,46,51,0.08), 0 2px 6px rgba(44,46,51,0.05)',
        'card-dark': '0 4px 24px rgba(0,0,0,0.4)',
      },
      backgroundImage: {
        'flexius-gradient':
          'linear-gradient(135deg, #6d5da8 0%, #8b7cc4 45%, #928bc9 75%, #b2abea 100%)',
        'flexius-gradient-subtle':
          'linear-gradient(135deg, rgba(109,93,168,0.12) 0%, rgba(146,139,201,0.1) 50%, rgba(178,171,234,0.12) 100%)',
      },
      animation: {
        'mesh-drift': 'meshDrift 20s ease-in-out infinite alternate',
        float: 'float 6s ease-in-out infinite',
        'pulse-soft': 'pulseSoft 3s ease-in-out infinite',
        shimmer: 'shimmer 3s ease-in-out infinite',
        'glow-rotate': 'glowRotate 8s linear infinite',
        'fade-up': 'fadeUp 0.6s ease-out forwards',
        'scale-in': 'scaleIn 0.5s ease-out forwards',
        marquee: 'marquee 40s linear infinite',
      },
      keyframes: {
        meshDrift: {
          '0%': { transform: 'translate(0, 0) scale(1)' },
          '100%': { transform: 'translate(30px, -20px) scale(1.05)' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        pulseSoft: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.65' },
        },
        shimmer: {
          '0%': { backgroundPosition: '200% center' },
          '100%': { backgroundPosition: '-200% center' },
        },
        glowRotate: {
          '0%': { transform: 'rotate(0deg)' },
          '100%': { transform: 'rotate(360deg)' },
        },
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(24px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        scaleIn: {
          '0%': { opacity: '0', transform: 'scale(0.95)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        marquee: {
          '0%': { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(-50%)' },
        },
      },
    },
  },
  plugins: [],
  safelist: ['bg-flexius-gradient', 'bg-flexius-gradient-subtle', 'btn-flexius-primary'],
};
