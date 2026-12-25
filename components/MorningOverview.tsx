'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  BellOff,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  CloudRain,
  CloudSun,
  Compass,
  Flame,
  Leaf,
  Loader2,
  MapPin,
  Navigation,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  Sparkles,
  Square,
  Sun,
  Target,
  Trash2,
  Volume2,
  Zap,
} from 'lucide-react';
import morningHeroImg from '@/src/assets/images/morning_hero_sunrise_1797578360969.jpg';
import {
  buildQuickDateStrip,
  formatDateChipLabel,
  formatShortDDMM,
} from '@/lib/dateUtils';
import { getEffectiveEnergyMetrics } from '@/lib/energyEngine';
import { useI18n } from '@/lib/i18nContext';
import type {
  AudioBriefingState,
  BreakfastOption,
  CarryItem,
  DailyMetricRecord,
  DepartureConfig,
  DynamicScheduleUpdate,
  EnergyProfile,
  FamilyHomeHubState,
  FamilyTask,
  HygieneItem,
  MotivationState,
  NavSection,
  OutfitSuggestion,
  ScheduleItem,
  WeatherData,
} from '@/lib/types';
import DailyRitualPanel from './DailyRitualPanel';
import MorningLaunchpad from './MorningLaunchpad';
import MorningShareBar from './MorningShareBar';
import VoiceInputButton from './VoiceInputButton';
import WeeklyInsightsCard from './WeeklyInsightsCard';

interface MorningOverviewProps {
  userName: string;
  currentTimeStr: string;
  currentDateStr: string;
  weather: WeatherData | null;
  weatherLoading: boolean;
  weatherError: string | null;
  locationDetecting: boolean;
  selectedCity: string;
  liveLocationActive: boolean;
  liveLocationUpdatedAt: string | null;
  liveLocationError: string | null;
  onToggleLiveLocation: () => void;
  schedule: ScheduleItem[];
  selectedDate: string;
  todayDateKey: string;
  dateActivityCounts: Record<string, number>;
  onSelectDate: (dateKey: string) => void;
  onToggleSchedule: (id: string) => void;
  onReplanSchedule: (changeRequest: string) => Promise<void>;
  replanning: boolean;
  replanSummary: string | null;
  replanError: string | null;
  autoDynamicSchedule: boolean;
  onToggleAutoDynamic: () => void;
  lastDynamicUpdate: DynamicScheduleUpdate | null;
  canUndoDynamic: boolean;
  onUndoDynamic: () => void;
  highlightedScheduleIds: string[];
  alertsEnabled: boolean;
  defaultAlertMinutes: number;
  onToggleAlertsEnabled: () => void;
  onChangeDefaultAlertMinutes: (mins: number) => void;
  onToggleItemReminder: (id: string) => void;
  onSyncFromLiveMap: () => void;
  onQuickAddSchedule: (item: Omit<ScheduleItem, 'id' | 'completed'>) => void;
  carryItems: CarryItem[];
  onToggleCarry: (id: string) => void;
  onAddCarry: (label: string) => void;
  onRemoveCarry: (id: string) => void;
  hygieneItems: HygieneItem[];
  familyTasks: FamilyTask[];
  energy: EnergyProfile;
  outfitSuggestion: OutfitSuggestion | null;
  breakfastOptions: BreakfastOption[];
  motivation: MotivationState;
  onUpdateGoal: (goal: string) => void;
  onRefreshMotivation: () => Promise<void>;
  motivationLoading: boolean;
  departure: DepartureConfig;
  recommendedDeparture: string;
  audioBriefing: AudioBriefingState | null;
  audioLoading: boolean;
  audioError: string | null;
  onGenerateAudioBriefing: () => Promise<void>;
  scheduleForToday: ScheduleItem[];
  weeklyMetrics: DailyMetricRecord[];
  browserNotifEnabled: boolean;
  onRequestBrowserNotifications: () => Promise<void>;
  onAskQuickAi: (prompt: string) => void;
  familyHomeHub?: FamilyHomeHubState;
  onAddQuickMemory?: (story: string) => void;
  onOpenEnergySettings?: () => void;
  onUpdateEnergy?: (partial: Partial<EnergyProfile>) => void;
  onOpenQuickAdd?: () => void;
  onDownloadSummaryPdf?: () => void;
  onDownloadSummaryText?: () => void;
  onNavigate: (section: NavSection) => void;
}

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

function addMinutesToHHMM(hhmm: string, mins: number): string {
  const total = (((toMinutes(hhmm) + mins) % 1440) + 1440) % 1440;
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

export default function MorningOverview({
  userName,
  currentTimeStr,
  currentDateStr,
  weather,
  weatherLoading,
  weatherError,
  locationDetecting,
  selectedCity,
  liveLocationActive,
  liveLocationUpdatedAt,
  liveLocationError,
  onToggleLiveLocation,
  schedule,
  selectedDate,
  todayDateKey,
  dateActivityCounts,
  onSelectDate,
  onToggleSchedule,
  onReplanSchedule,
  replanning,
  replanSummary,
  replanError,
  autoDynamicSchedule,
  onToggleAutoDynamic,
  lastDynamicUpdate,
  canUndoDynamic,
  onUndoDynamic,
  highlightedScheduleIds,
  alertsEnabled,
  defaultAlertMinutes,
  onToggleAlertsEnabled,
  onChangeDefaultAlertMinutes,
  onToggleItemReminder,
  onSyncFromLiveMap,
  onQuickAddSchedule,
  carryItems,
  onToggleCarry,
  onAddCarry,
  onRemoveCarry,
  hygieneItems,
  familyTasks,
  energy,
  outfitSuggestion,
  breakfastOptions,
  motivation,
  onUpdateGoal,
  onRefreshMotivation,
  motivationLoading,
  departure,
  recommendedDeparture,
  audioBriefing,
  audioLoading,
  audioError,
  onGenerateAudioBriefing,
  scheduleForToday,
  weeklyMetrics,
  browserNotifEnabled,
  onRequestBrowserNotifications,
  onAskQuickAi,
  familyHomeHub,
  onAddQuickMemory,
  onOpenEnergySettings,
  onUpdateEnergy,
  onOpenQuickAdd,
  onDownloadSummaryPdf,
  onDownloadSummaryText,
  onNavigate,
}: MorningOverviewProps) {
  const { t, fmt, meta } = useI18n();
  const energyMetrics = useMemo(() => getEffectiveEnergyMetrics(energy), [energy]);
  const quickDates = useMemo(
    () => buildQuickDateStrip(todayDateKey, selectedDate),
    [todayDateKey, selectedDate]
  );
  const selectedDDMM = formatShortDDMM(selectedDate);
  const hasFilledDetailsForDate =
    schedule.length > 0 || Boolean(departure.destination.trim());
  const [changeInput, setChangeInput] = useState('');
  const [quickAiInput, setQuickAiInput] = useState('');
  const [quickTitle, setQuickTitle] = useState('');
  const [quickTime, setQuickTime] = useState('08:30');
  const [defaultAlertDraft, setDefaultAlertDraft] = useState<string | null>(null);
  const [newCarryLabel, setNewCarryLabel] = useState('');
  const [editingGoal, setEditingGoal] = useState(false);
  const [goalDraft, setGoalDraft] = useState(motivation.goal);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [focusMode, setFocusMode] = useState(true);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  const handleTogglePlayAudio = () => {
    if (!audioBriefing?.audioBase64) return;
    if (isPlayingAudio && audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      setIsPlayingAudio(false);
      return;
    }
    const audio = new Audio(
      `data:${audioBriefing.mimeType || 'audio/wav'};base64,${audioBriefing.audioBase64}`
    );
    audioRef.current = audio;
    audio.onended = () => setIsPlayingAudio(false);
    audio.onerror = () => setIsPlayingAudio(false);
    setIsPlayingAudio(true);
    void audio.play().catch(() => setIsPlayingAudio(false));
  };

  const totalActivities = schedule.length;
  const completedActivities = schedule.filter((s) => s.completed).length;
  const completionPct =
    totalActivities > 0 ? Math.round((completedActivities / totalActivities) * 100) : 0;

  const primaryPriorities = schedule.filter((s) => s.priority === 'utama');
  const primaryDone = primaryPriorities.filter((s) => s.completed).length;
  const primaryPct =
    primaryPriorities.length > 0
      ? Math.round((primaryDone / primaryPriorities.length) * 100)
      : 0;

  const checkedCarryCount = carryItems.filter((c) => c.checked).length;
  const hygieneDoneCount = hygieneItems.filter((h) => h.completedToday).length;

  const familyConflictCount = useMemo(() => {
    let count = 0;
    const sorted = [...familyTasks].sort((a, b) => toMinutes(a.time) - toMinutes(b.time));
    for (let i = 0; i < sorted.length; i++) {
      for (let j = i + 1; j < sorted.length; j++) {
        const a = sorted[i];
        const b = sorted[j];
        if (a.resource === 'umum' || a.resource !== b.resource) continue;
        if (toMinutes(a.time) < toMinutes(b.endTime) && toMinutes(b.time) < toMinutes(a.endTime)) {
          count += 1;
        }
      }
    }
    return count;
  }, [familyTasks]);

  const handleQuickAiSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = quickAiInput.trim();
    if (!trimmed) return;
    onAskQuickAi(trimmed);
    setQuickAiInput('');
  };

  const handleSubmitChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!changeInput.trim() || replanning) return;
    await onReplanSchedule(changeInput.trim());
    setChangeInput('');
  };

  const handleQuickAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTitle.trim()) return;
    onQuickAddSchedule({
      date: selectedDate,
      title: quickTitle.trim(),
      time: quickTime,
      endTime: addMinutesToHHMM(quickTime, 30),
      priority: 'biasa',
      energyRequired: 'sederhana',
      category: 'kerja',
      reminderEnabled: true,
      reminderMinutesBefore: defaultAlertMinutes,
    });
    setQuickTitle('');
    setQuickTime(addMinutesToHHMM(quickTime, 35));
  };

  const handleAddCarrySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCarryLabel.trim()) return;
    onAddCarry(newCarryLabel.trim());
    setNewCarryLabel('');
  };

  const handleSaveGoal = async () => {
    onUpdateGoal(goalDraft.trim() || motivation.goal);
    setEditingGoal(false);
    await onRefreshMotivation();
  };

  const renderWeatherIcon = () => {
    if (!weather) return <CloudSun className="w-5 h-5 text-white" />;
    if (weather.rainChance >= 50 || weather.weatherCode >= 51) {
      return <CloudRain className="w-5 h-5 text-white" />;
    }
    if (weather.weatherCode === 0 || weather.weatherCode === 1) {
      return <Sun className="w-5 h-5 text-white" />;
    }
    return <CloudSun className="w-5 h-5 text-white" />;
  };

  return (
    <div className="space-y-7">
      {/* Layer 1: Calm Editorial Peach Hero with Auto-Detected Location + Voice Briefing + Share */}
      <section className="relative overflow-hidden rounded-3xl border border-[#F2C6AC] dark:border-[#4A382E] bg-[#FAD4BE] dark:bg-[#2B201A] shadow-[0_8px_24px_rgba(145,92,60,0.09)]">
        <div className="absolute inset-y-0 end-0 w-full md:w-1/2 pointer-events-none">
          <Image
            src={morningHeroImg}
            alt="Calm sunlit morning desk"
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 600px"
            referrerPolicy="no-referrer"
            className="object-cover object-center opacity-65 dark:opacity-25"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#FAD4BE] via-[#FAD4BE]/90 to-[#FAD4BE]/30 dark:from-[#2B201A] dark:via-[#2B201A]/90 dark:to-[#2B201A]/40" />
        </div>

        <div className="relative z-10 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2.5 max-w-xl">
            <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-[#6B4E3E] dark:text-[#CBB8A8]">
              {currentDateStr && <span>{currentDateStr}</span>}
              {currentDateStr && <span aria-hidden="true">·</span>}
              <span className="font-mono tabular-nums font-semibold text-[#3B2E26] dark:text-[#F6EEE4]">
                {currentTimeStr}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-[#3B2E26] dark:text-[#F6EEE4]">
                {locationDetecting
                  ? t.overview.detectingLocation
                  : weather?.city || selectedCity}
              </span>
            </div>

            <h1 className="font-display text-2xl sm:text-[34px] font-bold text-[#3B2E26] dark:text-[#F6EEE4] tracking-tight leading-tight [text-wrap:balance]">
              {userName.trim()
                ? fmt(t.overview.goodMorningName, { name: userName.trim() })
                : t.overview.goodMorning}
            </h1>

            <p className="text-sm sm:text-[15px] text-[#5C4336] dark:text-[#D5C3B4] leading-relaxed">
              {totalActivities > 0
                ? `${selectedDDMM} · ${fmt(t.overview.heroSummaryWithTasks, {
                    top: primaryPriorities.length,
                    total: totalActivities,
                    wake: energy.recommendedWake,
                  })}`
                : `Tarikh ${selectedDDMM}: Belum ada butiran diisi lagi. Isi jadual atau sebut aktiviti anda untuk ${selectedDDMM} dahulu — apabila anda isi, barulah makluman dan peringatan diberi.`}
            </p>

            {/* Inline Audio Briefing Bar (active only once customer fills details for selected date) */}
            <div className="pt-2 flex flex-wrap items-center gap-2.5">
              {!hasFilledDetailsForDate ? (
                <span className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium text-[#7A5947] bg-[#FFF8EE]/70 border border-[#ECC3AB] rounded-2xl">
                  <Volume2 className="w-4 h-4 text-[#C6896B]" />
                  <span>
                    Isi butiran untuk {selectedDDMM} dahulu untuk aktifkan ringkasan suara
                  </span>
                </span>
              ) : audioBriefing ? (
                <>
                  <button
                    type="button"
                    onClick={handleTogglePlayAudio}
                    className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#3B2E26] hover:bg-[#231A14] rounded-2xl transition-colors cursor-pointer"
                  >
                    {isPlayingAudio ? (
                      <>
                        <Square className="w-3.5 h-3.5" />
                        <span>{t.overview.stopVoice}</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5" />
                        <span>{t.overview.playBriefing} ({selectedDDMM})</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={onGenerateAudioBriefing}
                    disabled={audioLoading}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#5A3E30] bg-[#FFF8EE]/85 hover:bg-[#FFF8EE] rounded-2xl transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {audioLoading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <RefreshCw className="w-3.5 h-3.5" />
                    )}
                    <span>{t.overview.regenerate}</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={onGenerateAudioBriefing}
                  disabled={audioLoading}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-[#3B2E26] bg-[#FFF8EE]/90 hover:bg-white border border-[#ECC3AB] rounded-2xl shadow-[0_2px_8px_rgba(92,62,42,0.08)] transition-colors cursor-pointer disabled:opacity-60"
                >
                  {audioLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin text-[#EE855E]" />
                  ) : (
                    <Volume2 className="w-4 h-4 text-[#EE855E]" />
                  )}
                  <span>
                    {t.overview.listenBriefing} ({selectedDDMM})
                  </span>
                </button>
              )}
              {onOpenEnergySettings && (
                <button
                  type="button"
                  onClick={onOpenEnergySettings}
                  className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 text-xs sm:text-sm font-semibold text-[#3B2E26] dark:text-[#F6EEE4] bg-[#FFF8EE]/90 dark:bg-[#2A221C]/90 hover:bg-white dark:hover:bg-[#352B23] border border-[#ECC3AB] dark:border-[#4A3B31] rounded-2xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Zap className="w-4 h-4 text-[#EE855E]" />
                  <span>Profil Tenaga</span>
                  <span aria-hidden="true" className="text-[#9B8576]">
                    ·
                  </span>
                  <span className="font-mono tabular-nums text-[#D96B43] dark:text-[#F49A76]">
                    {energyMetrics.peakStart}–{energyMetrics.peakEnd}
                  </span>
                </button>
              )}
              {audioError && <span className="text-xs text-[#9E3F34]">{audioError}</span>}
            </div>

            <MorningShareBar
              userName={userName}
              dateLabel={selectedDDMM}
              weather={weather}
              schedule={schedule}
              carryItems={carryItems}
              departure={departure}
              motivation={motivation}
              onDownloadPdf={onDownloadSummaryPdf}
              onDownloadText={onDownloadSummaryText}
            />
          </div>

          <div className="flex flex-col items-start lg:items-end gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleLiveLocation}
              disabled={locationDetecting}
              className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-2xl shadow-[0_4px_12px_rgba(92,62,42,0.16)] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 ${
                liveLocationActive
                  ? 'text-white bg-[#4E8577] hover:bg-[#3F7164]'
                  : 'text-white bg-[#EE855E] hover:bg-[#DF724A]'
              }`}
            >
              {locationDetecting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : liveLocationActive ? (
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#B9F5D8] opacity-80" />
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#7FF2BC]" />
                </span>
              ) : (
                <Compass className="w-4 h-4" />
              )}
              <span>
                {locationDetecting
                  ? t.prepView.detectingLoc
                  : liveLocationActive
                    ? t.prepView.liveLocActiveBtn
                    : t.prepView.liveLocEnableBtn}
              </span>
            </button>

            <div className="flex items-center gap-1.5 text-xs font-medium text-[#5C4336] bg-[#FFF8EE]/85 border border-[#ECC3AB] rounded-xl px-3 py-1.5 max-w-[280px]">
              <MapPin className="w-3.5 h-3.5 text-[#EE855E] shrink-0" />
              <span className="truncate">
                {locationDetecting
                  ? t.overview.detectingLocation
                  : weather?.city || selectedCity || t.overview.detectingLocation}
              </span>
              {liveLocationActive && liveLocationUpdatedAt && (
                <span className="font-mono tabular-nums text-xs text-[#4E8577] shrink-0">
                  · {liveLocationUpdatedAt}
                </span>
              )}
            </div>

            {liveLocationError && (
              <p className="text-xs font-medium text-[#9E3F34] dark:text-[#F49E92] max-w-[280px] text-start lg:text-end">
                {liveLocationError}
              </p>
            )}
          </div>
        </div>
      </section>

      {/* View Density Toggle + 30-Second Morning Launchpad */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex p-1 rounded-2xl bg-[#F3E8D8] dark:bg-[#231C16] border border-[#E7D8C3] dark:border-[#3A3027]">
          <button
            type="button"
            onClick={() => setFocusMode(true)}
            className={`min-h-[38px] px-4 py-1.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
              focusMode
                ? 'bg-[#FFF9F1] dark:bg-[#EE855E] text-[#3B2E26] dark:text-white shadow-xs'
                : 'text-[#6B5A4E] dark:text-[#B8A89A]'
            }`}
          >
            Mod Fokus 30 Saat
          </button>
          <button
            type="button"
            onClick={() => setFocusMode(false)}
            className={`min-h-[38px] px-4 py-1.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
              !focusMode
                ? 'bg-[#FFF9F1] dark:bg-[#EE855E] text-[#3B2E26] dark:text-white shadow-xs'
                : 'text-[#6B5A4E] dark:text-[#B8A89A]'
            }`}
          >
            Paparan Penuh
          </button>
        </div>

        <button
          type="button"
          onClick={() => setFocusMode((prev) => !prev)}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6B5A4E] dark:text-[#B9A99B] hover:text-[#3B2E26] dark:hover:text-[#F6EEE4] cursor-pointer"
        >
          <span>
            {focusMode ? 'Tunjukkan ritual, AI & kad tambahan' : 'Kembali ke paparan ringkas'}
          </span>
          {focusMode ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
        </button>
      </div>

      <MorningLaunchpad
        currentTimeStr={currentTimeStr}
        departure={departure}
        recommendedDeparture={recommendedDeparture}
        schedule={schedule}
        carryItems={carryItems}
        hygieneItems={hygieneItems}
        familyTasks={familyTasks}
        energy={energy}
        onToggleSchedule={onToggleSchedule}
        onUpdateEnergy={onUpdateEnergy}
        onOpenQuickAdd={onOpenQuickAdd}
        onNavigate={onNavigate}
      />

      {!focusMode && (
        <>
          <DailyRitualPanel
            recommendedDeparture={recommendedDeparture}
            goal={motivation.goal}
            scheduleForToday={scheduleForToday}
            familyHomeHub={familyHomeHub}
            onAddQuickMemory={onAddQuickMemory}
            onNavigate={onNavigate}
          />

          {/* Quick Open-Topic AI Search Bar — "Tanya AI Apa Sahaja" */}
          <form
            onSubmit={handleQuickAiSubmit}
            className="bg-[#FFF9F1] dark:bg-[#231D19] border border-[#EFE3D1] dark:border-[#3A3029] rounded-3xl p-3.5 sm:p-4 shadow-[0_4px_14px_rgba(92,70,50,0.04)] flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
          >
            <div className="relative flex-1 flex items-center gap-2 min-w-0">
              <div className="relative flex-1 flex items-center min-w-0">
                <Sparkles className="w-4 h-4 text-[#EE855E] absolute start-3.5 pointer-events-none" />
                <input
                  type="text"
                  value={quickAiInput}
                  onChange={(e) => setQuickAiInput(e.target.value)}
                  placeholder="Tanya AI apa sahaja — bisnes, kewangan, kesihatan, resipi, kerja atau pelajaran..."
                  aria-label="Tanya AI apa sahaja"
                  className="w-full ps-10 pe-4 py-2.5 min-h-[44px] text-[15px] text-[#3B2E26] dark:text-[#F6EEE4] placeholder:text-[#9A897A] bg-[#FDF7EE] dark:bg-[#1A1512] border border-[#EBDCCB] dark:border-[#3A3029] rounded-2xl focus:outline-none focus:bg-white dark:focus:bg-[#231D19] focus:border-[#EE855E]"
                />
              </div>
              <VoiceInputButton
                compact
                title="Cakap soalan AI guna mikrofon"
                onTranscript={(txt) =>
                  setQuickAiInput((prev) => (prev.trim() ? `${prev.trim()} ${txt}` : txt))
                }
              />
            </div>
            <button
              type="submit"
              disabled={!quickAiInput.trim()}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] text-sm font-semibold text-white bg-[#EE855E] hover:bg-[#DF724A] rounded-2xl shadow-[0_4px_10px_rgba(238,133,94,0.28)] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              <Search className="w-4 h-4" />
              <span>Tanya AI</span>
            </button>
          </form>

          {/* Layer 2: 4 Clean Pastel KPI Cards */}
          <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-3xl border border-[#CEE0C6] bg-[#DFEAD9] p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-2xl bg-[#72A699] flex items-center justify-center">
              {renderWeatherIcon()}
            </div>
            <span className="text-sm font-semibold text-[#415743]">{t.overview.kpiWeather}</span>
          </div>
          {weatherLoading ? (
            <div className="h-8 w-24 bg-[#CFE0C7] rounded-lg animate-pulse" />
          ) : weatherError ? (
            <p className="text-sm text-[#9E3F34]">{weatherError}</p>
          ) : weather ? (
            <div className="space-y-1">
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-mono tabular-nums text-3xl font-bold text-[#2D382E]">
                  {weather.tempC}°C
                </span>
                <span className="text-sm font-medium text-[#4A614C] truncate">
                  {weather.conditionLabel}
                </span>
              </div>
              <p className="text-xs sm:text-sm font-mono tabular-nums text-[#516B53]">
                {t.overview.kpiRain} {weather.rainChance}% · {t.overview.kpiHumidity}{' '}
                {weather.humidity}%
              </p>
            </div>
          ) : null}
        </div>

        <div className="rounded-3xl border border-[#F2C5B0] bg-[#FAD7C7] p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-2xl bg-[#EE855E] flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5 text-white" />
            </div>
            <span className="text-sm font-semibold text-[#7A4B38]">
              {t.overview.kpiActivities}
            </span>
          </div>
          <div className="space-y-1">
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-mono tabular-nums text-3xl font-bold text-[#3B2E26]">
                {completedActivities}
                <span className="text-lg font-normal text-[#876252]"> / {totalActivities}</span>
              </span>
              <span className="font-mono tabular-nums text-sm font-semibold text-[#B65A38]">
                {completionPct}%
              </span>
            </div>
            <p className="text-xs sm:text-sm text-[#7A4B38]">
              {totalActivities === 0
                ? t.overview.kpiNoActivities
                : fmt(t.overview.kpiRemaining, { count: totalActivities - completedActivities })}
            </p>
          </div>
        </div>

        <div className="rounded-3xl border border-[#F2D79A] bg-[#FCE7B8] p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-2xl bg-[#F0BA54] flex items-center justify-center">
              <Target className="w-5 h-5 text-white" />
            </div>
            <span className="text-sm font-semibold text-[#755A22]">
              {t.overview.kpiTopPriorities}
            </span>
          </div>
          <div className="space-y-1">
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-mono tabular-nums text-3xl font-bold text-[#3B2E26]">
                {primaryDone}
                <span className="text-lg font-normal text-[#856D3B]">
                  {' '}
                  / {primaryPriorities.length}
                </span>
              </span>
              <span className="font-mono tabular-nums text-sm font-semibold text-[#9B7220]">
                {primaryPct}%
              </span>
            </div>
            <p className="text-xs sm:text-sm text-[#755A22] truncate">
              {primaryPriorities.length === 0
                ? t.overview.kpiNoPriorities
                : primaryPriorities.find((p) => !p.completed)?.title || t.overview.kpiAllDone}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('persediaan')}
          className="text-start rounded-3xl border border-[#C1D4E0] bg-[#D6E3EB] p-5 flex flex-col justify-between gap-3 hover:border-[#9EBAD0] transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between w-full">
            <div className="w-10 h-10 rounded-2xl bg-[#8BAAC7] flex items-center justify-center">
              <Flame className="w-5 h-5 text-white" />
            </div>
            <span className="text-sm font-semibold text-[#425A70]">
              {t.overview.kpiDeparture}
            </span>
          </div>
          <div className="space-y-1 w-full">
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-mono tabular-nums text-3xl font-bold text-[#273542]">
                {departure.destination ? recommendedDeparture : '--:--'}
              </span>
              <span className="font-mono tabular-nums text-sm font-semibold text-[#466887]">
                {departure.liveTraffic
                  ? `${departure.liveTraffic.liveDurationMin} min`
                  : departure.destination
                    ? `${t.overview.kpiArrive} ${departure.arrivalTime}`
                    : t.overview.kpiOpenMap}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-[#425A70] truncate">
              {departure.destination
                ? `${t.overview.kpiTo} ${departure.destination}`
                : t.overview.kpiPinMapHint}
            </p>
          </div>
        </button>
      </section>
        </>
      )}

      {/* Layer 3: Focused 2-Column Workspace — Schedule Focal Anchor (8) + Companion Column (4) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Dominant Focal Anchor: Today's Dynamic Schedule */}
        <div className="lg:col-span-8 bg-[#FFF9F1] dark:bg-[#231D19] border border-[#EFE3D1] dark:border-[#3A3029] rounded-3xl p-6 sm:p-7 shadow-[0_4px_16px_rgba(92,70,50,0.04)] space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-lg sm:text-xl font-bold text-[#3B2E26] dark:text-[#F6EEE4]">
                {t.overview.scheduleTitle} · <span className="font-mono text-[#D96B43] dark:text-[#F4A07E]">{selectedDDMM}</span>
              </h2>
              <p className="text-sm text-[#7A6A5E] dark:text-[#B9A99B]">
                Pilih hari &amp; bulan (cth. 21/12, 22/12) — butiran hanya dimaklumkan selepas anda isi untuk tarikh tersebut.
              </p>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onToggleAutoDynamic}
                title={t.dynamic.toggleTooltip}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl border transition-colors cursor-pointer whitespace-nowrap ${
                  autoDynamicSchedule
                    ? 'bg-[#DFEAD9] text-[#35553A] border-[#BED5B5]'
                    : 'bg-[#F3E9DB] text-[#6B5A4E] border-[#E4D6C3]'
                }`}
              >
                <Zap
                  className={`w-3.5 h-3.5 ${
                    autoDynamicSchedule ? 'text-[#4E8577]' : 'text-[#8C7B6E]'
                  }`}
                />
                <span>{autoDynamicSchedule ? t.dynamic.badgeOn : t.dynamic.badgeOff}</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('jadual')}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#6FA69A] hover:text-[#4F8478] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{t.overview.manageSchedule}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Hari & Bulan (DD/MM) Date Selector Strip */}
          <div className="flex flex-wrap items-center gap-2">
            {quickDates.map((dKey) => {
              const info = formatDateChipLabel(dKey, todayDateKey, meta.bcp47);
              const count = dateActivityCounts[dKey] || 0;
              const isSelected = dKey === selectedDate;
              return (
                <button
                  key={dKey}
                  type="button"
                  onClick={() => onSelectDate(dKey)}
                  className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-2xl border text-xs font-semibold transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#EE855E] text-white border-[#DF724A] shadow-[0_3px_10px_rgba(238,133,94,0.28)]'
                      : 'bg-[#FDF7EE] text-[#5A4B40] border-[#EADBC8] hover:bg-[#F5E9D9]'
                  }`}
                >
                  <span className="font-mono tabular-nums text-sm font-bold">{info.ddmm}</span>
                  <span className={isSelected ? 'text-white/90' : 'text-[#8C7B6E]'}>
                    {info.sublabel}
                  </span>
                  {count > 0 && (
                    <span
                      className={`px-1.5 py-0.5 rounded-full font-mono text-xs font-bold ${
                        isSelected
                          ? 'bg-white/25 text-white'
                          : 'bg-[#DFEAD9] text-[#35553A]'
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
            <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-2xl bg-white border border-[#EBDCCB] text-xs font-semibold text-[#5A4B40] cursor-pointer">
              <CalendarDays className="w-3.5 h-3.5 text-[#EE855E]" />
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => {
                  if (e.target.value) onSelectDate(e.target.value);
                }}
                aria-label="Pilih tarikh lain"
                className="font-mono text-xs bg-transparent focus:outline-none cursor-pointer"
              />
            </label>
          </div>

          {/* Mesej Amaran ON/OFF & Auto Kira dari Peta Live Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 p-3 rounded-2xl bg-[#FDF7EE] border border-[#EFE3D1]">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onToggleAlertsEnabled}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl border transition-colors cursor-pointer ${
                  alertsEnabled
                    ? 'bg-[#FCE7B8] text-[#6B4A14] border-[#E8C77B]'
                    : 'bg-[#F3E9DB] text-[#7A6A5E] border-[#E4D6C3]'
                }`}
              >
                {alertsEnabled ? (
                  <Bell className="w-3.5 h-3.5 text-[#C87A19]" />
                ) : (
                  <BellOff className="w-3.5 h-3.5 text-[#8C7B6E]" />
                )}
                <span>
                  {alertsEnabled ? t.scheduleView.alertMasterOn : t.scheduleView.alertMasterOff}
                </span>
              </button>

              {alertsEnabled && (
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-white border border-[#EBDCCB] text-xs text-[#5A4B40]">
                  <input
                    type="number"
                    min={1}
                    max={180}
                    aria-label={t.scheduleView.alertBeforeLabel}
                    value={defaultAlertDraft ?? String(defaultAlertMinutes)}
                    onChange={(e) => {
                      const val = e.target.value;
                      setDefaultAlertDraft(val);
                      const num = Number(val);
                      if (val !== '' && Number.isFinite(num) && num >= 1 && num <= 180) {
                        onChangeDefaultAlertMinutes(Math.round(num));
                      }
                    }}
                    onBlur={() => {
                      const num = Math.max(
                        1,
                        Math.min(180, Math.round(Number(defaultAlertDraft ?? defaultAlertMinutes) || 30))
                      );
                      onChangeDefaultAlertMinutes(num);
                      setDefaultAlertDraft(null);
                    }}
                    className="w-12 px-1 py-0.5 text-center font-mono tabular-nums font-semibold text-[#3B2E26] bg-[#FDF7EE] border border-[#E4D6C3] rounded-lg focus:outline-none focus:border-[#EE855E]"
                  />
                  <span className="text-[#7A6A5E] whitespace-nowrap">
                    {t.scheduleView.alertMinUnit}
                  </span>
                </div>
              )}
            </div>

            {departure.liveTraffic ? (
              <button
                type="button"
                onClick={onSyncFromLiveMap}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#2E5469] bg-[#E5EFF5] hover:bg-[#D6E6F0] border border-[#C1D4E0] rounded-xl transition-colors cursor-pointer max-w-full"
              >
                <Navigation className="w-3.5 h-3.5 text-[#4A7094] shrink-0" />
                <span className="truncate">
                  {fmt(t.scheduleView.liveMapSyncLabel, {
                    mins: departure.liveTraffic.liveDurationMin,
                    dest: departure.destination || departure.liveTraffic.destinationLabel,
                    dep: recommendedDeparture,
                  })}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate('persediaan')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#3C5B75] bg-[#E5EFF5] hover:bg-[#D6E6F0] border border-[#C1D4E0] rounded-xl transition-colors cursor-pointer"
              >
                <Navigation className="w-3.5 h-3.5 text-[#4A7094] shrink-0" />
                <span>{t.scheduleView.liveMapNoRouteHint}</span>
              </button>
            )}
          </div>

          {lastDynamicUpdate && (
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-2xl bg-[#E7F1E4] border border-[#C6DDC0] text-xs sm:text-sm text-[#325238]">
              <div className="flex items-center gap-2 min-w-0">
                <Zap className="w-4 h-4 text-[#4E8577] shrink-0" />
                <span className="font-medium truncate">{lastDynamicUpdate.summary}</span>
                <span className="font-mono text-xs text-[#597A5F] shrink-0">
                  ({lastDynamicUpdate.timestamp})
                </span>
              </div>
              {canUndoDynamic && (
                <button
                  type="button"
                  onClick={onUndoDynamic}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-[#3B2E26] bg-white hover:bg-[#FDF7EE] border border-[#D4E2CF] rounded-xl cursor-pointer shrink-0"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>{t.dynamic.undo}</span>
                </button>
              )}
            </div>
          )}

          {schedule.length === 0 ? (
            <div className="py-8 px-4 rounded-2xl bg-[#FDF7EE] border border-dashed border-[#E3D3BE] text-center space-y-3">
              <p className="text-sm font-semibold text-[#3B2E26]">
                Belum ada butiran diisi untuk tarikh {selectedDDMM}
              </p>
              <p className="text-xs sm:text-sm text-[#7A6A5E]">
                Isi aktiviti di bawah atau buka tab Jadual &amp; Suara untuk tarikh {selectedDDMM}. Apabila anda sudah isi, barulah makluman &amp; peringatan diberi untuk hari tersebut.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('jadual')}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#6FA69A] hover:bg-[#5B9185] rounded-xl cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Isi Aktiviti ({selectedDDMM})</span>
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[#F3E9DB]">
              {schedule.slice(0, 7).map((item) => {
                const isHighlighted = highlightedScheduleIds.includes(item.id);
                return (
                  <div
                    key={item.id}
                    className={`py-3.5 flex items-start gap-3 transition-colors ${
                      item.completed ? 'opacity-60' : ''
                    } ${isHighlighted ? 'bg-[#FCE7B8]/45 rounded-2xl px-3 -mx-3' : ''}`}
                  >
                    <button
                      type="button"
                      onClick={() => onToggleSchedule(item.id)}
                      aria-label={item.title}
                      className="mt-0.5 text-[#B4A394] hover:text-[#72A699] shrink-0 cursor-pointer"
                    >
                      {item.completed ? (
                        <CheckCircle2 className="w-5 h-5 text-[#72A699]" />
                      ) : (
                        <Circle className="w-5 h-5" />
                      )}
                    </button>
                    <span className="font-mono tabular-nums text-xs sm:text-sm font-semibold text-[#7A6A5E] w-24 shrink-0 pt-0.5">
                      {item.time}–{item.endTime}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-[15px] font-semibold text-[#3B2E26] leading-snug ${
                          item.completed ? 'line-through text-[#A19184]' : ''
                        }`}
                      >
                        {item.title}
                      </p>
                      <p className="text-xs sm:text-sm text-[#8C7B6E] mt-0.5">
                        {t.priority[item.priority]} · {t.energy[item.energyRequired]}
                      </p>
                    </div>
                    {!item.completed && (
                      <button
                        type="button"
                        onClick={() => onToggleItemReminder(item.id)}
                        title={
                          (item.reminderEnabled ?? item.priority === 'utama') && alertsEnabled
                            ? `${item.reminderMinutesBefore ?? defaultAlertMinutes} ${t.scheduleView.alertMinUnit}`
                            : t.scheduleView.alertOffShort
                        }
                        className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-mono font-semibold rounded-xl border shrink-0 cursor-pointer transition-colors ${
                          (item.reminderEnabled ?? item.priority === 'utama') && alertsEnabled
                            ? 'text-[#6B4A14] bg-[#FCE7B8]/75 hover:bg-[#FCE7B8] border-[#E8C77B]'
                            : 'text-[#8C7B6E] bg-[#FDF7EE] hover:bg-[#F3E9DB] border-[#EADBC8]'
                        }`}
                      >
                        {(item.reminderEnabled ?? item.priority === 'utama') && alertsEnabled ? (
                          <Bell className="w-3.5 h-3.5 text-[#C87A19]" />
                        ) : (
                          <BellOff className="w-3.5 h-3.5 text-[#9C8B7E]" />
                        )}
                        <span>
                          {(item.reminderEnabled ?? item.priority === 'utama') && alertsEnabled
                            ? `${item.reminderMinutesBefore ?? defaultAlertMinutes}m`
                            : 'OFF'}
                        </span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Quick Inline Add Activity (triggers instant auto-dynamic reflow) */}
          <form
            onSubmit={handleQuickAddSubmit}
            className="pt-3 border-t border-[#F2E7D8] flex flex-col sm:flex-row gap-2"
          >
            <input
              type="time"
              value={quickTime}
              onChange={(e) => setQuickTime(e.target.value)}
              aria-label={t.scheduleView.startTime}
              className="sm:w-32 min-h-[48px] px-4 py-2 font-mono tabular-nums text-base text-[#3B2E26] bg-[#FDF7EE] border border-[#EBDCCB] rounded-xl focus:outline-none focus:bg-white focus:border-[#6FA69A]"
            />
            <input
              type="text"
              value={quickTitle}
              onChange={(e) => setQuickTitle(e.target.value)}
              placeholder={t.dynamic.quickAddPlaceholder}
              className="flex-1 min-w-0 min-h-[48px] px-4 py-2 text-base text-[#3B2E26] bg-[#FDF7EE] border border-[#EBDCCB] rounded-xl placeholder:text-[#A49486] focus:outline-none focus:bg-white focus:border-[#6FA69A]"
            />
            <button
              type="submit"
              disabled={!quickTitle.trim()}
              className="inline-flex items-center justify-center gap-1.5 min-h-[48px] px-4 py-2 text-base font-semibold text-white bg-[#6FA69A] hover:bg-[#5B9185] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              <Plus className="w-4 h-4" />
              <span>{t.dynamic.quickAddBtn}</span>
            </button>
          </form>

          {/* Inline Dynamic AI Adjustment Input */}
          <form
            onSubmit={handleSubmitChange}
            aria-busy={replanning}
            className="pt-3 border-t border-[#F2E7D8] space-y-2.5"
          >
            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                value={changeInput}
                onChange={(e) => setChangeInput(e.target.value)}
                disabled={replanning}
                aria-invalid={Boolean(replanError)}
                placeholder={t.overview.changePlaceholder}
                className="flex-1 min-w-0 min-h-[48px] px-4 py-2.5 text-base text-[#3B2E26] bg-[#FDF7EE] border border-[#EBDCCB] rounded-2xl placeholder:text-[#A49486] focus:outline-none focus:bg-white focus:border-[#EE855E] disabled:opacity-60"
              />
              <button
                type="submit"
                disabled={replanning || !changeInput.trim()}
                className="inline-flex items-center justify-center gap-2 min-h-[48px] px-5 py-2.5 text-base font-semibold text-white bg-[#EE855E] hover:bg-[#DF724A] rounded-2xl shadow-[0_4px_10px_rgba(238,133,94,0.28)] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
              >
                {replanning ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
                <span>{t.overview.adjustAiBtn}</span>
              </button>
            </div>
            <p className="text-xs text-[#8C7B6E] dark:text-[#A9988A]">
              Percuma untuk mula · Tiada kad kredit diperlukan · Data rutin anda dilindungi.
            </p>
            {replanSummary && (
              <p role="status" className="text-sm text-[#4C7A6F] font-medium">
                {t.overview.aiAdjustmentPrefix}: {replanSummary}
              </p>
            )}
            {replanError && (
              <p role="alert" className="text-sm text-[#B44A3C]">
                {replanError}
              </p>
            )}
          </form>
        </div>

        {/* Right Companion Column: Carry Items + Weekly Insights + Browser Notif + Motivation */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-[#FFF9F1] dark:bg-[#231D19] border border-[#EFE3D1] dark:border-[#3A3029] rounded-3xl p-6 shadow-[0_4px_16px_rgba(92,70,50,0.04)] space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-bold text-[#3B2E26] dark:text-[#F6EEE4]">
                  {t.overview.carryTitle}
                </h2>
                <p className="text-xs sm:text-sm text-[#8C7B6E] dark:text-[#A9988A] font-mono tabular-nums">
                  {checkedCarryCount} / {carryItems.length} {t.overview.carryReady}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('persediaan')}
                className="text-xs sm:text-sm font-semibold text-[#EE855E] hover:underline cursor-pointer"
              >
                {t.overview.carryTrafficLink}
              </button>
            </div>

            {carryItems.length === 0 ? (
              <p className="py-3 text-sm text-[#8C7B6E]">{t.overview.carryEmpty}</p>
            ) : (
              <ul className="divide-y divide-[#F3E9DB]">
                {carryItems.map((item) => (
                  <li key={item.id} className="py-2.5 flex items-center justify-between gap-2 group">
                    <button
                      type="button"
                      onClick={() => onToggleCarry(item.id)}
                      className="flex items-center gap-3 text-start flex-1 min-w-0 cursor-pointer"
                    >
                      <span
                        className={`w-5 h-5 rounded-full flex items-center justify-center border transition-colors shrink-0 ${
                          item.checked
                            ? 'bg-[#72A699] border-[#72A699] text-white'
                            : 'border-[#D9C9B6] bg-white text-transparent'
                        }`}
                      >
                        <Check className="w-3 h-3" />
                      </span>
                      <span
                        className={`text-sm sm:text-[15px] truncate ${
                          item.checked
                            ? 'text-[#A19184] line-through'
                            : 'text-[#3B2E26] font-semibold'
                        }`}
                      >
                        {item.label}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveCarry(item.id)}
                      aria-label={item.label}
                      className="text-[#CEBEB0] hover:text-[#C45342] p-1 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <form
              onSubmit={handleAddCarrySubmit}
              className="flex gap-2 pt-2 border-t border-[#F2E7D8]"
            >
              <input
                type="text"
                value={newCarryLabel}
                onChange={(e) => setNewCarryLabel(e.target.value)}
                placeholder={t.overview.carryPlaceholder}
                className="flex-1 min-w-0 min-h-[48px] px-4 py-2 text-base text-[#3B2E26] bg-[#FDF7EE] border border-[#EBDCCB] rounded-xl focus:outline-none focus:bg-white focus:border-[#72A699]"
              />
              <button
                type="submit"
                disabled={!newCarryLabel.trim()}
                aria-label={t.overview.carryPlaceholder}
                className="inline-flex items-center justify-center min-h-[48px] min-w-[48px] px-4 py-2 text-base font-semibold text-white bg-[#6FA69A] hover:bg-[#5B9286] rounded-xl transition-colors shrink-0 cursor-pointer disabled:opacity-50"
              >
                <Plus className="w-4 h-4" />
              </button>
            </form>
          </div>

          {/* 7-Day Consistency & Weekly Energy Insights */}
          <WeeklyInsightsCard
            weeklyMetrics={weeklyMetrics}
            todayIso={todayDateKey}
            todaySchedule={scheduleForToday}
            hygieneItems={hygieneItems}
            energy={energy}
          />

          {/* Compact Official Browser Notification Prompt */}
          {!browserNotifEnabled && (
            <div className="rounded-3xl border border-[#EED08E] dark:border-[#5C4722] bg-[#FFF4D6] dark:bg-[#2E2414] p-4 flex items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 min-w-0">
                <Bell className="w-4 h-4 text-[#C87A19] dark:text-[#F3C56E] shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-bold text-[#5A3D0E] dark:text-[#F8E2B0]">
                    Notifikasi Rasmi Peranti
                  </p>
                  <p className="text-xs text-[#7A5B22] dark:text-[#DFC48C]">
                    Terima peringatan 30m sebelum aktiviti penting anda.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void onRequestBrowserNotifications()}
                className="px-3 py-1.5 text-xs font-semibold text-white bg-[#EE855E] hover:bg-[#DF724A] rounded-xl cursor-pointer whitespace-nowrap shrink-0"
              >
                Aktifkan
              </button>
            </div>
          )}

          {/* Calm Mint Motivation Card */}
          <div className="rounded-3xl border border-[#CBDAC9] dark:border-[#3A4D3E] bg-[#DFEAD9] dark:bg-[#212E24] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#354E3A]">
                <Leaf className="w-4 h-4 text-[#64998C]" />
                <span>{t.overview.motivationTitle}</span>
              </span>
              <button
                type="button"
                onClick={onRefreshMotivation}
                disabled={motivationLoading}
                className="text-xs sm:text-sm font-semibold text-[#476F64] hover:text-[#2E4F46] inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${motivationLoading ? 'animate-spin' : ''}`} />
                <span>{t.overview.motivationGenerate}</span>
              </button>
            </div>

            {motivation.message ? (
              <>
                <p className="font-display text-base font-semibold text-[#2E3C31] leading-relaxed">
                  &ldquo;{motivation.message}&rdquo;
                </p>
                {motivation.focusAction && (
                  <p className="text-sm text-[#49604E] leading-relaxed">
                    {t.overview.motivationFocusPrefix}: {motivation.focusAction}
                  </p>
                )}
              </>
            ) : (
              <p className="text-sm text-[#49604E] leading-relaxed">{t.overview.motivationEmpty}</p>
            )}

            <div className="pt-3 border-t border-[#C9DAC2]">
              {editingGoal ? (
                <div className="space-y-2">
                  <textarea
                    rows={2}
                    value={goalDraft}
                    onChange={(e) => setGoalDraft(e.target.value)}
                    placeholder={t.overview.motivationGoalPlaceholder}
                    className="w-full px-3 py-2 text-sm text-[#3B2E26] bg-[#FFF9F1] border border-[#BED1B7] rounded-xl focus:outline-none focus:border-[#72A699]"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingGoal(false)}
                      className="text-xs sm:text-sm text-[#4D6352] hover:text-[#2E3C31] cursor-pointer"
                    >
                      {t.dynamic.cancel}
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveGoal}
                      className="px-3.5 py-1.5 text-xs sm:text-sm font-semibold text-white bg-[#6FA69A] rounded-xl cursor-pointer"
                    >
                      {t.dynamic.save}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs sm:text-sm text-[#4F6654] truncate">
                    {motivation.goal
                      ? `${t.overview.motivationGoalPrefix}: ${motivation.goal}`
                      : t.overview.motivationGoalUnset}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setGoalDraft(motivation.goal);
                      setEditingGoal(true);
                    }}
                    className="text-xs sm:text-sm font-semibold text-[#446D62] hover:underline shrink-0 cursor-pointer"
                  >
                    {motivation.goal ? t.overview.editBtn : t.overview.setBtn}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Layer 4: Streamlined 2-Card Bottom Snapshot (visible in Full View) */}
      {!focusMode && (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-5 items-stretch">
        <div className="bg-[#FFF9F1] dark:bg-[#231D19] border border-[#EFE3D1] dark:border-[#3A3029] rounded-3xl p-6 shadow-[0_4px_14px_rgba(92,70,50,0.04)] flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-[#3B2E26] dark:text-[#F6EEE4]">
              {t.overview.outfitBreakfastTitle}
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('persediaan')}
              className="text-xs sm:text-sm font-semibold text-[#EE855E] hover:underline cursor-pointer"
            >
              {t.overview.openLink}
            </button>
          </div>
          <div className="divide-y divide-[#F3E9DB] dark:divide-[#322923] text-sm">
            <div className="py-2.5 first:pt-0 space-y-0.5">
              <p className="font-semibold text-[#3B2E26] dark:text-[#F6EEE4]">
                {t.overview.weatherOutfitLabel}
              </p>
              <p className="text-[#7A6A5E] dark:text-[#B9A99B] line-clamp-2 leading-snug">
                {outfitSuggestion
                  ? `${outfitSuggestion.top} · ${outfitSuggestion.bottom}`
                  : t.overview.weatherOutfitEmpty}
              </p>
            </div>
            <div className="py-2.5 last:pb-0 space-y-0.5">
              <p className="font-semibold text-[#3B2E26] dark:text-[#F6EEE4]">
                {t.overview.topBreakfastLabel}
              </p>
              <p className="text-[#7A6A5E] dark:text-[#B9A99B] line-clamp-2 leading-snug">
                {breakfastOptions[0]
                  ? `${breakfastOptions[0].name} (RM ${breakfastOptions[0].estimatedCostRM.toFixed(2)})`
                  : t.overview.topBreakfastEmpty}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-[#FFF9F1] dark:bg-[#231D19] border border-[#EFE3D1] dark:border-[#3A3029] rounded-3xl p-6 shadow-[0_4px_14px_rgba(92,70,50,0.04)] flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-[#3B2E26] dark:text-[#F6EEE4]">
              {t.overview.selfFamilyTitle}
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('rutin_keluarga')}
              className="text-xs sm:text-sm font-semibold text-[#6FA69A] hover:underline cursor-pointer"
            >
              {t.overview.manageLink}
            </button>
          </div>
          <div className="space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-[#7A6A5E] dark:text-[#B9A99B]">
                {t.overview.personalCareLabel}
              </span>
              <span className="font-mono tabular-nums font-semibold text-[#3B2E26] dark:text-[#F6EEE4]">
                {hygieneDoneCount} / {hygieneItems.length} {t.overview.doneLabel}
              </span>
            </div>
            <div className="pt-2.5 border-t border-[#F3E9DB] dark:border-[#322923] space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[#7A6A5E] dark:text-[#B9A99B]">
                  {t.overview.familyScheduleLabel}
                </span>
                {familyTasks.length === 0 ? (
                  <span className="font-semibold text-[#8C7B6E] dark:text-[#A9988A]">
                    {t.overview.notFilled}
                  </span>
                ) : familyConflictCount > 0 ? (
                  <span className="inline-flex items-center gap-1 font-semibold text-[#D07232]">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    {fmt(t.overview.conflictsLabel, { count: familyConflictCount })}
                  </span>
                ) : (
                  <span className="font-semibold text-[#4E8577] dark:text-[#8EC8B9]">
                    {t.overview.organizedLabel}
                  </span>
                )}
              </div>
              <p className="text-xs sm:text-sm text-[#8C7B6E] dark:text-[#A9988A]">
                {familyTasks.length === 0
                  ? t.overview.familyEmptyDesc
                  : fmt(t.overview.familyCountDesc, { count: familyTasks.length })}
              </p>
            </div>
          </div>
        </div>
      </section>
      )}
    </div>
  );
}
