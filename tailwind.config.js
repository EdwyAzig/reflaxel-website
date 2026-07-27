/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx,css}'],
  darkMode: ['class', '.theme-dark'],
  theme: {
    extend: {
      colors: {
        flexius: {
          green: '#22c55e',
          cyan: '#06b6d4',
          blue: '#3b82f6',
          purple: '#7c3aed',
          dark: '#030712',
          surface: '#0f172a',
          elevated: '#1e293b',
        },
        brand: {
          primary: '#3b82f6',
          dark: '#2563eb',
          secondary: '#6366f1',
          teal: '#14b8a6',
          sidebar: '#0f1523',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      borderRadius: {
        card: '16px',
      },
      boxShadow: {
        glow: '0 0 24px rgba(34,197,94,0.3)',
        'glow-purple': '0 0 24px rgba(124,58,237,0.3)',
        'glow-blue': '0 0 20px rgba(59,130,246,0.35)',
        card: '0 4px 16px rgba(0,0,0,0.08), 0 2px 6px rgba(0,0,0,0.05)',
        'card-dark': '0 4px 24px rgba(0,0,0,0.4)',
      },
      backgroundImage: {
        'flexius-gradient': 'linear-gradient(135deg, #22c55e 0%, #06b6d4 40%, #3b82f6 70%, #7c3aed 100%)',
        'flexius-gradient-subtle': 'linear-gradient(135deg, rgba(34,197,94,0.15) 0%, rgba(6,182,212,0.1) 40%, rgba(124,58,237,0.15) 100%)',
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
};
