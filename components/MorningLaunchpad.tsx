'use client';

import React, { useMemo } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Circle,
  Clock,
  Compass,
  Plus,
  ShieldCheck,
  Users,
  Zap,
} from 'lucide-react';
import type {
  CarryItem,
  DepartureConfig,
  EnergyLevel,
  EnergyProfile,
  FamilyTask,
  HygieneItem,
  NavSection,
  ScheduleItem,
} from '@/lib/types';

interface MorningLaunchpadProps {
  currentTimeStr: string;
  departure: DepartureConfig;
  recommendedDeparture: string;
  schedule: ScheduleItem[];
  carryItems: CarryItem[];
  hygieneItems: HygieneItem[];
  familyTasks: FamilyTask[];
  energy: EnergyProfile;
  onToggleSchedule: (id: string) => void;
  onUpdateEnergy?: (partial: Partial<EnergyProfile>) => void;
  onOpenQuickAdd?: () => void;
  onNavigate: (section: NavSection) => void;
}

function parseMinutes(hhmm: string): number | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec((hhmm || '').trim());
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

function getActivePeriod(currentTimeStr: string): {
  key: 'pagi' | 'tengahHari' | 'petang';
  label: string;
} {
  const mins = parseMinutes(currentTimeStr) ?? 480;
  if (mins < 720) return { key: 'pagi', label: 'Tenaga Pagi' };
  if (mins < 900) return { key: 'tengahHari', label: 'Tenaga Tengah Hari' };
  return { key: 'petang', label: 'Tenaga Petang' };
}

const ENERGY_CHOICES: Array<{ id: EnergyLevel; label: string }> = [
  { id: 'rendah', label: 'Rendah' },
  { id: 'sederhana', label: 'Sederhana' },
  { id: 'tinggi', label: 'Tinggi' },
];

export default function MorningLaunchpad({
  currentTimeStr,
  departure,
  recommendedDeparture,
  schedule,
  carryItems,
  hygieneItems,
  familyTasks,
  energy,
  onToggleSchedule,
  onUpdateEnergy,
  onOpenQuickAdd,
  onNavigate,
}: MorningLaunchpadProps) {
  const activePeriod = useMemo(() => getActivePeriod(currentTimeStr), [currentTimeStr]);
  const activeEnergyLevel = energy[activePeriod.key];

  const departureStatus = useMemo(() => {
    if (!departure.destination.trim()) {
      return {
        headline: 'Belum ditetapkan',
        subtext: 'Tetapkan destinasi untuk kiraan masa bertolak',
        tone: 'neutral' as const,
      };
    }
    const nowMin = parseMinutes(currentTimeStr);
    const depMin = parseMinutes(recommendedDeparture);
    if (nowMin === null || depMin === null) {
      return {
        headline: recommendedDeparture,
        subtext: `Ke ${departure.destination}`,
        tone: 'calm' as const,
      };
    }
    const diff = depMin - nowMin;
    if (diff < 0) {
      return {
        headline: 'Masa bertolak lepas',
        subtext: `Cadangan ${recommendedDeparture} · Ke ${departure.destination}`,
        tone: 'urgent' as const,
      };
    }
    if (diff <= 20) {
      return {
        headline: `${diff} minit lagi`,
        subtext: `Bertolak ${recommendedDeparture} · Ke ${departure.destination}`,
        tone: 'warn' as const,
      };
    }
    const hrs = Math.floor(diff / 60);
    const rem = diff % 60;
    const label = hrs > 0 ? `${hrs}j ${rem}m lagi` : `${rem} minit lagi`;
    return {
      headline: label,
      subtext: `Bertolak ${recommendedDeparture} · Ke ${departure.destination}`,
      tone: 'calm' as const,
    };
  }, [currentTimeStr, departure.destination, recommendedDeparture]);

  const topThreeTasks = useMemo(() => {
    const sorted = [...schedule].sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      if (a.priority !== b.priority) return a.priority === 'utama' ? -1 : 1;
      return a.time.localeCompare(b.time);
    });
    return sorted.slice(0, 3);
  }, [schedule]);

  const carryReady = carryItems.filter((c) => c.checked).length;
  const hygieneReady = hygieneItems.filter((h) => h.completedToday).length;
  const familyReady = familyTasks.filter((f) => f.done).length;

  return (
    <section className="rounded-3xl border border-[#EFE3D1] dark:border-[#3A3027] bg-[#FFF9F1] dark:bg-[#231D19] p-5 sm:p-6 shadow-[0_6px_20px_rgba(92,70,50,0.06)] space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg sm:text-xl font-bold text-[#3B2E26] dark:text-[#F6EEE4]">
            Morning Glow - Pelancar Pagi 30 Saat
          </h2>
          <p className="text-xs sm:text-sm text-[#7A6A5E] dark:text-[#B9A99B]">
            Tiga tindakan paling penting, kiraan masa bertolak, dan semak tenaga dalam satu pandangan.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onOpenQuickAdd && (
            <button
              type="button"
              onClick={onOpenQuickAdd}
              className="inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#EE855E] hover:bg-[#DF724A] rounded-2xl shadow-[0_4px_10px_rgba(238,133,94,0.28)] transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Pantas</span>
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Top 3 Priority Checklist */}
        <div className="lg:col-span-7 rounded-2xl border border-[#EFE3D1] dark:border-[#3A3027] bg-[#FDF7EE] dark:bg-[#1B1613] p-4 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[#6B5A4E] dark:text-[#B9A99B]">
              Top 3 Fokus Hari Ini
            </span>
            <button
              type="button"
              onClick={() => onNavigate('jadual')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#5C8F83] dark:text-[#8EC8B9] hover:underline cursor-pointer"
            >
              <span>Semua ({schedule.length})</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {topThreeTasks.length === 0 ? (
            <div className="py-5 text-center space-y-2">
              <p className="text-sm font-semibold text-[#3B2E26] dark:text-[#F6EEE4]">
                Belum ada aktiviti untuk hari ini
              </p>
              <p className="text-xs text-[#7A6A5E] dark:text-[#B9A99B]">
                Gunakan Tambah Pantas atau pilih templat rutin di tab Jadual.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[#EFE3D1] dark:divide-[#2D251F]">
              {topThreeTasks.map((item) => (
                <li key={item.id} className="py-2.5 first:pt-0 last:pb-0">
                  <button
                    type="button"
                    onClick={() => onToggleSchedule(item.id)}
                    className="w-full flex items-center gap-3 text-start min-h-[40px] cursor-pointer group"
                  >
                    {item.completed ? (
                      <CheckCircle2 className="w-5 h-5 text-[#5C8F83] shrink-0" />
                    ) : (
                      <Circle className="w-5 h-5 text-[#B4A394] group-hover:text-[#EE855E] shrink-0 transition-colors" />
                    )}
                    <span className="font-mono tabular-nums text-xs font-semibold text-[#7A6A5E] dark:text-[#A9988A] w-12 shrink-0">
                      {item.time}
                    </span>
                    <span
                      className={`text-sm font-semibold flex-1 min-w-0 truncate ${
                        item.completed
                          ? 'line-through text-[#9A897A]'
                          : 'text-[#3B2E26] dark:text-[#F6EEE4]'
                      }`}
                    >
                      {item.title}
                    </span>
                    {item.priority === 'utama' && !item.completed && (
                      <span className="text-xs font-bold text-[#C85A32] dark:text-[#F49A76] shrink-0">
                        Utama
                      </span>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Right Column: Live Countdown + 1-Tap Energy Check-in */}
        <div className="lg:col-span-5 flex flex-col gap-3">
          <button
            type="button"
            onClick={() => onNavigate('persediaan')}
            className={`text-start rounded-2xl border p-4 transition-colors cursor-pointer space-y-1.5 ${
              departureStatus.tone === 'urgent'
                ? 'bg-[#FDF1EE] dark:bg-[#361F1C] border-[#F0C2BA] dark:border-[#6B332C]'
                : departureStatus.tone === 'warn'
                  ? 'bg-[#FFF4D6] dark:bg-[#302514] border-[#EED08E] dark:border-[#5E4720]'
                  : 'bg-[#E5EFF5] dark:bg-[#1B262E] border-[#C1D4E0] dark:border-[#2F4352]'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#425A70] dark:text-[#A5C4DA]">
                <Clock className="w-3.5 h-3.5" />
                <span>Kiraan Bertolak</span>
              </span>
              <Compass className="w-4 h-4 text-[#4A7094] dark:text-[#8FB5D4]" />
            </div>
            <p className="font-display font-mono tabular-nums text-2xl font-bold text-[#273542] dark:text-[#F3EFEA]">
              {departureStatus.headline}
            </p>
            <p className="text-xs text-[#425A70] dark:text-[#B8CAD8] truncate">
              {departureStatus.subtext}
            </p>
          </button>

          {/* 1-Tap Energy Check-in */}
          <div className="rounded-2xl border border-[#EFE3D1] dark:border-[#3A3027] bg-[#FDF7EE] dark:bg-[#1B1613] p-4 space-y-2.5 flex-1">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#5A4B40] dark:text-[#D5C3B4]">
                <Zap className="w-3.5 h-3.5 text-[#EE855E]" />
                <span>Semak {activePeriod.label}</span>
              </span>
              <span className="text-xs font-mono tabular-nums text-[#7A6A5E] dark:text-[#A9988A]">
                {currentTimeStr}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {ENERGY_CHOICES.map((opt) => {
                const active = activeEnergyLevel === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onUpdateEnergy?.({ [activePeriod.key]: opt.id })}
                    className={`min-h-[38px] px-2 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#EE855E] text-white shadow-xs'
                        : 'bg-[#FFF9F1] dark:bg-[#251E19] text-[#5A4B40] dark:text-[#CBB8A8] border border-[#EBDCCB] dark:border-[#3A3027] hover:bg-[#F5E9D9] dark:hover:bg-[#2E251F]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Compact Readiness Footer Strip */}
      <div className="grid grid-cols-3 gap-2.5 pt-1 border-t border-[#F2E7D8] dark:border-[#322923]">
        <button
          type="button"
          onClick={() => onNavigate('persediaan')}
          className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#FDF7EE] dark:bg-[#1B1613] hover:bg-[#F5E9D9] dark:hover:bg-[#2A221C] border border-[#EFE3D1] dark:border-[#322923] transition-colors cursor-pointer"
        >
          <span className="text-xs font-semibold text-[#5A4B40] dark:text-[#D5C3B4] truncate">
            Barang Dibawa
          </span>
          <span className="font-mono tabular-nums text-xs font-bold text-[#4E8577] dark:text-[#8EC8B9] shrink-0">
            {carryReady}/{carryItems.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('rutin_keluarga')}
          className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#FDF7EE] dark:bg-[#1B1613] hover:bg-[#F5E9D9] dark:hover:bg-[#2A221C] border border-[#EFE3D1] dark:border-[#322923] transition-colors cursor-pointer"
        >
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#5A4B40] dark:text-[#D5C3B4] truncate">
            <Users className="w-3.5 h-3.5 text-[#EE855E] shrink-0" />
            <span className="truncate">Keluarga</span>
          </span>
          <span className="font-mono tabular-nums text-xs font-bold text-[#C85A32] dark:text-[#F49A76] shrink-0">
            {familyReady}/{familyTasks.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('rutin_keluarga')}
          className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#FDF7EE] dark:bg-[#1B1613] hover:bg-[#F5E9D9] dark:hover:bg-[#2A221C] border border-[#EFE3D1] dark:border-[#322923] transition-colors cursor-pointer"
        >
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#5A4B40] dark:text-[#D5C3B4] truncate">
            <ShieldCheck className="w-3.5 h-3.5 text-[#5C8F83] shrink-0" />
            <span className="truncate">Penjagaan Diri</span>
          </span>
          <span className="font-mono tabular-nums text-xs font-bold text-[#4E8577] dark:text-[#8EC8B9] shrink-0">
            {hygieneReady}/{hygieneItems.length}
          </span>
        </button>
      </div>
    </section>
  );
}
