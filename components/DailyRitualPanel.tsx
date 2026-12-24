'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Heart,
  Moon,
  ShoppingBag,
  Sun,
  Sunset,
} from 'lucide-react';
import type {
  FamilyHomeHubState,
  NavSection,
  ScheduleItem,
} from '@/lib/types';

type RitualWindow = 'pagi' | 'petang' | 'malam';

interface DailyRitualPanelProps {
  recommendedDeparture: string;
  goal: string;
  scheduleForToday: ScheduleItem[];
  familyHomeHub?: FamilyHomeHubState;
  onAddQuickMemory?: (story: string) => void;
  onNavigate: (tab: NavSection) => void;
}

function detectRitualWindow(): RitualWindow {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) return 'pagi';
  if (hour >= 12 && hour < 19) return 'petang';
  return 'malam';
}

export default function DailyRitualPanel({
  recommendedDeparture,
  goal,
  scheduleForToday,
  familyHomeHub,
  onAddQuickMemory,
  onNavigate,
}: DailyRitualPanelProps) {
  const [selectedWindow, setSelectedWindow] = useState<RitualWindow>('pagi');
  const [memoryDraft, setMemoryDraft] = useState('');
  const [memorySaved, setMemorySaved] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSelectedWindow(detectRitualWindow());
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const pendingShopping = useMemo(
    () => (familyHomeHub?.shopping || []).filter((i) => !i.bought),
    [familyHomeHub?.shopping]
  );

  const completedToday = useMemo(
    () => scheduleForToday.filter((s) => s.completed).length,
    [scheduleForToday]
  );

  const totalToday = scheduleForToday.length;

  const remainingChores = useMemo(
    () => (familyHomeHub?.chores || []).filter((c) => !c.done).length,
    [familyHomeHub?.chores]
  );

  const handleSaveMemory = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = memoryDraft.trim();
    if (!cleaned || !onAddQuickMemory) return;
    onAddQuickMemory(cleaned);
    setMemoryDraft('');
    setMemorySaved(true);
    setTimeout(() => setMemorySaved(false), 2600);
  };

  const tabs: Array<{ id: RitualWindow; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'pagi', label: 'Pagi', icon: Sun },
    { id: 'petang', label: 'Petang', icon: Sunset },
    { id: 'malam', label: 'Malam', icon: Moon },
  ];

  return (
    <section className="rounded-3xl bg-[#FFF9F1] dark:bg-[#231C16] border border-[#EFE3D1] dark:border-[#3A3027] p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-base font-bold text-[#3B2E26] dark:text-[#F5EDE4]">
            Ritual 3 Waktu Hari Ini
          </h2>
          <p className="text-xs text-[#6B5A4E] dark:text-[#B8A89A]">
            Langkah pantas tanpa kos token AI untuk rutin pagi, pulang kerja &amp; tutup hari.
          </p>
        </div>

        <div className="inline-flex rounded-xl p-1 bg-[#F5ECDE] dark:bg-[#1B1511] border border-[#EBDCCB] dark:border-[#3A3027]">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = selectedWindow === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSelectedWindow(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#FFF9F1] dark:bg-[#2E251D] text-[#3B2E26] dark:text-[#F5EDE4] shadow-sm'
                    : 'text-[#6B5A4E] dark:text-[#B8A89A] hover:text-[#3B2E26] dark:hover:text-[#F5EDE4]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 text-[#EE855E]" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {selectedWindow === 'pagi' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="rounded-2xl bg-[#FDF7EE] dark:bg-[#1C1612] border border-[#EFE3D1] dark:border-[#3A3027] p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#6B5A4E] dark:text-[#B8A89A]">
              <Clock className="w-3.5 h-3.5 text-[#EE855E]" />
              <span>Cadangan Bertolak</span>
            </div>
            <p className="text-xl font-bold font-mono text-[#3B2E26] dark:text-[#F5EDE4] mt-1">
              {recommendedDeparture}
            </p>
            <button
              type="button"
              onClick={() => onNavigate('persediaan')}
              className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#C25D3A] dark:text-[#F09A7B] cursor-pointer"
            >
              <span>Semak Trafik</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          <div className="rounded-2xl bg-[#FDF7EE] dark:bg-[#1C1612] border border-[#EFE3D1] dark:border-[#3A3027] p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#6B5A4E] dark:text-[#B8A89A]">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#4E8577]" />
              <span>Progres Jadual</span>
            </div>
            <p className="text-xl font-bold font-mono text-[#3B2E26] dark:text-[#F5EDE4] mt-1">
              {completedToday}/{totalToday}
            </p>
            <button
              type="button"
              onClick={() => onNavigate('jadual')}
              className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#3F7164] dark:text-[#86C3B4] cursor-pointer"
            >
              <span>Buka Jadual</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          <div className="rounded-2xl bg-[#FDF7EE] dark:bg-[#1C1612] border border-[#EFE3D1] dark:border-[#3A3027] p-3.5">
            <p className="text-xs font-semibold text-[#6B5A4E] dark:text-[#B8A89A]">
              Fokus Utama Pagi
            </p>
            <p className="text-sm font-medium text-[#3B2E26] dark:text-[#F5EDE4] mt-1 line-clamp-2">
              {goal.trim() || 'Tetapkan satu matlamat ringkas hari ini.'}
            </p>
          </div>
        </div>
      )}

      {selectedWindow === 'petang' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="rounded-2xl bg-[#FDF7EE] dark:bg-[#1C1612] border border-[#EFE3D1] dark:border-[#3A3027] p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#3B2E26] dark:text-[#F5EDE4]">
                <ShoppingBag className="w-4 h-4 text-[#EE855E]" />
                <span>Beli Sebelum Pulang</span>
              </span>
              <span className="font-mono text-xs font-bold text-[#C25D3A] dark:text-[#F09A7B]">
                {pendingShopping.length} barang
              </span>
            </div>
            {pendingShopping.length > 0 ? (
              <ul className="space-y-1 text-xs text-[#5A4B40] dark:text-[#D4C5B9]">
                {pendingShopping.slice(0, 3).map((item) => (
                  <li key={item.id} className="truncate">
                    • {item.name} ({item.quantity})
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-[#6B5A4E] dark:text-[#B8A89A]">
                Tiada barang tertangguh dalam senarai beli-belah keluarga.
              </p>
            )}
            <button
              type="button"
              onClick={() => onNavigate('rutin_keluarga')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#C25D3A] dark:text-[#F09A7B] cursor-pointer"
            >
              <span>Urus Senarai Belanja</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          <div className="rounded-2xl bg-[#FDF7EE] dark:bg-[#1C1612] border border-[#EFE3D1] dark:border-[#3A3027] p-3.5 space-y-2">
            <p className="text-xs font-semibold text-[#3B2E26] dark:text-[#F5EDE4]">
              Semakan Rumah Sebelum Maghrib
            </p>
            <p className="text-xs text-[#6B5A4E] dark:text-[#B8A89A]">
              {remainingChores > 0
                ? `${remainingChores} kerja rumah masih menunggu giliran hari ini.`
                : 'Semua kerja rumah hari ini sudah selesai!'}
            </p>
            <button
              type="button"
              onClick={() => onNavigate('rutin_keluarga')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#3F7164] dark:text-[#86C3B4] cursor-pointer"
            >
              <span>Lihat Kerja Rumah</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </div>
      )}

      {selectedWindow === 'malam' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="rounded-2xl bg-[#FDF7EE] dark:bg-[#1C1612] border border-[#EFE3D1] dark:border-[#3A3027] p-3.5 space-y-1.5">
            <p className="text-xs font-semibold text-[#3B2E26] dark:text-[#F5EDE4]">
              Tutup Hari Dalam 60 Saat
            </p>
            <p className="text-xs text-[#6B5A4E] dark:text-[#B8A89A]">
              {completedToday} daripada {totalToday} tugasan selesai hari ini. Sediakan pakaian esok
              dan cas peranti di luar bilik tidur anak.
            </p>
          </div>

          <form
            onSubmit={handleSaveMemory}
            className="rounded-2xl bg-[#FDF7EE] dark:bg-[#1C1612] border border-[#EFE3D1] dark:border-[#3A3027] p-3.5 space-y-2"
          >
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#3B2E26] dark:text-[#F5EDE4]">
              <Heart className="w-3.5 h-3.5 text-[#EE855E]" />
              <span>Kapsul Memori 1-Baris</span>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={memoryDraft}
                onChange={(e) => setMemoryDraft(e.target.value)}
                placeholder="1 momen gembira hari ini..."
                maxLength={140}
                className="flex-1 min-w-0 rounded-xl border border-[#EBDCCB] dark:border-[#3A3027] bg-white dark:bg-[#1A1511] px-3 py-2 text-xs text-[#3B2E26] dark:text-[#F5EDE4] placeholder:text-[#9A897A] focus:outline-none focus:ring-2 focus:ring-[#EE855E]/40"
              />
              <button
                type="submit"
                disabled={!memoryDraft.trim()}
                className="px-3 py-2 rounded-xl bg-[#EE855E] hover:bg-[#DF724A] disabled:opacity-50 text-white text-xs font-semibold cursor-pointer shrink-0"
              >
                Simpan
              </button>
            </div>
            {memorySaved && (
              <p className="text-xs font-medium text-[#3F7164] dark:text-[#86C3B4]">
                Disimpan terus ke Arkib Kenangan Keluarga.
              </p>
            )}
          </form>
        </div>
      )}
    </section>
  );
}
