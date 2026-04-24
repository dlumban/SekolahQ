import type { Config } from 'tailwindcss'

export const baseConfig: Partial<Config> = {
  theme: {
    extend: {
      colors: {
        background: '#ffffff',
        foreground: '#0f172a',
        primary: {
          DEFAULT: '#1A73E8',
          foreground: '#ffffff',
          '50':  '#eff6ff',
          '100': '#dbeafe',
          '500': '#1A73E8',
          '600': '#1557b0',
          '700': '#1048a0',
        },
        muted: {
          DEFAULT: '#f1f5f9',
          foreground: '#64748b',
        },
        border: '#e2e8f0',
        brand: {
          50: '#eff6ff',
          100: '#dbeafe',
          500: '#1A73E8',
          600: '#1557b0',
          700: '#1048a0',
        },
        success: '#16a34a',
        warning: '#d97706',
        danger:  '#dc2626',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      screens: {
        xs: '375px',
        sm: '640px',
        md: '768px',
        lg: '1024px',
        xl: '1280px',
      },
    },
  },
}
