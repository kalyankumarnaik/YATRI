import { YATRI_BRAND } from '@yatri/config';

export const yatriTailwindPreset = {
  darkMode: ['class', '[data-theme="dark"]'],
  theme: {
    extend: {
      colors: {
        yatri: {
          bg: 'var(--yatri-bg)',
          surface: 'var(--yatri-surface)',
          elevated: 'var(--yatri-surface-elevated)',
          border: 'var(--yatri-border)',
          fg: 'var(--yatri-fg)',
          muted: 'var(--yatri-muted)',
          lime: YATRI_BRAND.colors.electricLime,
          midnight: YATRI_BRAND.colors.midnightBlack,
          violet: YATRI_BRAND.colors.violet,
          cloud: YATRI_BRAND.colors.cloudWhite,
          primary: 'var(--yatri-primary)',
          'primary-fg': 'var(--yatri-primary-fg)',
          secondary: 'var(--yatri-secondary)',
          'secondary-fg': 'var(--yatri-secondary-fg)',
          success: 'var(--yatri-success)',
          warning: 'var(--yatri-warning)',
          error: 'var(--yatri-error)',
        },
      },
      fontFamily: {
        display: ['var(--font-space-grotesk)', 'Space Grotesk', 'system-ui', 'sans-serif'],
        sans: ['var(--font-inter)', 'Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
};

export default yatriTailwindPreset;
