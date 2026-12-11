/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        mg: {
          bg: 'var(--mg-bg)',
          surface: 'var(--mg-surface)',
          'surface-2': 'var(--mg-surface-secondary)',
          card: 'var(--mg-card)',
          text: 'var(--mg-text)',
          'text-2': 'var(--mg-text-secondary)',
          muted: 'var(--mg-muted)',
          border: 'var(--mg-border)',
          navy: '#0B1F4D',
          cyan: '#22C3E6',
          success: '#10B981',
          warning: '#F59E0B',
          danger: '#EF4444',
          info: '#3B82F6',
        },
        primary: {
          DEFAULT: 'var(--mg-btn-bg)',
          50: '#F4F6FB',
          100: '#E9E8E4',
          200: '#D6D5D0',
          300: '#9AA7C7',
          400: '#8A8A85',
          500: '#52524E',
          600: '#262626',
          700: '#111111',
          800: '#0F1F4D',
          900: '#0A1128',
        },
        accent: {
          DEFAULT: 'var(--mg-accent)',
          light: '#22C3E6',
          navy: '#0B1F4D',
        },
        glass: 'var(--mg-text)',
        'glass-dim': 'var(--mg-muted)',
        highlight: 'var(--mg-text)',
      },
      fontFamily: {
        heading: ['Manrope', 'Plus Jakarta Sans', 'sans-serif'],
        sora: ['Manrope', 'Plus Jakarta Sans', 'sans-serif'],
        grotesk: ['Plus Jakarta Sans', 'Manrope', 'sans-serif'],
        inter: ['Inter', 'sans-serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        shell: '28px',
        card: '22px',
        glass: '22px',
        pill: '9999px',
        '4xl': '28px',
      },
      boxShadow: {
        card: 'var(--mg-shadow-card)',
        'card-hover': 'var(--mg-shadow-card-hover)',
        shell: 'var(--mg-shadow-shell)',
        'cyan-glow': '0 10px 32px rgba(34, 195, 230, 0.22)',
        glass: 'var(--mg-shadow-card)',
        'glass-lg': 'var(--mg-shadow-card-hover)',
      },
      animation: {
        'marquee': 'marquee 28s linear infinite',
        'fade-in': 'fadeIn 0.4s ease-out',
        'slide-up': 'slideUp 0.5s ease-out',
      },
      keyframes: {
        marquee: {
          '0%': { transform: 'translateX(0%)' },
          '100%': { transform: 'translateX(-50%)' },
        },
        fadeIn: {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
        slideUp: {
          from: { transform: 'translateY(12px)', opacity: '0' },
          to: { transform: 'translateY(0)', opacity: '1' },
        },
      },
    },
  },
  plugins: [],
}
