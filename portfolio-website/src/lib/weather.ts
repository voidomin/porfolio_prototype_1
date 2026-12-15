export type WeatherCondition = "clear" | "mist" | "rain" | "snow";

/** Maps WMO weather interpretation codes from Open-Meteo into our 4 atmospheric modes. */
export function mapWmoCodeToCondition(code: number): WeatherCondition {
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "snow";
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82) || code >= 95) return "rain";
  if (code === 3 || code === 45 || code === 48) return "mist";
  return "clear";
}
