export interface WeatherResponse {
  current: {time: string; temperature_2m: number; relative_humidity_2m: number; weather_code: number; apparent_temperature?:number; precipitation?:number};
}
export interface WeatherInfo {
  time: string;
  temperature: number;
  humidity: number;
  code: number;
  apparentTemperature?:number;
  precipitation?:number;
}
const URL = 'https://api.open-meteo.com/v1/forecast?latitude=-7.9666&longitude=112.6326&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code&timezone=Asia%2FJakarta';

export async function getWeatherAsync(fetcher: typeof fetch = fetch): Promise<WeatherInfo> {
  const response = await fetcher(URL);
  if (!response.ok) throw new Error('HTTP ' + response.status);
  const data = await response.json() as WeatherResponse;
  const current = data.current;
  if (!current || !Number.isFinite(current.temperature_2m) ||
    !Number.isFinite(current.relative_humidity_2m) || !Number.isFinite(current.weather_code) ||
    typeof current.time !== 'string') throw new Error('Format data cuaca tidak valid.');
  return {time: current.time, temperature: current.temperature_2m, humidity: current.relative_humidity_2m, code: current.weather_code,...(Number.isFinite(current.apparent_temperature)?{apparentTemperature:current.apparent_temperature}:{}),...(Number.isFinite(current.precipitation)?{precipitation:current.precipitation}:{})};
}
export function getWeatherWithPromise(fetcher: typeof fetch = fetch): Promise<WeatherInfo> {
  return new Promise<WeatherInfo>((resolve, reject) => {
    getWeatherAsync(fetcher).then(resolve).catch(reject);
  });
}
export function weatherDescription(code: number): string {
  if (code === 0) return 'Cerah';
  if ([1,2,3].includes(code)) return 'Berawan';
  if ([45,48].includes(code)) return 'Berkabut';
  if (code >= 51 && code <= 82) return 'Presipitasi';
  if (code >= 95) return 'Badai petir';
  return 'Cuaca bervariasi';
}
