import type { Config } from 'tailwindcss';
import { yatriTailwindPreset } from '@yatri/ui/tailwind-preset';

const config: Config = {
  presets: [yatriTailwindPreset as Partial<Config>],
  content: ['./src/**/*.{ts,tsx}', '../../packages/ui/src/**/*.{ts,tsx}'],
  plugins: [],
};

export default config;
