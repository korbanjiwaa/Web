// Only allow SleepTrack destinations, never arbitrary URLs from remote payloads.
export type SleepScreen = 'bedtime' | 'wake-up' | 'home';
export function routeToMissionScreen(data: unknown): '/' | '/bedtime' | '/wake-up' {
  if (typeof data !== 'object' || data === null || !('screen' in data)) return '/';
  switch (data.screen) {
    case 'bedtime': return '/bedtime';
    case 'wake-up': return '/wake-up';
    default: return '/';
  }
}
