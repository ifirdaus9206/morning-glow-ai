/**
 * Date helpers for per-day (DD/MM) schedule filtering and formatting.
 * Canonical stored format: YYYY-MM-DD (e.g. "2026-12-21")
 * User-facing short format: DD/MM (e.g. "21/12")
 */

export function getLocalDateKey(date: Date = new Date()): string {
  return date.toLocaleDateString('en-CA', { timeZone: 'Asia/Kuala_Lumpur' });
}

export function isValidDateKey(val: unknown): val is string {
  return typeof val === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(val.trim());
}

export function shiftDateKey(baseKey: string, deltaDays: number): string {
  const parts = baseKey.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) {
    const fallback = new Date();
    fallback.setUTCDate(fallback.getUTCDate() + deltaDays);
    return getLocalDateKey(fallback);
  }
  const dt = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2] + deltaDays));
  return dt.toISOString().slice(0, 10);
}

/**
 * Formats YYYY-MM-DD -> "21/12"
 */
export function formatShortDDMM(dateKey: string): string {
  const parts = dateKey.split('-');
  if (parts.length !== 3) return dateKey;
  return `${parts[2]}/${parts[1]}`;
}

/**
 * Formats YYYY-MM-DD -> localized readable date (e.g. "Isnin, 21/12")
 */
export function formatDateChipLabel(
  dateKey: string,
  todayKey: string,
  bcp47: string
): { ddmm: string; sublabel: string; isToday: boolean } {
  const ddmm = formatShortDDMM(dateKey);
  const isToday = dateKey === todayKey;
  const tomorrowKey = shiftDateKey(todayKey, 1);

  if (isToday) {
    return {
      ddmm,
      sublabel: bcp47.startsWith('ms') || bcp47.startsWith('id') ? 'Hari Ini' : 'Today',
      isToday: true,
    };
  }
  if (dateKey === tomorrowKey) {
    return {
      ddmm,
      sublabel: bcp47.startsWith('ms') || bcp47.startsWith('id') ? 'Esok' : 'Tomorrow',
      isToday: false,
    };
  }

  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1));
  const weekday = dt.toLocaleDateString(bcp47, { weekday: 'short', timeZone: 'UTC' });
  return {
    ddmm,
    sublabel: weekday,
    isToday: false,
  };
}

/**
 * Returns 5 quick day buttons starting from today (e.g., 20/12, 21/12, 22/12, 23/12, 24/12),
 * plus ensures selectedDate is included if user picked another date via the calendar input.
 */
export function buildQuickDateStrip(todayKey: string, selectedDate: string): string[] {
  const base = [0, 1, 2, 3, 4].map((offset) => shiftDateKey(todayKey, offset));
  if (isValidDateKey(selectedDate) && !base.includes(selectedDate)) {
    return [...base, selectedDate].sort();
  }
  return base;
}
