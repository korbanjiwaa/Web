export function duration(a: string, b: string): number {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(a) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(b)) return 0;
  const minutes = (value: string) => Number(value.slice(0, 2)) * 60 + Number(value.slice(3));
  return (minutes(b) - minutes(a) + 1440) % 1440;
}
export function averageMinutes(entries: {minutes: number}[]): number {
  if (!entries.length) return 0;
  let total = 0;
  for (const entry of entries) total += entry.minutes;
  return Math.round(total / entries.length);
}
