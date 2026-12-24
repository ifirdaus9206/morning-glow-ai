'use client';

import React, { useState } from 'react';
import { CalendarRange, Check, Layers, Repeat } from 'lucide-react';
import { RECURRENCE_LABELS, ROUTINE_PRESETS, type RoutinePreset } from '@/lib/routineTemplates';

interface RoutinePresetsBarProps {
  onApplyPreset: (preset: RoutinePreset, scope: 'today' | 'week') => void;
}

export default function RoutinePresetsBar({ onApplyPreset }: RoutinePresetsBarProps) {
  const [appliedKey, setAppliedKey] = useState<string | null>(null);

  const handleApply = (preset: RoutinePreset, scope: 'today' | 'week') => {
    onApplyPreset(preset, scope);
    const key = `${preset.id}-${scope}`;
    setAppliedKey(key);
    setTimeout(() => setAppliedKey((prev) => (prev === key ? null : prev)), 2200);
  };

  return (
    <section className="rounded-3xl border border-[#EFE3D1] dark:border-[#3A3027] bg-[#FFF9F1] dark:bg-[#231D19] p-5 sm:p-6 shadow-[0_6px_18px_rgba(92,70,50,0.05)] space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-start gap-3">
          <span className="w-10 h-10 rounded-2xl bg-[#DFEAD9] dark:bg-[#1E2E23] flex items-center justify-center shrink-0">
            <Layers className="w-5 h-5 text-[#4E8577] dark:text-[#8EC8B9]" />
          </span>
          <div>
            <h2 className="font-display text-base sm:text-lg font-bold text-[#3B2E26] dark:text-[#F6EEE4]">
              Templat Rutin Mingguan &amp; Aktiviti Berulang
            </h2>
            <p className="text-xs sm:text-sm text-[#7A6A5E] dark:text-[#B9A99B]">
              Isi jadual hari ini atau ulang automatik untuk 7 hari akan datang dengan satu klik.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
        {ROUTINE_PRESETS.map((preset) => {
          const doneToday = appliedKey === `${preset.id}-today`;
          const doneWeek = appliedKey === `${preset.id}-week`;
          return (
            <div
              key={preset.id}
              className="rounded-2xl border border-[#EFE3D1] dark:border-[#3A3027] bg-[#FDF7EE] dark:bg-[#1B1613] p-4 flex flex-col justify-between gap-3"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#5C8F83] dark:text-[#8EC8B9]">
                    {preset.audience}
                  </span>
                  <span className="font-mono text-xs text-[#8C7B6E] dark:text-[#A9988A]">
                    {preset.tasks.length} slot
                  </span>
                </div>
                <h3 className="font-display text-sm font-bold text-[#3B2E26] dark:text-[#F6EEE4]">
                  {preset.name}
                </h3>
                <p className="text-xs text-[#7A6A5E] dark:text-[#B9A99B] leading-relaxed">
                  {preset.summary}
                </p>
                <p className="inline-flex items-center gap-1 text-xs font-medium text-[#8C7B6E] dark:text-[#A9988A]">
                  <Repeat className="w-3 h-3 text-[#EE855E]" />
                  <span>{RECURRENCE_LABELS[preset.defaultRecurrence]}</span>
                </p>
              </div>

              <div className="grid grid-cols-2 gap-1.5 pt-2 border-t border-[#EFE3D1] dark:border-[#2E251F]">
                <button
                  type="button"
                  onClick={() => handleApply(preset, 'today')}
                  className="min-h-[38px] px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-[#FFF9F1] dark:bg-[#251E19] hover:bg-[#F5E9D9] dark:hover:bg-[#322923] text-[#3B2E26] dark:text-[#F6EEE4] border border-[#E5D6C3] dark:border-[#3E332A] inline-flex items-center justify-center gap-1 cursor-pointer transition-colors"
                >
                  {doneToday ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#4E8577]" />
                      <span>Diisi</span>
                    </>
                  ) : (
                    <span>Hari Ini</span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => handleApply(preset, 'week')}
                  className="min-h-[38px] px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-[#EE855E] hover:bg-[#DF724A] text-white inline-flex items-center justify-center gap-1 cursor-pointer transition-colors"
                >
                  {doneWeek ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>7 Hari</span>
                    </>
                  ) : (
                    <>
                      <CalendarRange className="w-3.5 h-3.5" />
                      <span>7 Hari</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
