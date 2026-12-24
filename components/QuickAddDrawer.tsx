'use client';

import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Briefcase,
  CalendarClock,
  Check,
  Repeat,
  ShoppingBag,
  Users,
  X,
} from 'lucide-react';
import { RECURRENCE_LABELS } from '@/lib/routineTemplates';
import type {
  EnergyLevel,
  FamilyResource,
  FamilyTask,
  PriorityLevel,
  ScheduleItem,
  ScheduleRecurrence,
} from '@/lib/types';

interface QuickAddDrawerProps {
  open: boolean;
  selectedDate: string;
  defaultAlertMinutes: number;
  onClose: () => void;
  onAddSchedule: (item: Omit<ScheduleItem, 'id' | 'completed'>) => void;
  onAddFamilyTask: (task: Omit<FamilyTask, 'id' | 'done'>) => void;
  onAddCarry: (label: string) => void;
  onAddShoppingItem: (name: string, quantity: string) => void;
}

type QuickTab = 'jadual' | 'keluarga' | 'senarai';

function addMinutesToHHMM(hhmm: string, mins: number): string {
  const [h, m] = (hhmm || '09:00').split(':').map(Number);
  const total = (((h || 0) * 60 + (m || 0) + mins) % 1440 + 1440) % 1440;
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

export default function QuickAddDrawer({
  open,
  selectedDate,
  defaultAlertMinutes,
  onClose,
  onAddSchedule,
  onAddFamilyTask,
  onAddCarry,
  onAddShoppingItem,
}: QuickAddDrawerProps) {
  const [tab, setTab] = useState<QuickTab>('jadual');
  const [savedFeedback, setSavedFeedback] = useState<string | null>(null);

  // Schedule state
  const [title, setTitle] = useState('');
  const [time, setTime] = useState('09:00');
  const [durationMins, setDurationMins] = useState<number>(30);
  const [priority, setPriority] = useState<PriorityLevel>('utama');
  const [energyRequired, setEnergyRequired] = useState<EnergyLevel>('sederhana');
  const [recurrence, setRecurrence] = useState<ScheduleRecurrence>('sekali');

  // Family task state
  const [memberName, setMemberName] = useState('');
  const [familyTask, setFamilyTask] = useState('');
  const [familyTime, setFamilyTime] = useState('07:15');
  const [familyResource, setFamilyResource] = useState<FamilyResource>('bilik_air');

  // Carry / Shopping state
  const [itemText, setItemText] = useState('');
  const [itemMode, setItemMode] = useState<'carry' | 'shopping'>('carry');

  const flashSaved = (msg: string) => {
    setSavedFeedback(msg);
    setTimeout(() => {
      setSavedFeedback(null);
      onClose();
    }, 650);
  };

  const handleScheduleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAddSchedule({
      date: selectedDate,
      title: title.trim(),
      time,
      endTime: addMinutesToHHMM(time, durationMins),
      priority,
      energyRequired,
      category: priority === 'utama' ? 'kerja' : 'rutin',
      reminderEnabled: priority === 'utama',
      reminderMinutesBefore: defaultAlertMinutes,
      recurrence,
    });
    setTitle('');
    flashSaved(
      recurrence === 'sekali'
        ? 'Aktiviti ditambah ke jadual.'
        : `Aktiviti berulang (${RECURRENCE_LABELS[recurrence]}) ditambah!`
    );
  };

  const handleFamilySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!memberName.trim() || !familyTask.trim()) return;
    onAddFamilyTask({
      memberName: memberName.trim(),
      role: 'Ahli Keluarga',
      time: familyTime,
      endTime: addMinutesToHHMM(familyTime, 20),
      task: familyTask.trim(),
      resource: familyResource,
    });
    setFamilyTask('');
    flashSaved('Tugasan keluarga disimpan.');
  };

  const handleItemSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemText.trim()) return;
    if (itemMode === 'carry') {
      onAddCarry(itemText.trim());
      flashSaved('Ditambah ke senarai barang dibawa.');
    } else {
      onAddShoppingItem(itemText.trim(), '1 unit');
      flashSaved('Ditambah ke senarai beli-belah keluarga.');
    }
    setItemText('');
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Tambah Pantas"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#231A14]/45 backdrop-blur-[2px]"
          />

          <motion.div
            initial={{ opacity: 0, y: 28, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.98 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl bg-[#FFF9F1] dark:bg-[#231D19] border border-[#EFE3D1] dark:border-[#3A3027] shadow-2xl p-5 sm:p-6 space-y-5 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-[#3B2E26] dark:text-[#F6EEE4]">
                  Tambah Pantas
                </h2>
                <p className="text-xs text-[#7A6A5E] dark:text-[#B9A99B]">
                  Rekod aktiviti berulang, tugasan keluarga, atau barang dalam beberapa saat.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup"
                className="w-10 h-10 rounded-xl flex items-center justify-center text-[#7A6A5E] hover:text-[#3B2E26] dark:hover:text-[#F6EEE4] hover:bg-[#F3E9DB] dark:hover:bg-[#322923] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* 3-Mode Switcher */}
            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-[#F3E9DB] dark:bg-[#191411]">
              {(
                [
                  { id: 'jadual', label: 'Jadual', icon: CalendarClock },
                  { id: 'keluarga', label: 'Keluarga', icon: Users },
                  { id: 'senarai', label: 'Barang', icon: ShoppingBag },
                ] as const
              ).map((tItem) => {
                const Icon = tItem.icon;
                const active = tab === tItem.id;
                return (
                  <button
                    key={tItem.id}
                    type="button"
                    onClick={() => setTab(tItem.id)}
                    className={`min-h-[40px] flex items-center justify-center gap-1.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#FFF9F1] dark:bg-[#EE855E] text-[#3B2E26] dark:text-white shadow-xs'
                        : 'text-[#6B5A4E] dark:text-[#B8A89A]'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{tItem.label}</span>
                  </button>
                );
              })}
            </div>

            {savedFeedback && (
              <div className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[#DFEAD9] dark:bg-[#1E2E23] text-sm font-semibold text-[#2E5233] dark:text-[#B4DFB9]">
                <Check className="w-4 h-4 shrink-0" />
                <span>{savedFeedback}</span>
              </div>
            )}

            {tab === 'jadual' && (
              <form onSubmit={handleScheduleSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#5A4B40] dark:text-[#D5C3B4] mb-1.5">
                    Nama Aktiviti
                  </label>
                  <input
                    type="text"
                    autoFocus
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Cth: Mesyuarat pagi, Hantar anak, Senaman 20 minit"
                    className="w-full min-h-[44px] px-3.5 py-2 text-sm text-[#3B2E26] dark:text-[#F6EEE4] bg-[#FDF7EE] dark:bg-[#191411] border border-[#EBDCCB] dark:border-[#3A3027] rounded-xl focus:outline-none focus:border-[#EE855E]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#5A4B40] dark:text-[#D5C3B4] mb-1.5">
                      Masa Mula
                    </label>
                    <input
                      type="time"
                      value={time}
                      onChange={(e) => setTime(e.target.value)}
                      className="w-full min-h-[44px] px-3 py-2 font-mono tabular-nums text-sm text-[#3B2E26] dark:text-[#F6EEE4] bg-[#FDF7EE] dark:bg-[#191411] border border-[#EBDCCB] dark:border-[#3A3027] rounded-xl focus:outline-none focus:border-[#EE855E]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#5A4B40] dark:text-[#D5C3B4] mb-1.5">
                      Tempoh
                    </label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {[15, 30, 60].map((mins) => (
                        <button
                          key={mins}
                          type="button"
                          onClick={() => setDurationMins(mins)}
                          className={`min-h-[44px] rounded-xl font-mono text-xs font-bold cursor-pointer transition-colors ${
                            durationMins === mins
                              ? 'bg-[#3B2E26] dark:bg-[#EE855E] text-white'
                              : 'bg-[#FDF7EE] dark:bg-[#191411] text-[#5A4B40] dark:text-[#CBB8A8] border border-[#EBDCCB] dark:border-[#3A3027]'
                          }`}
                        >
                          {mins}m
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#5A4B40] dark:text-[#D5C3B4] mb-1.5">
                      Keutamaan
                    </label>
                    <div className="grid grid-cols-2 gap-1.5">
                      {(
                        [
                          { id: 'utama', label: 'Utama' },
                          { id: 'biasa', label: 'Biasa' },
                        ] as const
                      ).map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setPriority(p.id)}
                          className={`min-h-[40px] rounded-xl text-xs font-semibold cursor-pointer ${
                            priority === p.id
                              ? 'bg-[#EE855E] text-white'
                              : 'bg-[#FDF7EE] dark:bg-[#191411] text-[#5A4B40] dark:text-[#CBB8A8] border border-[#EBDCCB] dark:border-[#3A3027]'
                          }`}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#5A4B40] dark:text-[#D5C3B4] mb-1.5">
                      Tenaga Diperlukan
                    </label>
                    <select
                      value={energyRequired}
                      onChange={(e) => setEnergyRequired(e.target.value as EnergyLevel)}
                      className="w-full min-h-[40px] px-3 rounded-xl text-xs font-semibold text-[#3B2E26] dark:text-[#F6EEE4] bg-[#FDF7EE] dark:bg-[#191411] border border-[#EBDCCB] dark:border-[#3A3027] focus:outline-none focus:border-[#EE855E]"
                    >
                      <option value="tinggi">Tinggi</option>
                      <option value="sederhana">Sederhana</option>
                      <option value="rendah">Rendah</option>
                    </select>
                  </div>
                </div>

                {/* Recurrence Selector */}
                <div>
                  <label className="flex items-center gap-1.5 text-xs font-semibold text-[#5A4B40] dark:text-[#D5C3B4] mb-1.5">
                    <Repeat className="w-3.5 h-3.5 text-[#5C8F83]" />
                    <span>Kekerapan Ulangan (Automatik 7 Hari)</span>
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      ['sekali', 'harian', 'hari_bekerja', 'hujung_minggu'] as ScheduleRecurrence[]
                    ).map((rec) => (
                      <button
                        key={rec}
                        type="button"
                        onClick={() => setRecurrence(rec)}
                        className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold text-start cursor-pointer transition-colors ${
                          recurrence === rec
                            ? 'bg-[#DFEAD9] dark:bg-[#1E2E23] text-[#2D5033] dark:text-[#B4DFB9] border border-[#9DC3A4] dark:border-[#3A6347]'
                            : 'bg-[#FDF7EE] dark:bg-[#191411] text-[#5A4B40] dark:text-[#CBB8A8] border border-[#EBDCCB] dark:border-[#3A3027]'
                        }`}
                      >
                        {RECURRENCE_LABELS[rec]}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={!title.trim()}
                  className="w-full min-h-[46px] rounded-2xl bg-[#EE855E] hover:bg-[#DF724A] text-white text-sm font-semibold shadow-[0_4px_12px_rgba(238,133,94,0.3)] transition-colors cursor-pointer disabled:opacity-50"
                >
                  Simpan ke Jadual
                </button>
              </form>
            )}

            {tab === 'keluarga' && (
              <form onSubmit={handleFamilySubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#5A4B40] dark:text-[#D5C3B4] mb-1.5">
                      Ahli Keluarga
                    </label>
                    <input
                      type="text"
                      value={memberName}
                      onChange={(e) => setMemberName(e.target.value)}
                      placeholder="Cth: Ibu, Ayah, Aisyah"
                      className="w-full min-h-[44px] px-3.5 py-2 text-sm text-[#3B2E26] dark:text-[#F6EEE4] bg-[#FDF7EE] dark:bg-[#191411] border border-[#EBDCCB] dark:border-[#3A3027] rounded-xl focus:outline-none focus:border-[#EE855E]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#5A4B40] dark:text-[#D5C3B4] mb-1.5">
                      Masa
                    </label>
                    <input
                      type="time"
                      value={familyTime}
                      onChange={(e) => setFamilyTime(e.target.value)}
                      className="w-full min-h-[44px] px-3 py-2 font-mono text-sm text-[#3B2E26] dark:text-[#F6EEE4] bg-[#FDF7EE] dark:bg-[#191411] border border-[#EBDCCB] dark:border-[#3A3027] rounded-xl focus:outline-none focus:border-[#EE855E]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#5A4B40] dark:text-[#D5C3B4] mb-1.5">
                    Tugasan
                  </label>
                  <input
                    type="text"
                    value={familyTask}
                    onChange={(e) => setFamilyTask(e.target.value)}
                    placeholder="Cth: Guna bilik air, Siapkan bekal, Hantar ke sekolah"
                    className="w-full min-h-[44px] px-3.5 py-2 text-sm text-[#3B2E26] dark:text-[#F6EEE4] bg-[#FDF7EE] dark:bg-[#191411] border border-[#EBDCCB] dark:border-[#3A3027] rounded-xl focus:outline-none focus:border-[#EE855E]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#5A4B40] dark:text-[#D5C3B4] mb-1.5">
                    Ruang / Sumber Dikongsi
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                    {(
                      [
                        { id: 'bilik_air', label: 'Bilik Air' },
                        { id: 'dapur', label: 'Dapur' },
                        { id: 'kenderaan', label: 'Kenderaan' },
                        { id: 'umum', label: 'Umum' },
                      ] as const
                    ).map((res) => (
                      <button
                        key={res.id}
                        type="button"
                        onClick={() => setFamilyResource(res.id)}
                        className={`min-h-[38px] px-2.5 rounded-xl text-xs font-semibold cursor-pointer ${
                          familyResource === res.id
                            ? 'bg-[#6FA69A] text-white'
                            : 'bg-[#FDF7EE] dark:bg-[#191411] text-[#5A4B40] dark:text-[#CBB8A8] border border-[#EBDCCB] dark:border-[#3A3027]'
                        }`}
                      >
                        {res.label}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={!memberName.trim() || !familyTask.trim()}
                  className="w-full min-h-[46px] rounded-2xl bg-[#6FA69A] hover:bg-[#5B9185] text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50"
                >
                  Simpan Tugasan Keluarga
                </button>
              </form>
            )}

            {tab === 'senarai' && (
              <form onSubmit={handleItemSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setItemMode('carry')}
                    className={`min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                      itemMode === 'carry'
                        ? 'bg-[#3B2E26] dark:bg-[#EE855E] text-white'
                        : 'bg-[#FDF7EE] dark:bg-[#191411] text-[#5A4B40] dark:text-[#CBB8A8] border border-[#EBDCCB] dark:border-[#3A3027]'
                    }`}
                  >
                    <Briefcase className="w-3.5 h-3.5" />
                    <span>Barang Dibawa</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setItemMode('shopping')}
                    className={`min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                      itemMode === 'shopping'
                        ? 'bg-[#3B2E26] dark:bg-[#EE855E] text-white'
                        : 'bg-[#FDF7EE] dark:bg-[#191411] text-[#5A4B40] dark:text-[#CBB8A8] border border-[#EBDCCB] dark:border-[#3A3027]'
                    }`}
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span>Beli-Belah Keluarga</span>
                  </button>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#5A4B40] dark:text-[#D5C3B4] mb-1.5">
                    {itemMode === 'carry' ? 'Item untuk dibawa hari ini' : 'Item untuk dibeli'}
                  </label>
                  <input
                    type="text"
                    value={itemText}
                    onChange={(e) => setItemText(e.target.value)}
                    placeholder={
                      itemMode === 'carry'
                        ? 'Cth: Payung, Kad akses pejabat, Bekal air'
                        : 'Cth: Susu segar, Telur 1 papan, Roti gandum'
                    }
                    className="w-full min-h-[44px] px-3.5 py-2 text-sm text-[#3B2E26] dark:text-[#F6EEE4] bg-[#FDF7EE] dark:bg-[#191411] border border-[#EBDCCB] dark:border-[#3A3027] rounded-xl focus:outline-none focus:border-[#EE855E]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={!itemText.trim()}
                  className="w-full min-h-[46px] rounded-2xl bg-[#EE855E] hover:bg-[#DF724A] text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50"
                >
                  {itemMode === 'carry' ? 'Tambah Barang Dibawa' : 'Tambah ke Beli-Belah'}
                </button>
              </form>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
