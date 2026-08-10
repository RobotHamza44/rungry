export type PaceUnit = "min-km" | "kmh" | "mph";

export const KM_PER_MILE = 1.609344;

function parsePaceMinutes(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return Number.NaN;

  if (!trimmed.includes(":")) {
    const minutes = Number(trimmed);
    return Number.isFinite(minutes) && minutes > 0 ? minutes : Number.NaN;
  }

  if (!/^\d+:\d{1,2}$/.test(trimmed)) {
    return Number.NaN;
  }

  const parts = trimmed.split(":").map(Number);
  const [minutes, seconds] = parts;
  if (seconds >= 60) return Number.NaN;

  const paceMinutes = minutes + seconds / 60;
  return paceMinutes > 0 ? paceMinutes : Number.NaN;
}

export function parsePaceInput(value: string, unit: PaceUnit) {
  if (unit === "min-km") return parsePaceMinutes(value);

  const speed = Number(value);
  if (!Number.isFinite(speed) || speed <= 0) return Number.NaN;

  const speedKmh = unit === "kmh" ? speed : speed * KM_PER_MILE;
  return 60 / speedKmh;
}

export function formatPace(minutes: number) {
  const totalSeconds = Math.max(0, Math.round(minutes * 60));
  const mins = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${mins}:${String(seconds).padStart(2, "0")}`;
}

export function inputNumber(value: number, digits = 2) {
  return Number(value.toFixed(digits)).toString();
}

export function formatPaceInput(paceMinKm: number, unit: PaceUnit) {
  if (unit === "min-km") return formatPace(paceMinKm);

  const speedKmh = 60 / paceMinKm;
  return inputNumber(unit === "kmh" ? speedKmh : speedKmh / KM_PER_MILE);
}
