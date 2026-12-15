const SYNODIC_MONTH_DAYS = 29.53058867;
// Known astronomical New Moon epoch: Jan 6, 2000 18:14 UTC
const KNOWN_NEW_MOON_MS = Date.UTC(2000, 0, 6, 18, 14, 0);

export interface LunarPhaseInfo {
  /** Normalized cycle position in [0, 1): 0 = New, 0.25 = First Quarter, 0.5 = Full, 0.75 = Last Quarter */
  phase: number;
  /** Fraction of lunar disc illuminated in [0, 1] */
  illumination: number;
  /** Human-readable astronomical phase name */
  name: string;
  /** Unit light direction vector [x, y, z] in view space for shading a 3D moon sphere */
  lightDir: [number, number, number];
}

export function getLunarPhaseFromCycle(rawPhase: number): LunarPhaseInfo {
  const phase = ((rawPhase % 1) + 1) % 1;
  const illumination = (1 - Math.cos(phase * Math.PI * 2)) / 2;

  const angle = phase * Math.PI * 2;
  const lx = Math.sin(angle);
  const ly = 0.08;
  const lz = -Math.cos(angle);
  const len = Math.hypot(lx, ly, lz) || 1;

  let name: string;
  if (phase < 0.03 || phase >= 0.97) name = "New Moon";
  else if (phase < 0.22) name = "Waxing Crescent";
  else if (phase < 0.28) name = "First Quarter";
  else if (phase < 0.47) name = "Waxing Gibbous";
  else if (phase < 0.53) name = "Full Moon";
  else if (phase < 0.72) name = "Waning Gibbous";
  else if (phase < 0.78) name = "Last Quarter";
  else name = "Waning Crescent";

  return {
    phase,
    illumination,
    name,
    lightDir: [lx / len, ly / len, lz / len],
  };
}

export function getLunarPhase(date: Date = new Date()): LunarPhaseInfo {
  const daysSinceEpoch = (date.getTime() - KNOWN_NEW_MOON_MS) / 86_400_000;
  return getLunarPhaseFromCycle(daysSinceEpoch / SYNODIC_MONTH_DAYS);
}

export const LUNAR_SYNODIC_DAYS = SYNODIC_MONTH_DAYS;
