import type { AppSettings } from '../components/ControlPanel';

export type PerformanceTier = 'low' | 'medium' | 'high' | 'ultra';

/**
 * Safely sniffs hardware concurrency and device memory.
 * Falls back to conservative defaults if the browser restricts access.
 */
export function detectPerformanceTier(): PerformanceTier {
  // Check for mobile devices via User Agent
  const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
    typeof navigator !== 'undefined' ? navigator.userAgent : ''
  );
  if (isMobile) return 'low';

  // Some browsers do not expose these for fingerprinting reasons
  const nav = typeof navigator !== 'undefined' ? navigator : {} as any;
  const memory = nav.deviceMemory || 4; // default to 4GB if unknown
  const cores = nav.hardwareConcurrency || 4; // default to 4 cores if unknown

  if (memory < 4 || cores <= 2) return 'low';
  if (memory <= 8 || cores <= 4) return 'medium';
  if (memory <= 16 || cores <= 8) return 'high';
  return 'ultra';
}

/**
 * Returns preset overrides for a given tier.
 */
export function getPresetSettings(tier: PerformanceTier): Partial<AppSettings> {
  switch (tier) {
    case 'low':
      return {
        particleCount: 15000,
        particleSize: 3.0,
        glowIntensity: 0.2,
      };
    case 'medium':
      return {
        particleCount: 30000,
        particleSize: 2.5,
        glowIntensity: 0.3,
      };
    case 'ultra':
      return {
        particleCount: 100000,
        particleSize: 1.5,
        glowIntensity: 0.6,
      };
    case 'high':
    default:
      return {
        particleCount: 50000,
        particleSize: 2.0,
        glowIntensity: 0.4,
      };
  }
}
