import type { EnergyLevel, EnergyProfile } from './types';

function parseHHMM(hhmm: string, fallbackMinutes: number): number {
  const parts = (hhmm || '').split(':');
  if (parts.length !== 2) return fallbackMinutes;
  const h = Number(parts[0]);
  const m = Number(parts[1]);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return fallbackMinutes;
  if (h < 0 || h > 23 || m < 0 || m > 59) return fallbackMinutes;
  return h * 60 + m;
}

export function formatMinutesHHMM(totalMinutes: number): string {
  const normalized = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const h = Math.floor(normalized / 60);
  const m = normalized % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function addMinutesHHMM(hhmm: string, minutesToAdd: number): string {
  const base = parseHHMM(hhmm, 6 * 60 + 30);
  return formatMinutesHHMM(base + minutesToAdd);
}

export interface SleepCyclePreset {
  cycles: number;
  hours: number;
  wakeTime: string;
}

export function buildSleepCyclePresets(bedTime: string): SleepCyclePreset[] {
  return [4, 5, 6].map((cycles) => {
    const totalMinutes = 15 + cycles * 90; // 15m sleep onset + 90m cycles
    return {
      cycles,
      hours: (cycles * 90) / 60,
      wakeTime: addMinutesHHMM(bedTime, totalMinutes),
    };
  });
}

export interface SleepPeakCalculation {
  sleepDurationMinutes: number;
  sleepHoursFormatted: string;
  sleepCyclesApprox: number;
  sleepQuality: 'optimal' | 'sederhana' | 'singkat';
  sleepQualityLabel: string;
  peakStart: string;
  peakEnd: string;
  dipStart: string;
  dipEnd: string;
  secondWindStart: string;
  secondWindEnd: string;
  pagi: EnergyLevel;
  tengahHari: EnergyLevel;
  petang: EnergyLevel;
  summary: string;
}

/**
 * Computes circadian peak energy window, post-lunch dip, secondary focus window,
 * and recommended slot energy levels based on the user's latest sleep routine.
 */
export function computePeakWindowFromSleep(
  bedTime: string,
  wakeTime: string
): SleepPeakCalculation {
  const bedMins = parseHHMM(bedTime, 23 * 60);
  const wakeMins = parseHHMM(wakeTime, 6 * 60 + 30);

  let sleepDurationMinutes = wakeMins - bedMins;
  if (sleepDurationMinutes <= 0) {
    sleepDurationMinutes += 1440;
  }
  // Guard against extreme inverted inputs (>16h)
  if (sleepDurationMinutes > 16 * 60) {
    sleepDurationMinutes = 7 * 60 + 30;
  }

  const sleepHours = sleepDurationMinutes / 60;
  const wholeH = Math.floor(sleepDurationMinutes / 60);
  const remM = sleepDurationMinutes % 60;
  const sleepHoursFormatted =
    remM === 0 ? `${wholeH} jam` : `${wholeH}j ${remM}m`;
  const sleepCyclesApprox = Math.max(
    1,
    Math.round(Math.max(60, sleepDurationMinutes - 15) / 90)
  );

  let sleepQuality: 'optimal' | 'sederhana' | 'singkat' = 'optimal';
  let sleepQualityLabel = 'Optimal (7–9 jam)';
  let peakOffsetMin = 120; // ~2h after waking once sleep inertia clears
  let peakDurationMin = 180; // 3h peak focus block

  if (sleepHours < 6) {
    sleepQuality = 'singkat';
    sleepQualityLabel = 'Tidur singkat (< 6 jam)';
    peakOffsetMin = 150; // slower morning ramp-up
    peakDurationMin = 150; // 2.5h peak focus window
  } else if (sleepHours < 7) {
    sleepQuality = 'sederhana';
    sleepQualityLabel = 'Sederhana (6–7 jam)';
    peakOffsetMin = 120;
    peakDurationMin = 165;
  }

  // Clamp peak window within sensible waking daytime (before 22:00)
  const rawPeakStart = wakeMins + peakOffsetMin;
  const peakStartMins = Math.min(20 * 60, rawPeakStart % 1440);
  const peakEndMins = Math.min(22 * 60, peakStartMins + peakDurationMin);

  const dipStartMins = Math.min(21 * 60, (wakeMins + 7 * 60 + 30) % 1440);
  const dipEndMins = Math.min(22 * 60 + 30, dipStartMins + 90);

  const secondWindStartMins = Math.min(21 * 60 + 30, (wakeMins + 10 * 60) % 1440);
  const secondWindEndMins = Math.min(23 * 60, secondWindStartMins + 120);

  // Determine how much the peak overlaps each standard daytime slot
  const overlap = (aStart: number, aEnd: number, bStart: number, bEnd: number) =>
    Math.max(0, Math.min(aEnd, bEnd) - Math.max(aStart, bStart));

  const morningPeak = overlap(peakStartMins, peakEndMins, 7 * 60, 12 * 60);
  const middayPeak = overlap(peakStartMins, peakEndMins, 12 * 60, 15 * 60);
  const afternoonPeak = overlap(peakStartMins, peakEndMins, 15 * 60, 19 * 60);

  const morningDip = overlap(dipStartMins, dipEndMins, 7 * 60, 12 * 60);
  const middayDip = overlap(dipStartMins, dipEndMins, 12 * 60, 15 * 60);
  const afternoonDip = overlap(dipStartMins, dipEndMins, 15 * 60, 19 * 60);

  const scoreSlot = (peakOverlap: number, dipOverlap: number): EnergyLevel => {
    if (peakOverlap >= 60) return 'tinggi';
    if (dipOverlap >= 45) return 'rendah';
    return 'sederhana';
  };

  let pagi = scoreSlot(morningPeak, morningDip);
  let tengahHari = scoreSlot(middayPeak, middayDip);
  let petang = scoreSlot(afternoonPeak, afternoonDip);

  // Guarantee at least one 'tinggi' slot matching the peak midpoint
  if (pagi !== 'tinggi' && tengahHari !== 'tinggi' && petang !== 'tinggi') {
    const mid = (peakStartMins + peakEndMins) / 2;
    if (mid < 12 * 60) pagi = 'tinggi';
    else if (mid < 15 * 60) tengahHari = 'tinggi';
    else petang = 'tinggi';
  }

  const peakStart = formatMinutesHHMM(peakStartMins);
  const peakEnd = formatMinutesHHMM(peakEndMins);
  const dipStart = formatMinutesHHMM(dipStartMins);
  const dipEnd = formatMinutesHHMM(dipEndMins);
  const secondWindStart = formatMinutesHHMM(secondWindStartMins);
  const secondWindEnd = formatMinutesHHMM(secondWindEndMins);

  const summary =
    sleepQuality === 'singkat'
      ? `Tidur ${sleepHoursFormatted} (${bedTime} → ${wakeTime}). Fokus puncak terbaik antara ${peakStart}–${peakEnd}; elak tugasan berat selepas ${dipStart}.`
      : `Tidur ${sleepHoursFormatted} (~${sleepCyclesApprox} kitaran, ${bedTime} → ${wakeTime}). Waktu tenaga puncak optimum ialah ${peakStart}–${peakEnd} dengan fasa rehat semula jadi sekitar ${dipStart}–${dipEnd}.`;

  return {
    sleepDurationMinutes,
    sleepHoursFormatted,
    sleepCyclesApprox,
    sleepQuality,
    sleepQualityLabel,
    peakStart,
    peakEnd,
    dipStart,
    dipEnd,
    secondWindStart,
    secondWindEnd,
    pagi,
    tengahHari,
    petang,
    summary,
  };
}

/**
 * Returns the active peak energy window and circadian context for any EnergyProfile,
 * seamlessly supporting older saved profiles that lack explicit peakStart/peakEnd.
 */
export function getEffectiveEnergyMetrics(energy: EnergyProfile) {
  const computed = computePeakWindowFromSleep(
    energy.bedTime || '23:00',
    energy.recommendedWake || '06:30'
  );
  const peakStart = energy.peakStart || computed.peakStart;
  const peakEnd = energy.peakEnd || computed.peakEnd;
  const isSyncedWithSleep =
    peakStart === computed.peakStart && peakEnd === computed.peakEnd;

  return {
    ...computed,
    peakStart,
    peakEnd,
    recommendedPeakStart: computed.peakStart,
    recommendedPeakEnd: computed.peakEnd,
    isSyncedWithSleep,
    autoSyncPeakWithSleep: energy.autoSyncPeakWithSleep ?? true,
  };
}
