export function toMyanmarTime(iso: string | number | Date): Date {
  const d = new Date(iso);
  const ms = d.getTime();
  const offset = 6.5 * 60 * 60 * 1000;
  return new Date(ms + offset);
}

export function fmtMyanmar(iso?: string) {
  if (!iso) return "-";
  const d = toMyanmarTime(iso);
  return d.toISOString().replace("T", " ").replace(/\.\d+Z$/, "");
}

export function fmtMyanmarFull(iso?: string) {
  if (!iso) return "-";
  const d = toMyanmarTime(iso);
  return d.toISOString().replace("T", " ").replace(/\.\d+Z$/, "") + " MMT";
}

/** Convert a datetime-local value (YYYY-MM-DDTHH:mm) interpreted as Myanmar time -> UTC ISO string */
export function toUtcIso(localValue: string): string {
  const [datePart, timePart] = localValue.split("T");
  const [year, month, day] = datePart.split("-").map(Number);
  const [hours, minutes] = timePart.split(":").map(Number);
  const myanmarUtcMs = Date.UTC(year, month - 1, day, hours, minutes) - 6.5 * 60 * 60 * 1000;
  return new Date(myanmarUtcMs).toISOString();
}
