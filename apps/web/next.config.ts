import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: [
    '@yatri/ui',
    '@yatri/config',
    '@yatri/types',
    '@yatri/utils',
    '@yatri/validation',
  ],
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
