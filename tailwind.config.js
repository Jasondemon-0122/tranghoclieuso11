/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        paper: "#F7F3E8",      // Nền giấy cổ giống Google Sites
        crimson: "#8B1A1A",    // Đỏ đô chuẩn thanh Header Google Sites
        navy: "#0F2942",       // Xanh mực đậm của chữ Lobster và Logo
        gold: "#C89D3C",       // Vàng đồng trên Logo
      },
      fontFamily: {
        serif: ["'Playfair Display'", "serif"],
        montserrat: ["'Montserrat'", "sans-serif"],
        lobster: ["'Lobster'", "cursive"],
        charm: ["'Charm'", "cursive"],
        cinzel: ["'Cinzel'", "serif"],
        merriweather: ["'Merriweather'", "serif"],
        sans: ["'Be Vietnam Pro'", "sans-serif"],
      },
      transitionTimingFunction: {
        'gentle': 'cubic-bezier(0.16, 1, 0.3, 1)',      // Apple / Fluid spring deceleration
        'spring': 'cubic-bezier(0.34, 1.56, 0.64, 1)',   // Bouncy spring for buttons & badges
        'cinematic': 'cubic-bezier(0.22, 1, 0.36, 1)',  // Smooth documentary ease
      },
      animation: {
        // Page & Tab Transitions (Tailwind Design System)
        'page-enter': 'page-fade-scale 0.45s cubic-bezier(0.16, 1, 0.3, 1) both',
        'slide-up': 'slide-in-up 0.5s cubic-bezier(0.16, 1, 0.3, 1) both',
        'slide-down': 'slide-in-down 0.4s cubic-bezier(0.16, 1, 0.3, 1) both',
        'slide-right': 'slide-in-right 0.4s cubic-bezier(0.16, 1, 0.3, 1) both',
        'slide-left': 'slide-in-left 0.4s cubic-bezier(0.16, 1, 0.3, 1) both',
        'scale-in': 'scale-in 0.28s cubic-bezier(0.16, 1, 0.3, 1) both',
        'fade-in': 'fade-in 0.3s ease-out both',
        'hero-reveal': 'hero-zoom 1.2s cubic-bezier(0.16, 1, 0.3, 1) both',
        'stamp': 'stamp-pop 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) both',
        'float': 'float 3.5s ease-in-out infinite',
        'float-slow': 'float-slow 5.5s ease-in-out infinite',
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'pulse-glow': 'pulse-glow 2.5s ease-in-out infinite',
        'shimmer': 'shimmer 2.5s linear infinite',
      },
      keyframes: {
        'page-fade-scale': {
          '0%': { opacity: '0', transform: 'scale(0.985) translateY(10px)' },
          '100%': { opacity: '1', transform: 'scale(1) translateY(0)' },
        },
        'slide-in-up': {
          '0%': { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'slide-in-down': {
          '0%': { opacity: '0', transform: 'translateY(-20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'slide-in-right': {
          '0%': { opacity: '0', transform: 'translateX(24px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        'slide-in-left': {
          '0%': { opacity: '0', transform: 'translateX(-24px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        'scale-in': {
          '0%': { opacity: '0', transform: 'scale(0.95)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'hero-zoom': {
          '0%': { transform: 'scale(1.06)' },
          '100%': { transform: 'scale(1)' },
        },
        'stamp-pop': {
          '0%': { opacity: '0', transform: 'scale(1.5) rotate(-10deg)' },
          '60%': { opacity: '1', transform: 'scale(0.95) rotate(2deg)' },
          '100%': { opacity: '1', transform: 'scale(1) rotate(0deg)' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-6px)' },
        },
        'float-slow': {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-12px)' },
        },
        'pulse-glow': {
          '0%, 100%': { boxShadow: '0 0 15px rgba(200, 157, 60, 0.25)' },
          '50%': { boxShadow: '0 0 32px rgba(200, 157, 60, 0.65)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        }
      }
    },
  },
  plugins: [],
}