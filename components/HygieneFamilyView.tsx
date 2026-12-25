'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Circle,
  Cloud,
  Copy,
  Loader2,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { useI18n } from '@/lib/i18nContext';
import FamilyHomeSuite from './FamilyHomeSuite';
import FamilyRewardsBudgetCard from './FamilyRewardsBudgetCard';
import SummaryDownloadButtons from './SummaryDownloadButtons';
import type {
  AppLanguage,
  FamilyHomeHubState,
  FamilyResource,
  FamilyTask,
  HygieneItem,
  PlanTier,
} from '@/lib/types';

interface HygieneFamilyViewProps {
  hygieneItems: HygieneItem[];
  onToggleHygiene: (id: string) => void;
  onAddHygiene: (label: string) => void;
  onDeleteHygiene: (id: string) => void;
  familyTasks: FamilyTask[];
  onToggleFamilyTask: (id: string) => void;
  onAddFamilyTask: (task: Omit<FamilyTask, 'id' | 'done'>) => void;
  onDeleteFamilyTask: (id: string) => void;
  onResolveFamilyAI: () => Promise<void>;
  resolvingFamily: boolean;
  familySummary: string | null;
  aiError: string | null;
  user: User | null;
  onSignInGoogle: () => Promise<void>;
  familyRoomId: string;
  familyRoomName: string;
  familyMemberCount: number;
  familySyncLoading: boolean;
  familySyncMessage: string | null;
  onCreateFamilyRoom: (roomName: string) => Promise<void>;
  onJoinFamilyRoom: (code: string) => Promise<void>;
  familyHomeHub: FamilyHomeHubState;
  planTier: PlanTier;
  language: AppLanguage;
  onUpdateFamilyHomeHub: (updater: (prev: FamilyHomeHubState) => FamilyHomeHubState) => void;
  onTrackAiCall: () => void;
  onNavigatePlan: () => void;
  onOpenQuickAdd?: () => void;
  onDownloadSummaryPdf?: () => void;
  onDownloadSummaryText?: () => void;
}

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export default function HygieneFamilyView({
  hygieneItems,
  onToggleHygiene,
  onAddHygiene,
  onDeleteHygiene,
  familyTasks,
  onToggleFamilyTask,
  onAddFamilyTask,
  onDeleteFamilyTask,
  onResolveFamilyAI,
  resolvingFamily,
  familySummary,
  aiError,
  user,
  onSignInGoogle,
  familyRoomId,
  familyRoomName,
  familyMemberCount,
  familySyncLoading,
  familySyncMessage,
  onCreateFamilyRoom,
  onJoinFamilyRoom,
  familyHomeHub,
  planTier,
  language,
  onUpdateFamilyHomeHub,
  onTrackAiCall,
  onNavigatePlan,
  onOpenQuickAdd,
  onDownloadSummaryPdf,
  onDownloadSummaryText,
}: HygieneFamilyViewProps) {
  const { t, fmt } = useI18n();
  const [activeSubTab, setActiveSubTab] = useState<'suite' | 'hygiene'>('suite');
  const [newHabit, setNewHabit] = useState('');
  const [memberName, setMemberName] = useState('');
  const [time, setTime] = useState('07:10');
  const [endTime, setEndTime] = useState('07:30');
  const [taskDesc, setTaskDesc] = useState('');
  const [resource, setResource] = useState<FamilyResource>('bilik_air');
  const [newRoomName, setNewRoomName] = useState(familyRoomName || 'Family');
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);

  const activeJoinCode = familyRoomId ? familyRoomId.replace(/^fam_/, '') : '';

  const hygieneDoneCount = hygieneItems.filter((h) => h.completedToday).length;
  const hygienePercent =
    hygieneItems.length > 0 ? Math.round((hygieneDoneCount / hygieneItems.length) * 100) : 0;

  const { conflicts, conflictingIds } = useMemo(() => {
    const found: { message: string; resource: FamilyResource }[] = [];
    const ids = new Set<string>();
    const sorted = [...familyTasks].sort((a, b) => toMinutes(a.time) - toMinutes(b.time));

    for (let i = 0; i < sorted.length; i++) {
      for (let j = i + 1; j < sorted.length; j++) {
        const a = sorted[i];
        const b = sorted[j];
        if (a.resource === 'umum' || a.resource !== b.resource) continue;
        const aStart = toMinutes(a.time);
        const aEnd = toMinutes(a.endTime);
        const bStart = toMinutes(b.time);
        const bEnd = toMinutes(b.endTime);
        if (aStart < bEnd && bStart < aEnd) {
          ids.add(a.id);
          ids.add(b.id);
          found.push({
            resource: a.resource,
            message: `${t.resource[a.resource]}: ${a.memberName} (${a.time}–${a.endTime}) ↔ ${b.memberName} (${b.time}–${b.endTime})`,
          });
        }
      }
    }
    return { conflicts: found, conflictingIds: ids };
  }, [familyTasks, t.resource]);

  const sortedFamily = useMemo(
    () => [...familyTasks].sort((a, b) => toMinutes(a.time) - toMinutes(b.time)),
    [familyTasks]
  );

  const memberProgress = useMemo(() => {
    const map = new Map<string, { name: string; done: number; total: number }>();
    const addEntry = (rawName: string, isDone: boolean) => {
      const name = (rawName || 'Ahli').trim();
      const prev = map.get(name) || { name, done: 0, total: 0 };
      prev.total += 1;
      if (isDone) prev.done += 1;
      map.set(name, prev);
    };
    familyTasks.forEach((f) => addEntry(f.memberName, f.done));
    (familyHomeHub?.chores || []).forEach((c) => addEntry(c.assignee, c.done));
    return Array.from(map.values()).slice(0, 6);
  }, [familyTasks, familyHomeHub?.chores]);

  const handleAddHabitSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHabit.trim()) return;
    onAddHygiene(newHabit.trim());
    setNewHabit('');
  };

  const handleAddFamilySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!memberName.trim() || !taskDesc.trim()) return;
    onAddFamilyTask({
      memberName: memberName.trim(),
      role: t.familyView.memberLabel,
      time,
      endTime,
      task: taskDesc.trim(),
      resource,
    });
    setMemberName('');
    setTaskDesc('');
  };

  const handleCopyCode = async () => {
    if (!activeJoinCode) return;
    try {
      await navigator.clipboard.writeText(activeJoinCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-7">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#3B2E26] dark:text-[#F5EDE4] tracking-tight">
            {t.familyView.title}
          </h1>
          <p className="text-sm sm:text-[15px] text-[#7A6A5E] dark:text-[#B8A89A] leading-relaxed">
            {t.familyView.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start">
          {onDownloadSummaryPdf && onDownloadSummaryText && (
            <SummaryDownloadButtons
              compact
              onDownloadPdf={onDownloadSummaryPdf}
              onDownloadText={onDownloadSummaryText}
            />
          )}

          {/* Clean Top View Switcher */}
          <div className="inline-flex p-1 rounded-2xl bg-[#F3E8D8] dark:bg-[#231C16] border border-[#E7D8C3] dark:border-[#3A3027]">
            <button
              type="button"
              onClick={() => setActiveSubTab('suite')}
              className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl transition-colors cursor-pointer ${
                activeSubTab === 'suite'
                  ? 'bg-[#FFF9F1] dark:bg-[#EE855E] text-[#3B2E26] dark:text-white shadow-xs'
                  : 'text-[#6B5A4E] dark:text-[#B8A89A]'
              }`}
            >
              Keluarga, Anak &amp; Rumah (10 Modul)
            </button>
            <button
              type="button"
              onClick={() => setActiveSubTab('hygiene')}
              className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl transition-colors cursor-pointer ${
                activeSubTab === 'hygiene'
                  ? 'bg-[#FFF9F1] dark:bg-[#EE855E] text-[#3B2E26] dark:text-white shadow-xs'
                  : 'text-[#6B5A4E] dark:text-[#B8A89A]'
              }`}
            >
              Penjagaan Diri ({hygienePercent}%)
            </button>
          </div>
        </div>
      </div>

      {aiError && (
        <div className="p-4 rounded-2xl border border-[#F0C2BA] dark:border-[#6B332C] bg-[#FDF1EE] dark:bg-[#3A1E1B] text-sm text-[#9E3F34] dark:text-[#F5B0A6]">
          {aiError}
        </div>
      )}

      {activeSubTab === 'suite' && (
        <>
          {/* Compact Daily Family Coordination Strip */}
          <section className="rounded-3xl border border-[#EFE3D1] dark:border-[#3A3027] bg-[#FFF9F1] dark:bg-[#231C16] p-5 shadow-[0_4px_14px_rgba(92,70,50,0.04)] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-xl bg-[#FAD7C7] dark:bg-[#3A271E] flex items-center justify-center shrink-0">
                  <Users className="w-4 h-4 text-[#C85A32] dark:text-[#F49A76]" />
                </span>
                <div>
                  <h2 className="font-display text-base font-bold text-[#3B2E26] dark:text-[#F5EDE4]">
                    Koordinasi Keluarga Hari Ini
                  </h2>
                  <p className="text-xs text-[#7A6A5E] dark:text-[#B8A89A]">
                    Kemajuan tugasan setiap ahli &amp; status ruang dikongsi.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold ${
                    conflicts.length > 0
                      ? 'bg-[#FDF1EE] dark:bg-[#3A1E1B] text-[#9E3F34] dark:text-[#F5B0A6] border border-[#F0C2BA] dark:border-[#6B332C]'
                      : 'bg-[#DFEAD9] dark:bg-[#1E2E23] text-[#2E5233] dark:text-[#B4DFB9] border border-[#CEE0C6] dark:border-[#2F4A38]'
                  }`}
                >
                  {conflicts.length > 0 ? (
                    <>
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>{conflicts.length} Pertindihan Ruang</span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>Jadual Ruang Lancar</span>
                    </>
                  )}
                </span>

                {onOpenQuickAdd && (
                  <button
                    type="button"
                    onClick={onOpenQuickAdd}
                    className="inline-flex items-center gap-1.5 min-h-[36px] px-3.5 py-1.5 rounded-xl text-xs font-semibold text-white bg-[#EE855E] hover:bg-[#DF724A] transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Tambah Tugasan</span>
                  </button>
                )}
              </div>
            </div>

            {memberProgress.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                {memberProgress.map((m) => {
                  const pct = m.total > 0 ? Math.round((m.done / m.total) * 100) : 0;
                  return (
                    <div
                      key={m.name}
                      className="rounded-2xl border border-[#EFE3D1] dark:border-[#322923] bg-[#FDF7EE] dark:bg-[#1B1613] p-3 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-bold text-[#3B2E26] dark:text-[#F6EEE4] truncate">
                          {m.name}
                        </span>
                        <span className="font-mono tabular-nums text-xs font-semibold text-[#5C8F83] dark:text-[#8EC8B9] shrink-0">
                          {m.done}/{m.total}
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[#EFE3D1] dark:bg-[#312820] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#6FA69A] transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-[#7A6A5E] dark:text-[#B8A89A]">
                Belum ada tugasan ahli keluarga direkodkan hari ini. Tekan Tambah Tugasan untuk mula menyelaras.
              </p>
            )}
          </section>

          {/* Real-Time Family Cloud Sync Card */}
          <section className="rounded-3xl border border-[#CEE0C6] dark:border-[#2E4636] bg-[#DFEAD9] dark:bg-[#1E2B22] p-5 sm:p-6 space-y-3">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <span className="w-10 h-10 rounded-2xl bg-[#72A699] text-white flex items-center justify-center shrink-0">
                  <Cloud className="w-5 h-5" />
                </span>
                <div>
                  <h2 className="font-display text-base font-bold text-[#2D382E] dark:text-[#E2F0E4]">
                    {t.familyView.roomTitle}
                  </h2>
                  <p className="text-sm text-[#4A614C] dark:text-[#A9C7AD]">
                    {activeJoinCode
                      ? fmt(t.familyView.roomActiveDesc, {
                          name: familyRoomName,
                          count: familyMemberCount || 1,
                        })
                      : t.familyView.roomIdleDesc}
                  </p>
                </div>
              </div>

              {!user ? (
                <button
                  type="button"
                  onClick={onSignInGoogle}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#3B2E26] bg-white hover:bg-[#FDF7EE] border border-[#CFE0C7] rounded-2xl cursor-pointer self-start whitespace-nowrap"
                >
                  <ShieldCheck className="w-4 h-4 text-[#4285F4]" />
                  <span>{t.familyView.signInToShare}</span>
                </button>
              ) : activeJoinCode ? (
                <div className="flex items-center gap-2">
                  <span className="px-3.5 py-2 rounded-xl bg-[#FFF9F1] dark:bg-[#231C16] border border-[#BED1B7] dark:border-[#3A4D3E] font-mono text-sm font-bold text-[#2D382E] dark:text-[#E2F0E4]">
                    {t.familyView.codePrefix}: {activeJoinCode}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#6FA69A] hover:bg-[#5B9185] rounded-xl cursor-pointer"
                  >
                    <Copy className="w-4 h-4" />
                    <span>{copiedCode ? t.familyView.copied : t.familyView.copyCode}</span>
                  </button>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={newRoomName}
                    onChange={(e) => setNewRoomName(e.target.value)}
                    placeholder={t.familyView.familyNamePlaceholder}
                    className="px-3.5 py-2 text-sm text-[#3B2E26] dark:text-[#F5EDE4] bg-[#FFF9F1] dark:bg-[#1A1511] border border-[#BED1B7] dark:border-[#3A4D3E] rounded-xl w-40 focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={familySyncLoading}
                    onClick={() => void onCreateFamilyRoom(newRoomName)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#6FA69A] hover:bg-[#5B9185] rounded-xl cursor-pointer disabled:opacity-50"
                  >
                    {familySyncLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                    <span>{t.familyView.createRoom}</span>
                  </button>
                  <input
                    type="text"
                    value={joinCodeInput}
                    onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                    placeholder={t.familyView.joinCodePlaceholder}
                    maxLength={12}
                    className="px-3.5 py-2 font-mono text-sm text-[#3B2E26] dark:text-[#F5EDE4] bg-[#FFF9F1] dark:bg-[#1A1511] border border-[#BED1B7] dark:border-[#3A4D3E] rounded-xl w-32 uppercase focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={familySyncLoading || joinCodeInput.trim().length < 4}
                    onClick={() => void onJoinFamilyRoom(joinCodeInput.trim())}
                    className="px-4 py-2 text-sm font-semibold text-white bg-[#EE855E] hover:bg-[#DF724A] rounded-xl cursor-pointer disabled:opacity-50"
                  >
                    {t.familyView.joinBtn}
                  </button>
                </div>
              )}
            </div>

            {familySyncMessage && (
              <p className="text-sm font-medium text-[#39573C] dark:text-[#B4DFB9]">
                {familySyncMessage}
              </p>
            )}
          </section>

          {/* Daily-Habit Star Rewards & Simple Monthly Household Budget (RM 0 token cost) */}
          <FamilyRewardsBudgetCard
            familyHomeHub={familyHomeHub}
            onUpdateFamilyHomeHub={onUpdateFamilyHomeHub}
          />

          {/* 10-Module Keluarga, Anak & Rumah Tangga Interactive Suite */}
          <FamilyHomeSuite
            hub={familyHomeHub}
            planTier={planTier}
            language={language}
            onUpdateHub={onUpdateFamilyHomeHub}
            onTrackAiCall={onTrackAiCall}
            onNavigatePlan={onNavigatePlan}
          />
        </>
      )}

      {/* 1. Personal Hygiene Tracker (shown on Penjagaan Diri sub-tab) */}
      {activeSubTab === 'hygiene' && (
        (() => {
          const isLoading = !hygieneItems;
          const isEmpty = hygieneItems && hygieneItems.length === 0;
          if (isLoading) {
            return (
              <div className="p-4 space-y-4">
                <div className="animate-pulse h-24 bg-gray-200 dark:bg-gray-800 rounded-lg" />
                <div className="animate-pulse h-24 bg-gray-200 dark:bg-gray-800 rounded-lg" />
              </div>
            );
          }
          if (isEmpty) {
            return (
              <div className="p-8 text-center text-gray-500 dark:text-gray-400">
                {t.familyView.noHygieneData || 'Tiada data penjagaan diri dijumpai.'}
              </div>
            );
          }
          return null;
        })()
      )}
      {activeSubTab === 'hygiene' && !(!hygieneItems || hygieneItems.length === 0) && (
        <section className="bg-[#FFF9F1] dark:bg-[#231C16] border border-[#EFE3D1] dark:border-[#3A3027] rounded-3xl shadow-[0_4px_16px_rgba(92,70,50,0.04)] overflow-hidden">
        <div className="p-6 border-b border-[#F2E7D8] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-[#3B2E26]">
              {t.familyView.hygieneTitle}
            </h2>
            <p className="text-sm text-[#7A6A5E] mt-0.5 font-mono tabular-nums">
              {fmt(t.familyView.hygieneMeta, {
                done: hygieneDoneCount,
                total: hygieneItems.length,
                pct: hygienePercent,
              })}
            </p>
          </div>
          <div className="w-full sm:w-52 h-2.5 bg-[#F2E6D5] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#72A699] rounded-full transition-all duration-200"
              style={{ width: `${hygienePercent}%` }}
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-start border-collapse">
            <thead>
              <tr className="border-b border-[#F2E7D8] text-xs font-semibold text-[#8C7B6E]">
                <th className="py-3.5 ps-6 pe-3 w-16">{t.familyView.colToday}</th>
                <th className="py-3.5 px-3">{t.familyView.colRoutine}</th>
                {t.daysShort.map((day) => (
                  <th key={day} className="py-3.5 px-1.5 text-center w-11">
                    {day}
                  </th>
                ))}
                <th className="py-3.5 px-3 w-24 text-end">{t.familyView.colStreak}</th>
                <th className="py-3.5 ps-3 pe-6 w-16 text-end">{t.familyView.colRemove}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3E9DB] text-sm sm:text-[15px]">
              {hygieneItems.length === 0 ? (
                <tr>
                  <td colSpan={11} className="py-8 px-6 text-center text-sm text-[#7A6A5E]">
                    {t.familyView.hygieneEmpty}
                  </td>
                </tr>
              ) : (
                hygieneItems.map((item) => (
                  <tr key={item.id} className="hover:bg-[#FDF7EE] transition-colors">
                    <td className="py-3.5 ps-6 pe-3">
                      <button
                        type="button"
                        onClick={() => onToggleHygiene(item.id)}
                        aria-label={item.label}
                        className={`w-5 h-5 rounded-full flex items-center justify-center border transition-colors cursor-pointer ${
                          item.completedToday
                            ? 'bg-[#72A699] border-[#72A699] text-white'
                            : 'border-[#D9C9B6] bg-white text-transparent hover:border-[#EE855E]'
                        }`}
                      >
                        <Check className="w-3 h-3" />
                      </button>
                    </td>
                    <td className="py-3.5 px-3">
                      <span
                        className={
                          item.completedToday
                            ? 'text-[#A19184] line-through'
                            : 'font-semibold text-[#3B2E26]'
                        }
                      >
                        {item.label}
                      </span>
                    </td>
                    {item.history7Days.map((done, i) => (
                      <td key={i} className="py-3.5 px-1.5 text-center">
                        <span
                          className={`w-5 h-5 mx-auto rounded-full inline-flex items-center justify-center border ${
                            done
                              ? 'bg-[#72A699] border-[#72A699] text-white'
                              : 'bg-white border-[#E4D6C4] text-transparent'
                          }`}
                        >
                          <Check className="w-3 h-3" />
                        </span>
                      </td>
                    ))}
                    <td className="py-3.5 px-3 text-end font-mono tabular-nums text-sm font-semibold text-[#6B5A4E] whitespace-nowrap">
                      {fmt(t.overview.streakDays, { count: item.streak })}
                    </td>
                    <td className="py-3.5 ps-3 pe-6 text-end">
                      <button
                        type="button"
                        onClick={() => onDeleteHygiene(item.id)}
                        aria-label={item.label}
                        className="text-[#CEBEB0] hover:text-[#C45342] p-1 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <form
          onSubmit={handleAddHabitSubmit}
          className="px-6 py-4 bg-[#FDF7EE] border-t border-[#F2E7D8] flex flex-col sm:flex-row gap-2.5"
        >
          <input
            type="text"
            value={newHabit}
            onChange={(e) => setNewHabit(e.target.value)}
            placeholder={t.familyView.hygienePlaceholder}
            className="flex-1 min-w-0 px-4 py-2.5 text-sm text-[#3B2E26] bg-white border border-[#EBDCCB] rounded-xl focus:outline-none focus:border-[#72A699]"
          />
          <button
            type="submit"
            disabled={!newHabit.trim()}
            className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 text-sm font-semibold text-white bg-[#6FA69A] hover:bg-[#5B9185] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />
            <span>{t.familyView.addRoutineBtn}</span>
          </button>
        </form>
      </section>
      )}

      {/* 2. Morning Family Coordinator (AI Family Manager - Modul 1) */}
      {activeSubTab === 'suite' && (
      <section className="bg-[#FFF9F1] dark:bg-[#231C16] border border-[#EFE3D1] dark:border-[#3A3027] rounded-3xl shadow-[0_4px_16px_rgba(92,70,50,0.04)] overflow-hidden">
        <div className="p-6 border-b border-[#F2E7D8] dark:border-[#3A3027] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-[#3B2E26] dark:text-[#F5EDE4] flex items-center gap-2">
              <Users className="w-5 h-5 text-[#EE855E]" />
              <span>AI Family Manager · {t.familyView.coordTitle}</span>
            </h2>
            <p className="text-sm text-[#7A6A5E] dark:text-[#B8A89A] mt-0.5">
              {t.familyView.coordSubtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onResolveFamilyAI}
            disabled={resolvingFamily || familyTasks.length === 0}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#EE855E] hover:bg-[#DF724A] rounded-2xl shadow-[0_4px_10px_rgba(238,133,94,0.28)] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
          >
            {resolvingFamily ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <RefreshCw className="w-4 h-4" />
            )}
            <span>{t.familyView.resolveAiBtn}</span>
          </button>
        </div>

        {conflicts.length > 0 && (
          <div className="px-6 py-4 bg-[#FCE7B8]/70 border-b border-[#F0D395] space-y-1.5">
            <div className="flex items-center gap-2 text-sm font-bold text-[#8B5C15]">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{fmt(t.familyView.conflictBanner, { count: conflicts.length })}</span>
            </div>
            <ul className="space-y-1 text-sm text-[#734E18]">
              {conflicts.map((c, idx) => (
                <li key={idx}>• {c.message}</li>
              ))}
            </ul>
          </div>
        )}

        {conflicts.length === 0 && familyTasks.length > 0 && (
          <div className="px-6 py-3.5 bg-[#DFEAD9] border-b border-[#CEE0C6] text-sm font-medium text-[#39573C]">
            {t.familyView.noConflictBanner}
          </div>
        )}

        {familySummary && (
          <div className="px-6 py-3.5 bg-[#D6E3EB]/60 border-b border-[#C1D4E0] text-sm font-medium text-[#344B61]">
            {t.familyView.aiResolvedPrefix}: {familySummary}
          </div>
        )}

        <form
          onSubmit={handleAddFamilySubmit}
          className="px-6 py-4 bg-[#FDF7EE] border-b border-[#F2E7D8] grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
        >
          <div className="md:col-span-2">
            <label htmlFor="fam-name" className="block text-xs font-semibold text-[#5A4B40] mb-1">
              {t.familyView.memberLabel}
            </label>
            <input
              id="fam-name"
              type="text"
              value={memberName}
              onChange={(e) => setMemberName(e.target.value)}
              placeholder={t.familyView.memberPlaceholder}
              className="w-full px-3 py-2 text-sm text-[#3B2E26] bg-white border border-[#EBDCCB] rounded-xl focus:outline-none focus:border-[#EE855E]"
            />
          </div>
          <div className="md:col-span-3">
            <label htmlFor="fam-task" className="block text-xs font-semibold text-[#5A4B40] mb-1">
              {t.familyView.taskLabel}
            </label>
            <input
              id="fam-task"
              type="text"
              value={taskDesc}
              onChange={(e) => setTaskDesc(e.target.value)}
              placeholder={t.familyView.taskPlaceholder}
              className="w-full px-3 py-2 text-sm text-[#3B2E26] bg-white border border-[#EBDCCB] rounded-xl focus:outline-none focus:border-[#EE855E]"
            />
          </div>
          <div className="md:col-span-2">
            <label htmlFor="fam-res" className="block text-xs font-semibold text-[#5A4B40] mb-1">
              {t.familyView.resourceLabel}
            </label>
            <select
              id="fam-res"
              value={resource}
              onChange={(e) => setResource(e.target.value as FamilyResource)}
              className="w-full px-2.5 py-2 text-sm text-[#3B2E26] bg-white border border-[#EBDCCB] rounded-xl focus:outline-none focus:border-[#EE855E]"
            >
              <option value="bilik_air">{t.resource.bilik_air}</option>
              <option value="dapur">{t.resource.dapur}</option>
              <option value="kenderaan">{t.resource.kenderaan}</option>
              <option value="umum">{t.resource.umum}</option>
            </select>
          </div>
          <div className="md:col-span-2">
            <label htmlFor="fam-start" className="block text-xs font-semibold text-[#5A4B40] mb-1">
              {t.scheduleView.startTime}
            </label>
            <input
              id="fam-start"
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="w-full px-2.5 py-2 font-mono tabular-nums text-sm text-[#3B2E26] bg-white border border-[#EBDCCB] rounded-xl focus:outline-none focus:border-[#EE855E]"
            />
          </div>
          <div className="md:col-span-1">
            <label htmlFor="fam-end" className="block text-xs font-semibold text-[#5A4B40] mb-1">
              {t.scheduleView.endTime}
            </label>
            <input
              id="fam-end"
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className="w-full px-2.5 py-2 font-mono tabular-nums text-sm text-[#3B2E26] bg-white border border-[#EBDCCB] rounded-xl focus:outline-none focus:border-[#EE855E]"
            />
          </div>
          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={!memberName.trim() || !taskDesc.trim()}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-sm font-semibold text-white bg-[#EE855E] hover:bg-[#DF724A] rounded-xl transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50"
            >
              <Plus className="w-4 h-4" />
              <span>{t.scheduleView.addBtn}</span>
            </button>
          </div>
        </form>

        <div className="overflow-x-auto">
          <table className="w-full text-start border-collapse">
            <thead>
              <tr className="border-b border-[#F2E7D8] text-xs font-semibold text-[#8C7B6E]">
                <th className="py-3.5 ps-6 pe-3 w-12">{t.familyView.colReady}</th>
                <th className="py-3.5 px-3 w-36">{t.familyView.colSlot}</th>
                <th className="py-3.5 px-3 w-40">{t.familyView.colMember}</th>
                <th className="py-3.5 px-3">{t.familyView.colTask}</th>
                <th className="py-3.5 px-3 w-32">{t.familyView.colResource}</th>
                <th className="py-3.5 ps-3 pe-6 w-16 text-end">{t.familyView.colRemove}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3E9DB] text-sm sm:text-[15px]">
              {sortedFamily.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 px-6 text-center text-sm text-[#7A6A5E]">
                    {t.familyView.familyEmpty}
                  </td>
                </tr>
              ) : (
                sortedFamily.map((item) => {
                  const isConflict = conflictingIds.has(item.id);
                  return (
                    <tr
                      key={item.id}
                      className={`transition-colors ${
                        isConflict ? 'bg-[#FCE7B8]/35' : 'hover:bg-[#FDF7EE]'
                      }`}
                    >
                      <td className="py-3.5 ps-6 pe-3">
                        <button
                          type="button"
                          onClick={() => onToggleFamilyTask(item.id)}
                          className="text-[#B4A394] hover:text-[#72A699] cursor-pointer"
                        >
                          {item.done ? (
                            <CheckCircle2 className="w-5 h-5 text-[#72A699]" />
                          ) : (
                            <Circle className="w-5 h-5" />
                          )}
                        </button>
                      </td>
                      <td className="py-3.5 px-3 font-mono tabular-nums text-sm text-[#6B5A4E] whitespace-nowrap">
                        {item.time} – {item.endTime}
                      </td>
                      <td className="py-3.5 px-3">
                        <p className="font-semibold text-[#3B2E26]">{item.memberName}</p>
                        <p className="text-xs text-[#8C7B6E]">{item.role}</p>
                      </td>
                      <td className="py-3.5 px-3">
                        <p
                          className={`text-[#3B2E26] ${
                            item.done ? 'line-through text-[#A19184]' : ''
                          }`}
                        >
                          {item.task}
                        </p>
                        {isConflict && (
                          <p className="text-xs font-semibold text-[#B86A1E] mt-0.5">
                            {t.familyView.conflictTag}
                          </p>
                        )}
                      </td>
                      <td className="py-3.5 px-3 text-sm text-[#6B5A4E] whitespace-nowrap">
                        {t.resource[item.resource]}
                      </td>
                      <td className="py-3.5 ps-3 pe-6 text-end">
                        <button
                          type="button"
                          onClick={() => onDeleteFamilyTask(item.id)}
                          aria-label={item.memberName}
                          className="text-[#CEBEB0] hover:text-[#C45342] p-1 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
      )}
    </div>
  );
}
