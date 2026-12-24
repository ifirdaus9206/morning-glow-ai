'use client';

import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { BarChart3, Clock, Sparkles, Zap } from 'lucide-react';
import { getEffectiveEnergyMetrics } from '@/lib/energyEngine';
import { timeToMinutes } from '@/lib/scheduleEngine';
import type { EnergyLevel, EnergyProfile, ScheduleItem } from '@/lib/types';

interface EnergyDistributionChartProps {
  energy: EnergyProfile;
  schedule: ScheduleItem[];
  onUpdateEnergy: (
    partial: Partial<EnergyProfile>,
    options?: { alignSchedule?: boolean }
  ) => void;
  onOpenEnergySettings?: () => void;
}

type PeriodKey = 'pagi' | 'tengahHari' | 'petang';

interface PeriodDatum {
  key: PeriodKey;
  label: string;
  windowLabel: string;
  startMin: number;
  endMin: number;
  level: EnergyLevel;
  score: number;
  tasks: ScheduleItem[];
  highEnergyTasks: number;
  overlapsPeak: boolean;
  advice: string;
}

const LEVEL_SCORE: Record<EnergyLevel, number> = {
  tinggi: 92,
  sederhana: 64,
  rendah: 34,
};

const LEVEL_TEXT: Record<EnergyLevel, string> = {
  tinggi: 'Tinggi',
  sederhana: 'Sederhana',
  rendah: 'Rendah',
};

const LEVEL_BAR_CLASS: Record<EnergyLevel, string> = {
  tinggi: 'bg-[#EE855E]',
  sederhana: 'bg-[#D69B3A]',
  rendah: 'bg-[#72A699]',
};

const LEVEL_OPTIONS: EnergyLevel[] = ['rendah', 'sederhana', 'tinggi'];

export default function EnergyDistributionChart({
  energy,
  schedule,
  onUpdateEnergy,
  onOpenEnergySettings,
}: EnergyDistributionChartProps) {
  const metrics = useMemo(() => getEffectiveEnergyMetrics(energy), [energy]);

  const periods = useMemo<PeriodDatum[]>(() => {
    const peakStartMin = timeToMinutes(metrics.peakStart);
    const peakEndMin = timeToMinutes(metrics.peakEnd);

    const defs: Array<{
      key: PeriodKey;
      label: string;
      windowLabel: string;
      startMin: number;
      endMin: number;
      level: EnergyLevel;
    }> = [
      {
        key: 'pagi',
        label: 'Pagi',
        windowLabel: '07:00 – 12:00',
        startMin: 5 * 60,
        endMin: 12 * 60,
        level: energy.pagi,
      },
      {
        key: 'tengahHari',
        label: 'Tengah Hari',
        windowLabel: '12:00 – 15:00',
        startMin: 12 * 60,
        endMin: 15 * 60,
        level: energy.tengahHari,
      },
      {
        key: 'petang',
        label: 'Petang',
        windowLabel: '15:00 – 18:30',
        startMin: 15 * 60,
        endMin: 23 * 60 + 59,
        level: energy.petang,
      },
    ];

    return defs.map((d) => {
      const slotTasks = schedule
        .filter((item) => {
          const m = timeToMinutes(item.time);
          return m >= d.startMin && m < d.endMin;
        })
        .sort((a, b) => a.time.localeCompare(b.time));

      const highEnergyTasks = slotTasks.filter(
        (t) => t.energyRequired === 'tinggi' || t.priority === 'utama'
      ).length;

      const overlapMin = Math.max(
        0,
        Math.min(d.endMin, peakEndMin) - Math.max(d.startMin, peakStartMin)
      );
      const overlapsPeak = overlapMin >= 45;

      const advice =
        d.level === 'tinggi'
          ? 'Sesuai untuk tugasan utama, keputusan penting dan kerja fokus mendalam.'
          : d.level === 'sederhana'
            ? 'Sesuai untuk mesyuarat ringkas, urusan keluarga dan semakan rutin.'
            : 'Utamakan tugasan ringan, rehat sebentar dan persediaan santai.';

      return {
        ...d,
        score: LEVEL_SCORE[d.level],
        tasks: slotTasks,
        highEnergyTasks,
        overlapsPeak,
        advice,
      };
    });
  }, [energy.pagi, energy.tengahHari, energy.petang, metrics.peakStart, metrics.peakEnd, schedule]);

  // Default selected period: first 'tinggi' slot or 'pagi'
  const defaultPeriod = useMemo<PeriodKey>(() => {
    const peak = periods.find((p) => p.level === 'tinggi');
    return peak ? peak.key : 'pagi';
  }, [periods]);

  const [selectedKey, setSelectedKey] = useState<PeriodKey>(defaultPeriod);
  const [hoveredKey, setHoveredKey] = useState<PeriodKey | null>(null);

  const activeKey = hoveredKey || selectedKey;
  const activePeriod =
    periods.find((p) => p.key === activeKey) || periods[0];

  const averageEnergy = Math.round(
    (periods[0].score + periods[1].score + periods[2].score) / 3
  );

  return (
    <section
      aria-label="Graf Taburan Tenaga Harian"
      className="bg-[#FFF9F1] dark:bg-[#231D19] border border-[#EFE3D1] dark:border-[#3A3029] rounded-3xl p-6 shadow-[0_6px_18px_rgba(92,70,50,0.05)] space-y-5"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-[#EE855E]" />
            <h2 className="font-display text-lg font-bold text-[#3B2E26] dark:text-[#F6EEE4]">
              Graf Taburan Tenaga Harian
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-[#6B5A4E] dark:text-[#B8A89A] font-mono tabular-nums">
            Purata {averageEnergy}% · Waktu puncak {metrics.peakStart}–{metrics.peakEnd} · Ketik mana-mana bar untuk laras tenaga
          </p>
        </div>

        <div className="flex items-center gap-3 text-xs text-[#6B5A4E] dark:text-[#B8A89A] shrink-0">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#EE855E]" />
            <span>Tinggi</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#D69B3A]" />
            <span>Sederhana</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#72A699]" />
            <span>Rendah</span>
          </span>
        </div>
      </div>

      {/* Interactive Bar Chart Area + Inspector Split on Desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Interactive Vertical Bar Chart */}
        <div className="lg:col-span-7 flex flex-col justify-between p-4 sm:p-5 rounded-2xl bg-[#FDF7EE] dark:bg-[#191411] border border-[#EFE3D1] dark:border-[#3A3027]">
          <div className="relative h-52 sm:h-56 flex items-end gap-4 sm:gap-8 pt-6 pb-1 px-2 sm:px-4">
            {/* Reference Horizontal Gridlines */}
            {[100, 65, 35].map((pct) => (
              <div
                key={pct}
                aria-hidden="true"
                className="pointer-events-none absolute left-0 right-0 border-t border-dashed border-[#E6D8C6] dark:border-[#342B24] flex items-center"
                style={{ bottom: `${(pct / 100) * 168 + 24}px` }}
              >
                <span className="text-[10px] font-mono tabular-nums text-[#9B897C] dark:text-[#8E7F73] bg-[#FDF7EE] dark:bg-[#191411] pr-1.5 -mt-2.5">
                  {pct}%
                </span>
              </div>
            ))}

            {/* 3 Interactive Period Columns */}
            {periods.map((period) => {
              const isActive = activePeriod.key === period.key;
              const barHeightPx = Math.round((period.score / 100) * 168);

              return (
                <button
                  key={period.key}
                  type="button"
                  onClick={() => setSelectedKey(period.key)}
                  onMouseEnter={() => setHoveredKey(period.key)}
                  onMouseLeave={() => setHoveredKey(null)}
                  onFocus={() => setSelectedKey(period.key)}
                  aria-pressed={selectedKey === period.key}
                  className="relative z-10 flex-1 flex flex-col items-center justify-end gap-2 min-h-[44px] focus:outline-none group cursor-pointer"
                >
                  {/* Floating Value Readout */}
                  <div className="text-center transition-transform duration-150 group-hover:-translate-y-0.5">
                    <span className="block font-mono tabular-nums text-sm sm:text-base font-bold text-[#3B2E26] dark:text-[#F6EEE4]">
                      {period.score}%
                    </span>
                    <span className="block text-[11px] font-medium text-[#6B5A4E] dark:text-[#B8A89A]">
                      {LEVEL_TEXT[period.level]}
                    </span>
                  </div>

                  {/* Animated Bar Track + Fill */}
                  <div
                    className={`w-full max-w-[78px] h-[168px] rounded-2xl bg-[#F1E6D6]/75 dark:bg-[#27201A] flex items-end p-1 transition-all ${
                      isActive
                        ? 'ring-2 ring-[#EE855E] ring-offset-2 ring-offset-[#FDF7EE] dark:ring-offset-[#191411]'
                        : 'group-hover:ring-1 group-hover:ring-[#DFCBB5] dark:group-hover:ring-[#4E4035]'
                    }`}
                  >
                    <motion.div
                      initial={false}
                      animate={{ height: barHeightPx }}
                      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                      className={`w-full rounded-xl ${LEVEL_BAR_CLASS[period.level]} relative flex items-start justify-center pt-2 overflow-hidden`}
                    >
                      {period.overlapsPeak && (
                        <Zap
                          className="w-3.5 h-3.5 text-white/95 shrink-0"
                          aria-label="Zon tenaga puncak"
                        />
                      )}
                    </motion.div>
                  </div>

                  {/* X-Axis Period Label */}
                  <div className="text-center pt-1">
                    <p
                      className={`text-xs sm:text-sm font-bold transition-colors ${
                        isActive
                          ? 'text-[#D96B43] dark:text-[#F49A76]'
                          : 'text-[#3B2E26] dark:text-[#F6EEE4]'
                      }`}
                    >
                      {period.label}
                    </p>
                    <p className="text-[11px] font-mono tabular-nums text-[#7A6A5E] dark:text-[#A9988A]">
                      {period.windowLabel}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Interactive Slot Inspector & Quick Adjuster */}
        <div className="lg:col-span-5 flex flex-col justify-between gap-4 p-4 sm:p-5 rounded-2xl bg-[#FDF7EE] dark:bg-[#191411] border border-[#EFE3D1] dark:border-[#3A3027]">
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-medium text-[#7A6A5E] dark:text-[#A9988A] font-mono tabular-nums">
                  {activePeriod.windowLabel}
                </p>
                <h3 className="font-display text-base sm:text-lg font-bold text-[#3B2E26] dark:text-[#F6EEE4]">
                  Sesi {activePeriod.label} · {LEVEL_TEXT[activePeriod.level]} ({activePeriod.score}%)
                </h3>
              </div>
              {activePeriod.overlapsPeak && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#D96B43] dark:text-[#F49A76] shrink-0">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Zon Puncak</span>
                </span>
              )}
            </div>

            <p className="text-xs sm:text-sm text-[#5A4B40] dark:text-[#D5C3B4] leading-relaxed">
              {activePeriod.advice}
            </p>

            {/* Quick 1-Tap Energy Level Switcher for Selected Bar */}
            <div className="space-y-1.5 pt-1">
              <p className="text-xs font-semibold text-[#5A4B40] dark:text-[#D5C3B4]">
                Ubah tahap tenaga {activePeriod.label.toLowerCase()}:
              </p>
              <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-[#F3E9DB] dark:bg-[#231D19]">
                {LEVEL_OPTIONS.map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => onUpdateEnergy({ [activePeriod.key]: lvl })}
                    className={`min-h-[40px] px-2.5 py-1.5 text-xs sm:text-sm font-semibold rounded-xl transition-colors cursor-pointer ${
                      activePeriod.level === lvl
                        ? 'bg-[#EE855E] text-white'
                        : 'text-[#6B5A4E] dark:text-[#B8A89A] hover:text-[#3B2E26] dark:hover:text-[#F6EEE4]'
                    }`}
                  >
                    {LEVEL_TEXT[lvl]}
                  </button>
                ))}
              </div>
            </div>

            {/* Tasks Falling in This Time Slot */}
            <div className="pt-2 border-t border-[#EFE3D1] dark:border-[#322923] space-y-2">
              <div className="flex items-center justify-between text-xs text-[#6B5A4E] dark:text-[#B8A89A]">
                <span className="font-semibold text-[#3B2E26] dark:text-[#F6EEE4]">
                  Aktiviti Dalam Sesi Ini
                </span>
                <span className="font-mono tabular-nums">
                  {activePeriod.tasks.length} tugasan
                  {activePeriod.highEnergyTasks > 0
                    ? ` · ${activePeriod.highEnergyTasks} utama/berat`
                    : ''}
                </span>
              </div>

              {activePeriod.tasks.length === 0 ? (
                <p className="text-xs text-[#7A6A5E] dark:text-[#A9988A]">
                  Belum ada tugasan pada waktu {activePeriod.label.toLowerCase()}.
                </p>
              ) : (
                <ul className="space-y-1.5 max-h-28 overflow-y-auto pr-1">
                  {activePeriod.tasks.slice(0, 4).map((task) => (
                    <li
                      key={task.id}
                      className="flex items-center justify-between gap-2 text-xs text-[#3B2E26] dark:text-[#F6EEE4]"
                    >
                      <span className="inline-flex items-center gap-1.5 min-w-0">
                        <Clock className="w-3.5 h-3.5 text-[#72A699] shrink-0" />
                        <span className="font-mono tabular-nums text-[#6B5A4E] dark:text-[#B8A89A] shrink-0">
                          {task.time}
                        </span>
                        <span
                          className={`truncate ${task.completed ? 'line-through opacity-60' : 'font-medium'}`}
                        >
                          {task.title}
                        </span>
                      </span>
                      <span className="text-[11px] font-mono tabular-nums text-[#7A6A5E] dark:text-[#A9988A] shrink-0">
                        {LEVEL_TEXT[task.energyRequired]}
                      </span>
                    </li>
                  ))}
                  {activePeriod.tasks.length > 4 && (
                    <li className="text-[11px] text-[#7A6A5E] dark:text-[#A9988A]">
                      +{activePeriod.tasks.length - 4} lagi aktiviti dalam sesi ini
                    </li>
                  )}
                </ul>
              )}
            </div>
          </div>

          {onOpenEnergySettings && (
            <button
              type="button"
              onClick={onOpenEnergySettings}
              className="min-h-[42px] w-full px-4 py-2 rounded-2xl text-xs sm:text-sm font-semibold text-[#D96B43] dark:text-[#F49A76] bg-[#FFF9F1] dark:bg-[#231D19] border border-[#ECC3AB] dark:border-[#4A3B31] hover:bg-[#FAD7C7]/45 dark:hover:bg-[#31251D] transition-colors cursor-pointer"
            >
              Laraskan Rutin Tidur &amp; Waktu Puncak
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
