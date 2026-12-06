import { addDays, format, startOfMonth, startOfWeek } from "date-fns";
import { es } from "date-fns/locale";

export function dayKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function parseDay(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function mondayIndex(d: Date): number {
  return (d.getDay() + 6) % 7;
}

export function startOfWeekMon(d: Date): Date {
  return startOfWeek(d, { weekStartsOn: 1 });
}

export function monthCells(anchor: Date): Date[] {
  const start = startOfWeekMon(startOfMonth(anchor));
  return Array.from({ length: 42 }, (_, i) => addDays(start, i));
}

export function weekDays(anchor: Date): Date[] {
  const start = startOfWeekMon(anchor);
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

export function labelDay(d: Date, pattern = "EEEE d 'de' MMMM"): string {
  return format(d, pattern, { locale: es });
}

export function labelMonth(d: Date): string {
  return format(d, "MMMM yyyy", { locale: es });
}

export function toMin(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function fromMin(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function uid(): string {
  return crypto.randomUUID();
}

export function addDaysKey(iso: string, days: number): string {
  return dayKey(addDays(parseDay(iso), days));
}
