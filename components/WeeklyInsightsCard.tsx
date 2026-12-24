'use client';

import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { BarChart3, Flame, TrendingUp, Zap } from 'lucide-react';
import type { DailyMetricRecord, EnergyProfile, HygieneItem, ScheduleItem } from '@/lib/types';

interface WeeklyInsightsCardProps {
  weeklyMetrics: DailyMetricRecord[];
  todayIso: string;
  todaySchedule: ScheduleItem[];
  hygieneItems: HygieneItem[];
  energy: EnergyProfile;
}

const DAY_LABELS = ['Ahd', 'Isn', 'Sel', 'Rab', 'Kha', 'Jum', 'Sab'];

function energyScore(level: 'rendah' | 'sederhana' | 'tinggi'): number {
  if (level === 'tinggi') return 92;
  if (level === 'sederhana') return 64;
  return 36;
}

function averageEnergyFromProfile(energy: EnergyProfile): number {
  return Math.round(
    (energyScore(energy.pagi) + energyScore(energy.tengahHari) + energyScore(energy.petang)) / 3
  );
}

interface TrendPoint {
  key: string;
  label: string;
  subLabel: string;
  completionPct: number;
  energyPct: number;
  taskPct: number;
  hygienePct: number;
  isCurrent: boolean;
}

export default function WeeklyInsightsCard({
  weeklyMetrics,
  todayIso,
  todaySchedule,
  hygieneItems,
  energy,
}: WeeklyInsightsCardProps) {
  const [range, setRange] = useState<'7d' | '30d'>('7d');
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  const todayTaskPct =
    todaySchedule.length > 0
      ? Math.round((todaySchedule.filter((s) => s.completed).length / todaySchedule.length) * 100)
      : 0;
  const todayHygienePct =
    hygieneItems.length > 0
      ? Math.round((hygieneItems.filter((h) => h.completedToday).length / hygieneItems.length) * 100)
      : 0;
  const todayEnergyAvg = useMemo(() => averageEnergyFromProfile(energy), [energy]);

  const points: TrendPoint[] = useMemo(() => {
    if (!todayIso) return [];
    const map = new Map<string, DailyMetricRecord>();
    weeklyMetrics.forEach((m) => map.set(m.date, m));
    const baseDate = new Date(`${todayIso}T00:00:00Z`);
    if (Number.isNaN(baseDate.getTime())) return [];

    const readDay = (iso: string, isToday: boolean) => {
      const rec = map.get(iso);
      if (isToday) {
        const comp =
          todaySchedule.length > 0 && hygieneItems.length > 0
            ? Math.round((todayTaskPct + todayHygienePct) / 2)
            : todaySchedule.length > 0
              ? todayTaskPct
              : todayHygienePct;
        return {
          completionPct: comp,
          taskPct: todayTaskPct,
          hygienePct: todayHygienePct,
          energyPct: todayEnergyAvg,
        };
      }
      if (!rec) {
        return { completionPct: 0, taskPct: 0, hygienePct: 0, energyPct: 0 };
      }
      const tPct = rec.totalTasks > 0 ? Math.round((rec.completedTasks / rec.totalTasks) * 100) : 0;
      const hPct =
        rec.hygieneTotal > 0 ? Math.round((rec.hygieneCompleted / rec.hygieneTotal) * 100) : 0;
      const comp =
        rec.totalTasks > 0 && rec.hygieneTotal > 0
          ? Math.round((tPct + hPct) / 2)
          : rec.totalTasks > 0
            ? tPct
            : hPct;
      return {
        completionPct: comp,
        taskPct: tPct,
        hygienePct: hPct,
        energyPct:
          typeof rec.avgEnergyScore === 'number'
            ? rec.avgEnergyScore
            : comp > 0
              ? Math.min(95, Math.max(45, Math.round(comp * 0.75 + 20)))
              : 0,
      };
    };

    if (range === '7d') {
      const list: TrendPoint[] = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date(baseDate);
        d.setUTCDate(baseDate.getUTCDate() - i);
        const iso = d.toISOString().slice(0, 10);
        const isToday = i === 0;
        const stats = readDay(iso, isToday);
        list.push({
          key: iso,
          label: DAY_LABELS[d.getUTCDay()],
          subLabel: `${String(d.getUTCDate()).padStart(2, '0')}/${String(d.getUTCMonth() + 1).padStart(2, '0')}`,
          ...stats,
          isCurrent: isToday,
        });
      }
      return list;
    }

    // 30-day view grouped into 6 clean 5-day blocks
    const blocks: TrendPoint[] = [];
    for (let blockIdx = 5; blockIdx >= 0; blockIdx--) {
      const endOffset = blockIdx * 5;
      const startOffset = endOffset + 4;
      let sumComp = 0;
      let sumTask = 0;
      let sumHyg = 0;
      let sumEng = 0;
      let activeDays = 0;

      const startD = new Date(baseDate);
      startD.setUTCDate(baseDate.getUTCDate() - startOffset);
      const endD = new Date(baseDate);
      endD.setUTCDate(baseDate.getUTCDate() - endOffset);

      for (let off = startOffset; off >= endOffset; off--) {
        const d = new Date(baseDate);
        d.setUTCDate(baseDate.getUTCDate() - off);
        const iso = d.toISOString().slice(0, 10);
        const stats = readDay(iso, off === 0);
        if (stats.completionPct > 0 || off === 0) {
          sumComp += stats.completionPct;
          sumTask += stats.taskPct;
          sumHyg += stats.hygienePct;
          sumEng += stats.energyPct;
          activeDays += 1;
        }
      }

      blocks.push({
        key: `b-${blockIdx}`,
        label: blockIdx === 0 ? 'Kini' : `B${6 - blockIdx}`,
        subLabel: `${String(startD.getUTCDate()).padStart(2, '0')}/${String(startD.getUTCMonth() + 1).padStart(2, '0')}–${String(endD.getUTCDate()).padStart(2, '0')}/${String(endD.getUTCMonth() + 1).padStart(2, '0')}`,
        completionPct: activeDays > 0 ? Math.round(sumComp / activeDays) : 0,
        taskPct: activeDays > 0 ? Math.round(sumTask / activeDays) : 0,
        hygienePct: activeDays > 0 ? Math.round(sumHyg / activeDays) : 0,
        energyPct: activeDays > 0 ? Math.round(sumEng / activeDays) : 0,
        isCurrent: blockIdx === 0,
      });
    }
    return blocks;
  }, [
    weeklyMetrics,
    todayIso,
    todaySchedule.length,
    hygieneItems.length,
    todayTaskPct,
    todayHygienePct,
    todayEnergyAvg,
    range,
  ]);

  const activePoint = useMemo(() => {
    return (
      points.find((p) => p.key === selectedKey) ||
      points[points.length - 1] ||
      null
    );
  }, [points, selectedKey]);

  const { avgConsistency, streakCount, bestPct } = useMemo(() => {
    const active = points.filter((p) => p.completionPct > 0);
    const avg =
      active.length > 0
        ? Math.round(active.reduce((s, x) => s + x.completionPct, 0) / active.length)
        : 0;
    const best = active.length > 0 ? Math.max(...active.map((x) => x.completionPct)) : 0;
    let streak = 0;
    for (let i = points.length - 1; i >= 0; i--) {
      if (points[i].completionPct > 0) streak += 1;
      else break;
    }
    return { avgConsistency: avg, streakCount: streak, bestPct: best };
  }, [points]);

  return (
    <section className="bg-[#FFF9F1] dark:bg-[#231C16] border border-[#EFE3D1] dark:border-[#3A3027] rounded-3xl p-5 sm:p-6 shadow-[0_4px_16px_rgba(92,70,50,0.04)] space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-base sm:text-lg font-bold text-[#3B2E26] dark:text-[#F5EDE4] flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-[#6FA69A]" />
            <span>Trend Tenaga vs Kadar Siap</span>
          </h2>
          <p className="text-xs text-[#7A6A5E] dark:text-[#B8A89A]">
            Bandingkan konsistensi tugasan &amp; tahap tenaga dalam {range === '7d' ? '7 hari' : '30 hari'} terkini.
          </p>
        </div>

        {/* 7d / 30d Range Toggle */}
        <div className="inline-flex p-1 rounded-xl bg-[#F3E9DB] dark:bg-[#191411] border border-[#E7D8C3] dark:border-[#3A3027]">
          {(
            [
              { id: '7d', label: '7 Hari' },
              { id: '30d', label: '30 Hari' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                setRange(opt.id);
                setSelectedKey(null);
              }}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                range === opt.id
                  ? 'bg-[#FFF9F1] dark:bg-[#EE855E] text-[#3B2E26] dark:text-white shadow-xs'
                  : 'text-[#6B5A4E] dark:text-[#B8A89A]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Compact 3-Metric Strip */}
      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-2xl bg-[#FDF7EE] dark:bg-[#1B1613] border border-[#EFE3D1] dark:border-[#322923] px-3 py-2">
          <p className="text-[11px] font-medium text-[#7A6A5E] dark:text-[#A9988A]">Purata</p>
          <p className="font-mono tabular-nums text-base font-bold text-[#3B2E26] dark:text-[#F6EEE4]">
            {avgConsistency}%
          </p>
        </div>
        <div className="rounded-2xl bg-[#FDF7EE] dark:bg-[#1B1613] border border-[#EFE3D1] dark:border-[#322923] px-3 py-2">
          <p className="text-[11px] font-medium text-[#7A6A5E] dark:text-[#A9988A]">Terbaik</p>
          <p className="font-mono tabular-nums text-base font-bold text-[#4E8577] dark:text-[#8EC8B9]">
            {bestPct}%
          </p>
        </div>
        <div className="rounded-2xl bg-[#FDF7EE] dark:bg-[#1B1613] border border-[#EFE3D1] dark:border-[#322923] px-3 py-2">
          <p className="text-[11px] font-medium text-[#7A6A5E] dark:text-[#A9988A] flex items-center gap-1">
            <Flame className="w-3 h-3 text-[#EE855E]" />
            <span>Rentak</span>
          </p>
          <p className="font-mono tabular-nums text-base font-bold text-[#C85A32] dark:text-[#F49A76]">
            {streakCount} {range === '7d' ? 'hr' : 'bl'}
          </p>
        </div>
      </div>

      {/* Interactive Dual-Bar Chart (Completion vs Energy) */}
      <div className="rounded-2xl bg-[#FDF7EE] dark:bg-[#1B1613] border border-[#EFE3D1] dark:border-[#322923] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold text-[#6B5A4E] dark:text-[#B8A89A]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#6FA69A]" />
            <span>Kadar Siap</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#EE855E]" />
            <span>Skor Tenaga</span>
          </span>
        </div>

        <div
          className={`grid ${range === '7d' ? 'grid-cols-7' : 'grid-cols-6'} gap-1.5 sm:gap-2 items-end h-28 pt-2`}
        >
          {points.map((pt) => {
            const isSelected = activePoint?.key === pt.key;
            return (
              <button
                key={pt.key}
                type="button"
                onClick={() => setSelectedKey(pt.key)}
                className={`flex flex-col items-center gap-1 h-full justify-end rounded-xl p-1 transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-[#F5E9D9] dark:bg-[#2C241D]'
                    : 'hover:bg-[#F5E9D9]/55 dark:hover:bg-[#261F19]'
                }`}
              >
                <div className="flex items-end justify-center gap-1 h-16 w-full">
                  <div className="w-2.5 sm:w-3 h-full rounded-md bg-[#EFE3D1] dark:bg-[#2E251F] flex items-end overflow-hidden">
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{ height: `${Math.max(8, pt.completionPct)}%` }}
                      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                      className="w-full rounded-md bg-[#6FA69A]"
                    />
                  </div>
                  <div className="w-2.5 sm:w-3 h-full rounded-md bg-[#EFE3D1] dark:bg-[#2E251F] flex items-end overflow-hidden">
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{ height: `${Math.max(8, pt.energyPct)}%` }}
                      transition={{ duration: 0.35, delay: 0.04, ease: [0.16, 1, 0.3, 1] }}
                      className="w-full rounded-md bg-[#EE855E]"
                    />
                  </div>
                </div>
                <span
                  className={`text-[11px] font-semibold ${
                    pt.isCurrent || isSelected
                      ? 'text-[#C85A32] dark:text-[#F49A76]'
                      : 'text-[#6B5A4E] dark:text-[#B8A89A]'
                  }`}
                >
                  {pt.label}
                </span>
              </button>
            );
          })}
        </div>

        {/* Selected Period Inspector */}
        {activePoint && (
          <div className="pt-2.5 border-t border-[#EFE3D1] dark:border-[#2E251F] flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-[#3B2E26] dark:text-[#F6EEE4] inline-flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5 text-[#5C8F83]" />
              <span>
                {activePoint.label} ({activePoint.subLabel})
              </span>
            </span>
            <div className="flex items-center gap-3 font-mono tabular-nums text-[#5A4B40] dark:text-[#D5C3B4]">
              <span>Tugasan {activePoint.taskPct}%</span>
              <span>Diri {activePoint.hygienePct}%</span>
              <span className="inline-flex items-center gap-0.5 text-[#C85A32] dark:text-[#F49A76] font-bold">
                <Zap className="w-3 h-3" />
                {activePoint.energyPct}%
              </span>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
