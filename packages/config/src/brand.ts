export const YATRI_BRAND = {
  name: 'YATRI',
  tagline: 'Your Journey, Our Priority.',
  values: ['Smarter', 'Safer', 'Greener'] as const,
  colors: {
    midnightBlack: '#10151E',
    electricLime: '#C4FA45',
    violet: '#7965F5',
    cloudWhite: '#F4F7FA',
    success: '#22C55E',
    warning: '#F59E0B',
    error: '#EF4444',
    mutedText: '#94A3B8',
  },
  fonts: {
    heading: 'Space Grotesk',
    body: 'Inter',
  },
  supportEmail: 'support@yatri.mobility.local',
  nightGuardWindowHours: {
    startHourLocal: 22,
    endHourLocal: 5,
  },
  fareLockDefaults: {
    defaultTtlSeconds: 180,
    minTtlSeconds: 60,
    maxTtlSeconds: 600,
    maxSurgeMultiplierBps: 25000, // 2.50x hard cap
  },
} as const;
