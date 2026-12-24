'use client';

import React, { useMemo, useState } from 'react';
import {
  AlarmClock,
  Check,
  Moon,
  RefreshCw,
  Sun,
  X,
  Zap,
} from 'lucide-react';
import {
  buildSleepCyclePresets,
  computePeakWindowFromSleep,
  getEffectiveEnergyMetrics,
} from '@/lib/energyEngine';
import { timeToMinutes } from '@/lib/scheduleEngine';
import type { EnergyLevel, EnergyProfile } from '@/lib/types';

interface EnergyProfileSettingsModalProps {
  open: boolean;
  energy: EnergyProfile;
  hasScheduleTasks: boolean;
  onClose: () => void;
  onSaveEnergy: (
    partial: Partial<EnergyProfile>,
    options?: { alignSchedule?: boolean }
  ) => void;
}

const ENERGY_LEVELS: { id: EnergyLevel; label: string }[] = [
  { id: 'rendah', label: 'Rendah' },
  { id: 'sederhana', label: 'Sederhana' },
  { id: 'tinggi', label: 'Tinggi' },
];

export default function EnergyProfileSettingsModal({
  open,
  energy,
  hasScheduleTasks,
  onClose,
  onSaveEnergy,
}: EnergyProfileSettingsModalProps) {
  const initialMetrics = useMemo(() => getEffectiveEnergyMetrics(energy), [energy]);

  const [bedTime, setBedTime] = useState(energy.bedTime || '23:00');
  const [recommendedWake, setRecommendedWake] = useState(
    energy.recommendedWake || '06:30'
  );
  const [firstCommitment, setFirstCommitment] = useState(
    energy.firstCommitment || '08:00'
  );
  const [autoSync, setAutoSync] = useState(initialMetrics.autoSyncPeakWithSleep);
  const [peakStart, setPeakStart] = useState(initialMetrics.peakStart);
  const [peakEnd, setPeakEnd] = useState(initialMetrics.peakEnd);
  const [pagi, setPagi] = useState<EnergyLevel>(energy.pagi);
  const [tengahHari, setTengahHari] = useState<EnergyLevel>(energy.tengahHari);
  const [petang, setPetang] = useState<EnergyLevel>(energy.petang);
  const [alignOnSave, setAlignOnSave] = useState(true);

  const cyclePresets = useMemo(() => buildSleepCyclePresets(bedTime), [bedTime]);

  const circadian = useMemo(
    () => computePeakWindowFromSleep(bedTime, recommendedWake),
    [bedTime, recommendedWake]
  );

  const isSyncedWithSleep =
    peakStart === circadian.peakStart && peakEnd === circadian.peakEnd;

  // Timeline bar geometry (05:00 to 23:00 = 1080 minutes)
  const timelineMetrics = useMemo(() => {
    const startMin = 5 * 60;
    const spanMin = 18 * 60;
    const clampPct = (hhmm: string) => {
      const m = timeToMinutes(hhmm);
      return Math.max(0, Math.min(100, ((m - startMin) / spanMin) * 100));
    };
    const pStart = clampPct(peakStart);
    const pEnd = Math.max(pStart + 4, clampPct(peakEnd));
    const dStart = clampPct(circadian.dipStart);
    const dEnd = Math.max(dStart + 4, clampPct(circadian.dipEnd));
    const wakePct = clampPct(recommendedWake);
    return {
      peakLeft: pStart,
      peakWidth: Math.min(100 - pStart, pEnd - pStart),
      dipLeft: dStart,
      dipWidth: Math.min(100 - dStart, dEnd - dStart),
      wakePct,
    };
  }, [peakStart, peakEnd, circadian.dipStart, circadian.dipEnd, recommendedWake]);

  if (!open) return null;

  const applySleepRoutine = (nextBed: string, nextWake: string, forceSync = false) => {
    setBedTime(nextBed);
    setRecommendedWake(nextWake);
    if (autoSync || forceSync) {
      const nextCalc = computePeakWindowFromSleep(nextBed, nextWake);
      setPeakStart(nextCalc.peakStart);
      setPeakEnd(nextCalc.peakEnd);
      setPagi(nextCalc.pagi);
      setTengahHari(nextCalc.tengahHari);
      setPetang(nextCalc.petang);
    }
  };

  const handleSyncPeakNow = () => {
    setPeakStart(circadian.peakStart);
    setPeakEnd(circadian.peakEnd);
    setPagi(circadian.pagi);
    setTengahHari(circadian.tengahHari);
    setPetang(circadian.petang);
    setAutoSync(true);
  };

  const handleSave = () => {
    const safePeakEnd =
      timeToMinutes(peakEnd) > timeToMinutes(peakStart) ? peakEnd : circadian.peakEnd;

    onSaveEnergy(
      {
        bedTime,
        recommendedWake,
        firstCommitment,
        peakStart,
        peakEnd: safePeakEnd,
        autoSyncPeakWithSleep: autoSync,
        pagi,
        tengahHari,
        petang,
        wakeAdvice: circadian.summary,
      },
      { alignSchedule: alignOnSave && hasScheduleTasks }
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="energy-settings-title"
    >
      <div className="w-full sm:max-w-2xl max-h-[92vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-[#FFF9F1] dark:bg-[#221B16] border border-[#EFE3D1] dark:border-[#3A3027] shadow-[0_20px_50px_rgba(20,12,8,0.28)] overflow-hidden">
        {/* Top drag indicator on mobile + Header */}
        <div className="sm:hidden flex justify-center pt-2.5">
          <div className="w-10 h-1.5 rounded-full bg-[#DFCEBC] dark:bg-[#4A3D32]" />
        </div>

        <div className="px-6 py-4 sm:py-5 border-b border-[#EFE3D1] dark:border-[#3A3027] flex items-start justify-between gap-4">
          <div className="space-y-1">
            <h2
              id="energy-settings-title"
              className="font-display text-lg sm:text-xl font-bold text-[#3B2E26] dark:text-[#F6EEE4]"
            >
              Tetapan Profil Tenaga Harian
            </h2>
            <p className="text-xs sm:text-sm text-[#6B5A4E] dark:text-[#B8A89A]">
              Sesuaikan waktu tenaga puncak mengikut rutin tidur dan waktu bangun terbaru anda.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup tetapan profil tenaga"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-2xl text-[#6B5A4E] dark:text-[#B8A89A] hover:bg-[#F3E9DB] dark:hover:bg-[#312720] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* Section 1: Latest Sleep Routine */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Moon className="w-4 h-4 text-[#6FA69A]" />
                <h3 className="font-display text-base font-bold text-[#3B2E26] dark:text-[#F6EEE4]">
                  Rutin Tidur Terbaru
                </h3>
              </div>
              <p className="text-xs font-mono tabular-nums text-[#6B5A4E] dark:text-[#B8A89A]">
                {circadian.sleepHoursFormatted} · ~{circadian.sleepCyclesApprox} kitaran ·{' '}
                <span
                  className={
                    circadian.sleepQuality === 'optimal'
                      ? 'text-[#4E8577] dark:text-[#8EC8B9] font-semibold'
                      : circadian.sleepQuality === 'sederhana'
                        ? 'text-[#B87B28] dark:text-[#E8B769] font-semibold'
                        : 'text-[#C85A32] dark:text-[#F09A7A] font-semibold'
                  }
                >
                  {circadian.sleepQualityLabel}
                </span>
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label
                  htmlFor="modal-bed-time"
                  className="block text-xs font-semibold text-[#5A4B40] dark:text-[#D5C3B4] mb-1.5"
                >
                  Waktu Tidur
                </label>
                <input
                  id="modal-bed-time"
                  type="time"
                  value={bedTime}
                  onChange={(e) => applySleepRoutine(e.target.value, recommendedWake)}
                  className="w-full min-h-[44px] px-3.5 py-2 font-mono tabular-nums text-sm text-[#3B2E26] dark:text-[#F6EEE4] bg-[#FDF7EE] dark:bg-[#191411] border border-[#EBDCCB] dark:border-[#3E332A] rounded-2xl focus:outline-none focus:border-[#EE855E]"
                />
              </div>

              <div>
                <label
                  htmlFor="modal-wake-time"
                  className="block text-xs font-semibold text-[#5A4B40] dark:text-[#D5C3B4] mb-1.5"
                >
                  Waktu Bangun
                </label>
                <input
                  id="modal-wake-time"
                  type="time"
                  value={recommendedWake}
                  onChange={(e) => applySleepRoutine(bedTime, e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 font-mono tabular-nums text-sm text-[#3B2E26] dark:text-[#F6EEE4] bg-[#FDF7EE] dark:bg-[#191411] border border-[#EBDCCB] dark:border-[#3E332A] rounded-2xl focus:outline-none focus:border-[#EE855E]"
                />
              </div>

              <div>
                <label
                  htmlFor="modal-first-commit"
                  className="block text-xs font-semibold text-[#5A4B40] dark:text-[#D5C3B4] mb-1.5"
                >
                  Aktiviti Pertama
                </label>
                <input
                  id="modal-first-commit"
                  type="time"
                  value={firstCommitment}
                  onChange={(e) => setFirstCommitment(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 font-mono tabular-nums text-sm text-[#3B2E26] dark:text-[#F6EEE4] bg-[#FDF7EE] dark:bg-[#191411] border border-[#EBDCCB] dark:border-[#3E332A] rounded-2xl focus:outline-none focus:border-[#EE855E]"
                />
              </div>
            </div>

            {/* 90-Minute Sleep Cycle Quick Presets */}
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-[#7A6A5E] dark:text-[#A9988A]">
                Pilih kitaran tidur 90 minit (termasuk 15 minit masa lelap):
              </p>
              <div className="grid grid-cols-3 gap-2.5">
                {cyclePresets.map((preset) => {
                  const selected = recommendedWake === preset.wakeTime;
                  return (
                    <button
                      key={preset.cycles}
                      type="button"
                      onClick={() => applySleepRoutine(bedTime, preset.wakeTime, true)}
                      className={`min-h-[56px] p-3 rounded-2xl border text-start transition-colors cursor-pointer ${
                        selected
                          ? 'border-[#EE855E] bg-[#FAD7C7]/45 dark:bg-[#EE855E]/20'
                          : 'border-[#EFE3D1] dark:border-[#3A3027] bg-[#FDF7EE] dark:bg-[#191411] hover:border-[#DFCBB5] dark:hover:border-[#524438]'
                      }`}
                    >
                      <p className="font-mono tabular-nums text-base sm:text-lg font-bold text-[#3B2E26] dark:text-[#F6EEE4]">
                        {preset.wakeTime}
                      </p>
                      <p className="text-xs text-[#6B5A4E] dark:text-[#B8A89A] font-mono tabular-nums">
                        {preset.cycles} kitaran · {preset.hours}j
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <hr className="border-[#EFE3D1] dark:border-[#3A3027]" />

          {/* Section 2: Peak Energy Window Adjustment */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-[#EE855E]" />
                <h3 className="font-display text-base font-bold text-[#3B2E26] dark:text-[#F6EEE4]">
                  Waktu Tenaga Puncak
                </h3>
              </div>

              <label className="inline-flex items-center gap-2.5 min-h-[40px] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={autoSync}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setAutoSync(checked);
                    if (checked) handleSyncPeakNow();
                  }}
                  className="w-4 h-4 accent-[#EE855E] rounded cursor-pointer"
                />
                <span className="text-xs sm:text-sm font-medium text-[#5A4B40] dark:text-[#D5C3B4]">
                  Auto-sesuai ikut rutin tidur
                </span>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="modal-peak-start"
                  className="block text-xs font-semibold text-[#5A4B40] dark:text-[#D5C3B4] mb-1.5"
                >
                  Mula Tenaga Puncak
                </label>
                <input
                  id="modal-peak-start"
                  type="time"
                  value={peakStart}
                  onChange={(e) => {
                    setPeakStart(e.target.value);
                    setAutoSync(false);
                  }}
                  className="w-full min-h-[44px] px-3.5 py-2 font-mono tabular-nums text-sm font-semibold text-[#3B2E26] dark:text-[#F6EEE4] bg-[#FDF7EE] dark:bg-[#191411] border border-[#EBDCCB] dark:border-[#3E332A] rounded-2xl focus:outline-none focus:border-[#EE855E]"
                />
              </div>

              <div>
                <label
                  htmlFor="modal-peak-end"
                  className="block text-xs font-semibold text-[#5A4B40] dark:text-[#D5C3B4] mb-1.5"
                >
                  Tamat Tenaga Puncak
                </label>
                <input
                  id="modal-peak-end"
                  type="time"
                  value={peakEnd}
                  onChange={(e) => {
                    setPeakEnd(e.target.value);
                    setAutoSync(false);
                  }}
                  className="w-full min-h-[44px] px-3.5 py-2 font-mono tabular-nums text-sm font-semibold text-[#3B2E26] dark:text-[#F6EEE4] bg-[#FDF7EE] dark:bg-[#191411] border border-[#EBDCCB] dark:border-[#3E332A] rounded-2xl focus:outline-none focus:border-[#EE855E]"
                />
              </div>
            </div>

            {/* Circadian Recommendation + 1-Tap Sync */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-[#FDF7EE] dark:bg-[#191411] border border-[#EFE3D1] dark:border-[#3A3027]">
              <div className="space-y-1 text-xs sm:text-sm text-[#5A4B40] dark:text-[#D5C3B4]">
                <p className="font-semibold text-[#3B2E26] dark:text-[#F6EEE4]">
                  Cadangan ritma biologi:{' '}
                  <span className="font-mono tabular-nums text-[#D96B43] dark:text-[#F49A76]">
                    {circadian.peakStart} – {circadian.peakEnd}
                  </span>
                </p>
                <p className="leading-relaxed text-[#6B5A4E] dark:text-[#B8A89A]">
                  {circadian.summary}
                </p>
              </div>
              <button
                type="button"
                onClick={handleSyncPeakNow}
                className="min-h-[44px] px-4 py-2 rounded-2xl text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 inline-flex items-center justify-center gap-2 cursor-pointer border border-[#EE855E] text-[#D96B43] dark:text-[#F49A76] hover:bg-[#EE855E] hover:text-white"
              >
                <RefreshCw className="w-4 h-4" />
                <span>
                  {isSyncedWithSleep ? 'Diselaras Ikut Tidur' : 'Sesuaikan Ikut Tidur'}
                </span>
              </button>
            </div>

            {/* Visual Daytime Circadian Bar (05:00 – 23:00) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-[#6B5A4E] dark:text-[#B8A89A]">
                <span className="font-medium">Peta Tenaga Harian</span>
                <span className="font-mono tabular-nums">
                  Bangun {recommendedWake} · Puncak {peakStart}–{peakEnd} · Rehat {circadian.dipStart}–{circadian.dipEnd}
                </span>
              </div>
              <div className="relative h-4 w-full rounded-full bg-[#EFE3D1] dark:bg-[#322923] overflow-hidden">
                {/* Post-lunch natural dip */}
                <div
                  className="absolute top-0 bottom-0 bg-[#B6C9C3] dark:bg-[#49635B]"
                  style={{
                    left: `${timelineMetrics.dipLeft}%`,
                    width: `${timelineMetrics.dipWidth}%`,
                  }}
                  title={`Fasa rehat semula jadi: ${circadian.dipStart}–${circadian.dipEnd}`}
                />
                {/* Peak focus window */}
                <div
                  className="absolute top-0 bottom-0 bg-[#EE855E] rounded-full"
                  style={{
                    left: `${timelineMetrics.peakLeft}%`,
                    width: `${timelineMetrics.peakWidth}%`,
                  }}
                  title={`Waktu tenaga puncak: ${peakStart}–${peakEnd}`}
                />
                {/* Wake marker */}
                <div
                  className="absolute top-0 bottom-0 w-1 bg-[#3B2E26] dark:bg-[#F6EEE4]"
                  style={{ left: `${timelineMetrics.wakePct}%` }}
                  title={`Waktu bangun: ${recommendedWake}`}
                />
              </div>
              <div className="flex justify-between text-[11px] font-mono tabular-nums text-[#7A6A5E] dark:text-[#A9988A]">
                <span>05:00</span>
                <span>09:00</span>
                <span>13:00</span>
                <span>17:00</span>
                <span>21:00</span>
                <span>23:00</span>
              </div>
            </div>
          </div>

          <hr className="border-[#EFE3D1] dark:border-[#3A3027]" />

          {/* Section 3: Daily Energy Slots */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Sun className="w-4 h-4 text-[#D69B3A]" />
              <h3 className="font-display text-base font-bold text-[#3B2E26] dark:text-[#F6EEE4]">
                Tahap Tenaga Mengikut Sesi
              </h3>
            </div>

            <div className="divide-y divide-[#F2E7D8] dark:divide-[#322923]">
              {(
                [
                  {
                    id: 'pagi' as const,
                    label: 'Pagi',
                    window: '07:00 – 12:00',
                    val: pagi,
                    set: setPagi,
                  },
                  {
                    id: 'tengahHari' as const,
                    label: 'Tengah Hari',
                    window: '12:00 – 15:00',
                    val: tengahHari,
                    set: setTengahHari,
                  },
                  {
                    id: 'petang' as const,
                    label: 'Petang',
                    window: '15:00 – 18:30',
                    val: petang,
                    set: setPetang,
                  },
                ] as const
              ).map((slot) => (
                <div
                  key={slot.id}
                  className="py-3 first:pt-1 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div>
                    <p className="text-sm font-semibold text-[#3B2E26] dark:text-[#F6EEE4]">
                      {slot.label}
                    </p>
                    <p className="text-xs font-mono tabular-nums text-[#7A6A5E] dark:text-[#A9988A]">
                      {slot.window}
                    </p>
                  </div>
                  <div className="inline-flex items-center gap-1 p-1 bg-[#F3E9DB] dark:bg-[#191411] rounded-2xl self-start sm:self-auto">
                    {ENERGY_LEVELS.map((lvl) => (
                      <button
                        key={lvl.id}
                        type="button"
                        onClick={() => slot.set(lvl.id)}
                        className={`min-h-[38px] px-3.5 py-1.5 text-xs sm:text-sm font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          slot.val === lvl.id
                            ? 'bg-[#EE855E] text-white'
                            : 'text-[#6B5A4E] dark:text-[#B8A89A] hover:text-[#3B2E26] dark:hover:text-[#F6EEE4]'
                        }`}
                      >
                        {lvl.label}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {hasScheduleTasks && (
            <label className="flex items-start gap-3 p-3.5 rounded-2xl bg-[#FDF7EE] dark:bg-[#191411] border border-[#EFE3D1] dark:border-[#3A3027] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={alignOnSave}
                onChange={(e) => setAlignOnSave(e.target.checked)}
                className="mt-0.5 w-4 h-4 accent-[#6FA69A] rounded cursor-pointer"
              />
              <span className="text-xs sm:text-sm text-[#5A4B40] dark:text-[#D5C3B4] leading-relaxed">
                Susun semula tugasan utama dan berkeperluan tenaga tinggi ke dalam waktu puncak{' '}
                <span className="font-mono tabular-nums font-semibold text-[#3B2E26] dark:text-[#F6EEE4]">
                  {peakStart}–{peakEnd}
                </span>{' '}
                selepas simpan.
              </span>
            </label>
          )}
        </div>

        {/* Sticky Bottom Action Bar */}
        <div className="px-6 py-4 border-t border-[#EFE3D1] dark:border-[#3A3027] bg-[#FFF9F1] dark:bg-[#221B16] flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3">
          <div className="hidden sm:flex items-center gap-2 text-xs text-[#7A6A5E] dark:text-[#A9988A] font-mono tabular-nums">
            <AlarmClock className="w-4 h-4 text-[#6FA69A]" />
            <span>
              Tidur {bedTime} → Bangun {recommendedWake} · Puncak {peakStart}–{peakEnd}
            </span>
          </div>
          <div className="flex items-center justify-end gap-2.5 w-full sm:w-auto">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2 text-sm font-semibold text-[#6B5A4E] dark:text-[#B8A89A] hover:bg-[#F3E9DB] dark:hover:bg-[#312720] rounded-2xl transition-colors whitespace-nowrap cursor-pointer"
            >
              Tutup
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="flex-1 sm:flex-initial min-h-[44px] px-5 py-2 text-sm font-semibold text-white bg-[#EE855E] hover:bg-[#DF724A] rounded-2xl transition-colors whitespace-nowrap inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>
                {alignOnSave && hasScheduleTasks
                  ? 'Simpan & Susun Jadual'
                  : 'Simpan Profil Tenaga'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
