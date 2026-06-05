import type { Config } from 'tailwindcss'

export default {
  content: [
    './components/**/*.{vue,ts}',
    './pages/**/*.vue',
    './app.vue',
  ],
  theme: {
    extend: {
      colors: {
        'rg-bg': '#0D0E10',
        'rg-gold': '#D4AF37',
        'rg-cyan': '#00E5FF',
      },
    },
  },
  plugins: [],
} satisfies Config
