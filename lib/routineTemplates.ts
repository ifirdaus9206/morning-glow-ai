import type { EnergyLevel, PriorityLevel, ScheduleItem, ScheduleRecurrence } from './types';

export interface RoutinePresetTask {
  time: string;
  endTime: string;
  title: string;
  category: ScheduleItem['category'];
  priority: PriorityLevel;
  energyRequired: EnergyLevel;
  recurrence: ScheduleRecurrence;
}

export interface RoutinePreset {
  id: string;
  name: string;
  audience: string;
  summary: string;
  defaultRecurrence: ScheduleRecurrence;
  tasks: RoutinePresetTask[];
}

export const RECURRENCE_LABELS: Record<ScheduleRecurrence, string> = {
  sekali: 'Sekali sahaja',
  harian: 'Setiap hari',
  hari_bekerja: 'Hari bekerja (Isn–Jum)',
  hujung_minggu: 'Hujung minggu (Sab–Ahd)',
};

export const ROUTINE_PRESETS: RoutinePreset[] = [
  {
    id: 'ibu_bapa_bekerja',
    name: 'Pagi Ibu Bapa Bekerja',
    audience: 'Keluarga & Kerja',
    summary: 'Persiapan anak, hantar sekolah, blok fokus pagi & semakan rumah.',
    defaultRecurrence: 'hari_bekerja',
    tasks: [
      {
        time: '06:30',
        endTime: '07:10',
        title: 'Sarapan keluarga & siapkan beg sekolah anak',
        category: 'keluarga',
        priority: 'utama',
        energyRequired: 'sederhana',
        recurrence: 'hari_bekerja',
      },
      {
        time: '07:20',
        endTime: '08:00',
        title: 'Hantar anak & perjalanan ke tempat kerja',
        category: 'perjalanan',
        priority: 'utama',
        energyRequired: 'sederhana',
        recurrence: 'hari_bekerja',
      },
      {
        time: '09:00',
        endTime: '11:00',
        title: 'Blok kerja utama (fokus tenaga puncak)',
        category: 'kerja',
        priority: 'utama',
        energyRequired: 'tinggi',
        recurrence: 'hari_bekerja',
      },
      {
        time: '17:30',
        endTime: '18:15',
        title: 'Semak kerja rumah anak & persiapan makan malam',
        category: 'keluarga',
        priority: 'biasa',
        energyRequired: 'rendah',
        recurrence: 'hari_bekerja',
      },
    ],
  },
  {
    id: 'fokus_kerja_mendalam',
    name: 'Fokus Kerja Mendalam',
    audience: 'Profesional Solo',
    summary: 'Lindungi waktu tenaga puncak untuk tugas bernilai tinggi.',
    defaultRecurrence: 'hari_bekerja',
    tasks: [
      {
        time: '08:00',
        endTime: '08:30',
        title: 'Tetapkan 3 sasaran utama hari ini',
        category: 'rutin',
        priority: 'utama',
        energyRequired: 'sederhana',
        recurrence: 'hari_bekerja',
      },
      {
        time: '09:00',
        endTime: '10:30',
        title: 'Sesi Deep Work #1 (tanpa gangguan)',
        category: 'kerja',
        priority: 'utama',
        energyRequired: 'tinggi',
        recurrence: 'hari_bekerja',
      },
      {
        time: '11:00',
        endTime: '12:00',
        title: 'Mesyuarat, emel & tindak susul pasukan',
        category: 'kerja',
        priority: 'biasa',
        energyRequired: 'sederhana',
        recurrence: 'hari_bekerja',
      },
      {
        time: '15:30',
        endTime: '16:15',
        title: 'Tugasan pentadbiran & tutup hari dengan kemas',
        category: 'kerja',
        priority: 'biasa',
        energyRequired: 'rendah',
        recurrence: 'hari_bekerja',
      },
    ],
  },
  {
    id: 'hujung_minggu_keluarga',
    name: 'Rutin Hujung Minggu Rumah',
    audience: 'Seisi Rumah',
    summary: 'Kemas rumah bergilir, beli-belah mingguan & masa berkualiti.',
    defaultRecurrence: 'hujung_minggu',
    tasks: [
      {
        time: '08:00',
        endTime: '09:00',
        title: 'Sarapan santai sekeluarga',
        category: 'keluarga',
        priority: 'biasa',
        energyRequired: 'sederhana',
        recurrence: 'hujung_minggu',
      },
      {
        time: '09:30',
        endTime: '11:00',
        title: 'Gotong-royong kemas rumah & basuh pakaian',
        category: 'keluarga',
        priority: 'utama',
        energyRequired: 'tinggi',
        recurrence: 'hujung_minggu',
      },
      {
        time: '11:30',
        endTime: '13:00',
        title: 'Beli-belah barang dapur mingguan',
        category: 'perjalanan',
        priority: 'utama',
        energyRequired: 'sederhana',
        recurrence: 'hujung_minggu',
      },
      {
        time: '16:30',
        endTime: '18:00',
        title: 'Aktiviti riadah taman bersama keluarga',
        category: 'rehat',
        priority: 'biasa',
        energyRequired: 'rendah',
        recurrence: 'hujung_minggu',
      },
    ],
  },
  {
    id: 'pagi_tenang_sihat',
    name: 'Pagi Tenang & Kesihatan',
    audience: 'Semua Pengguna',
    summary: 'Hidrasi, regangan ringkas, bacaan & permulaan hari teratur.',
    defaultRecurrence: 'harian',
    tasks: [
      {
        time: '06:15',
        endTime: '06:40',
        title: 'Minum air suam & regangan ringan 15 minit',
        category: 'rutin',
        priority: 'utama',
        energyRequired: 'sederhana',
        recurrence: 'harian',
      },
      {
        time: '06:45',
        endTime: '07:15',
        title: 'Sarapan berkhasiat & semak jadual harian',
        category: 'rutin',
        priority: 'biasa',
        energyRequired: 'sederhana',
        recurrence: 'harian',
      },
      {
        time: '13:00',
        endTime: '13:30',
        title: 'Rehat mata & berjalan kaki 10 minit',
        category: 'rehat',
        priority: 'biasa',
        energyRequired: 'rendah',
        recurrence: 'harian',
      },
    ],
  },
];

/**
 * Expands a starting YYYY-MM-DD date key into matching future date keys
 * according to the recurrence rule (for up to `horizonDays` days).
 */
export function expandRecurrenceDates(
  startDateKey: string,
  recurrence: ScheduleRecurrence = 'sekali',
  horizonDays = 7
): string[] {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startDateKey)) return [startDateKey];
  if (recurrence === 'sekali') return [startDateKey];

  const base = new Date(`${startDateKey}T00:00:00Z`);
  if (Number.isNaN(base.getTime())) return [startDateKey];

  const dates: string[] = [];
  for (let offset = 0; offset < horizonDays; offset++) {
    const d = new Date(base);
    d.setUTCDate(base.getUTCDate() + offset);
    const dow = d.getUTCDay(); // 0=Sun, 6=Sat
    const isWeekend = dow === 0 || dow === 6;

    const matches =
      recurrence === 'harian' ||
      (recurrence === 'hari_bekerja' && !isWeekend) ||
      (recurrence === 'hujung_minggu' && isWeekend);

    if (matches) {
      dates.push(d.toISOString().slice(0, 10));
    }
  }

  return dates.length > 0 ? dates : [startDateKey];
}
