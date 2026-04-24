import type { Config } from 'tailwindcss'
import { baseConfig } from '@sekolahq/config/tailwind/base'

const config: Config = {
  ...baseConfig,
  content: [
    './src/**/*.{ts,tsx}',
    '../../packages/ui-web/src/**/*.{ts,tsx}',
  ],
  theme: {
    ...baseConfig.theme,
    extend: {
      ...baseConfig.theme?.extend,
      colors: {
        ...baseConfig.theme?.extend?.colors,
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
        input: '#e2e8f0',
        ring: '#1A73E8',
        success: '#16a34a',
        warning: '#d97706',
        danger:  '#dc2626',
      },
    },
  },
}

export default config
