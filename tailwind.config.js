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
        primary: {
          DEFAULT: '#323232',
          50: '#F5F2F0',
          100: '#EAE4DF',
          200: '#DDD0C8',
          300: '#B8ACA5',
          400: '#78716C',
          500: '#525252',
          600: '#3D3D3D',
          700: '#323232',
          800: '#262626',
          900: '#1A1A1A',
        },
        secondary: {
          DEFAULT: '#DDD0C8',
          light: '#EAE2DC',
          dark: '#C5B6AC',
        },
        accent: {
          DEFAULT: '#4A4A4A',
          light: '#666666',
        },
        glass: '#323232',
        'glass-dim': '#5C5753',
        highlight: '#1F1F1F',
      },
      fontFamily: {
        sora: ['Sora', 'sans-serif'],
        grotesk: ['Space Grotesk', 'sans-serif'],
        inter: ['Inter', 'sans-serif'],
      },
      backdropBlur: {
        glass: '30px',
        sm: '8px',
        md: '12px',
        lg: '20px',
        xl: '30px',
        '2xl': '40px',
        '3xl': '60px',
      },
      borderRadius: {
        glass: '24px',
        '4xl': '32px',
        '5xl': '40px',
      },
      boxShadow: {
        glass: '0 8px 30px 0 rgba(50, 50, 50, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.45)',
        'glass-lg': '0 20px 50px 0 rgba(50, 50, 50, 0.14), inset 0 1px 0 rgba(255, 255, 255, 0.5)',
        glow: '0 8px 28px rgba(50, 50, 50, 0.16)',
        'glow-sm': '0 4px 14px rgba(50, 50, 50, 0.12)',
        'glow-lg': '0 16px 48px rgba(50, 50, 50, 0.22)',
        'inner-glow': 'inset 0 0 24px rgba(50, 50, 50, 0.06)',
      },
      animation: {
        'float': 'float 6s ease-in-out infinite',
        'float-delay': 'float 8s ease-in-out infinite 2s',
        'pulse-glow': 'pulseGlow 3s ease-in-out infinite',
        'aurora': 'aurora 15s ease-in-out infinite',
        'blob': 'blob 10s ease-in-out infinite',
        'gradient-shift': 'gradientShift 8s ease infinite',
        'slide-up': 'slideUp 0.6s ease-out',
        'fade-in': 'fadeIn 0.5s ease-out',
        'scale-in': 'scaleIn 0.4s ease-out',
        'spin-slow': 'spin 20s linear infinite',
        'bounce-slow': 'bounce 3s ease-in-out infinite',
        'marquee': 'marquee 25s linear infinite',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-20px)' },
        },
        pulseGlow: {
          '0%, 100%': { boxShadow: '0 4px 20px rgba(50, 50, 50, 0.12)' },
          '50%': { boxShadow: '0 8px 32px rgba(50, 50, 50, 0.24), 0 0 0 4px rgba(50, 50, 50, 0.08)' },
        },
        aurora: {
          '0%': { transform: 'translate(0%, 0%) scale(1)', opacity: '0.5' },
          '33%': { transform: 'translate(30%, -20%) scale(1.2)', opacity: '0.7' },
          '66%': { transform: 'translate(-20%, 20%) scale(0.9)', opacity: '0.4' },
          '100%': { transform: 'translate(0%, 0%) scale(1)', opacity: '0.5' },
        },
        blob: {
          '0%, 100%': { borderRadius: '60% 40% 30% 70% / 60% 30% 70% 40%' },
          '25%': { borderRadius: '30% 60% 70% 40% / 50% 60% 30% 60%' },
          '50%': { borderRadius: '50% 60% 30% 60% / 40% 30% 70% 50%' },
          '75%': { borderRadius: '60% 40% 60% 30% / 30% 70% 40% 60%' },
        },
        gradientShift: {
          '0%, 100%': { backgroundPosition: '0% 50%' },
          '50%': { backgroundPosition: '100% 50%' },
        },
        slideUp: {
          from: { transform: 'translateY(30px)', opacity: '0' },
          to: { transform: 'translateY(0)', opacity: '1' },
        },
        fadeIn: {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
        scaleIn: {
          from: { transform: 'scale(0.9)', opacity: '0' },
          to: { transform: 'scale(1)', opacity: '1' },
        },
        marquee: {
          '0%': { transform: 'translateX(0%)' },
          '100%': { transform: 'translateX(-50%)' },
        },
      },
      backgroundImage: {
        'mesh-gradient': 'radial-gradient(ellipse at 20% 50%, rgba(221, 208, 200, 0.9) 0%, transparent 50%), radial-gradient(ellipse at 80% 50%, rgba(50, 50, 50, 0.08) 0%, transparent 50%), radial-gradient(ellipse at 50% 20%, rgba(234, 226, 220, 0.8) 0%, transparent 50%)',
        'glass-gradient': 'linear-gradient(135deg, rgba(255, 255, 255, 0.45) 0%, rgba(221, 208, 200, 0.25) 100%)',
        'border-gradient': 'linear-gradient(135deg, rgba(50, 50, 50, 0.22), rgba(50, 50, 50, 0.06))',
      },
    },
  },
  plugins: [],
}
