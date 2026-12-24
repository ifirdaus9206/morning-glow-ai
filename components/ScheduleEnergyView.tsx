'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlarmClock,
  AlertTriangle,
  BatteryCharging,
  Bell,
  BellOff,
  Calendar,
  CalendarDays,
  Check,
  CheckCircle2,
  Circle,
  Download,
  Loader2,
  Mic,
  Navigation,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Square,
  Trash2,
  Upload,
  X,
  Zap,
} from 'lucide-react';
import {
  buildQuickDateStrip,
  formatDateChipLabel,
  formatShortDDMM,
} from '@/lib/dateUtils';
import { useI18n } from '@/lib/i18nContext';
import {
  computePeakWindowFromSleep,
  getEffectiveEnergyMetrics,
} from '@/lib/energyEngine';
import { countScheduleOverlaps } from '@/lib/scheduleEngine';
import type {
  CalendarEventItem,
  DepartureConfig,
  DynamicScheduleUpdate,
  EnergyLevel,
  EnergyProfile,
  PriorityLevel,
  ScheduleItem,
} from '@/lib/types';
import type { RoutinePreset } from '@/lib/routineTemplates';
import EnergyDistributionChart from './EnergyDistributionChart';
import RoutinePresetsBar from './RoutinePresetsBar';
import SummaryDownloadButtons from './SummaryDownloadButtons';

interface ScheduleEnergyViewProps {
  schedule: ScheduleItem[];
  selectedDate: string;
  todayDateKey: string;
  dateActivityCounts: Record<string, number>;
  onSelectDate: (dateKey: string) => void;
  initialFilter?: 'semua' | 'utama' | 'belum' | 'selesai';
  energy: EnergyProfile;
  onUpdateEnergy: (
    partial: Partial<EnergyProfile>,
    options?: { alignSchedule?: boolean }
  ) => void;
  onOpenEnergySettings?: () => void;
  onDownloadSummaryPdf?: () => void;
  onDownloadSummaryText?: () => void;
  onApplyRoutinePreset?: (preset: RoutinePreset, scope: 'today' | 'week') => void;
  onAddSchedule: (item: Omit<ScheduleItem, 'id' | 'completed'>) => void;
  onUpdateScheduleItem: (
    id: string,
    partial: Partial<
      Pick<
        ScheduleItem,
        | 'title'
        | 'time'
        | 'endTime'
        | 'priority'
        | 'energyRequired'
        | 'notes'
        | 'reminderEnabled'
        | 'reminderMinutesBefore'
      >
    >
  ) => void;
  onToggleSchedule: (id: string) => void;
  onDeleteSchedule: (id: string) => void;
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
  departure: DepartureConfig;
  recommendedDeparture: string;
  onSyncFromLiveMap: () => void;
  onOpenLiveMap: () => void;
  onRebalanceNow: () => void;
  onOptimizeByEnergy: () => Promise<void>;
  optimizing: boolean;
  optimizeSummary: string | null;
  onComputeWakeUpAI: () => Promise<void>;
  wakeLoading: boolean;
  aiError: string | null;
  calendarConnected: boolean;
  onSignInGoogle: () => Promise<void>;
  onImportCalendar: () => Promise<void>;
  onExportCalendarConfirmed: () => Promise<void>;
  calendarLoading: boolean;
  calendarEvents: CalendarEventItem[];
  calendarNotice: string | null;
  onVoiceAddSchedule: (payload: {
    audioBase64?: string;
    mimeType?: string;
    transcriptText?: string;
  }) => Promise<{ transcript: string; addedCount: number; summary: string } | null>;
  voiceAdding: boolean;
  onAnalyzeActivityMeta: (
    title: string,
    time: string,
    signal?: AbortSignal
  ) => Promise<{
    priority: PriorityLevel;
    energyRequired: EnergyLevel;
    category: ScheduleItem['category'];
    reason: string;
  } | null>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((ev: { results?: ArrayLike<ArrayLike<{ transcript?: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
}

const ENERGY_KEYS: EnergyLevel[] = ['rendah', 'sederhana', 'tinggi'];

function addMinutesToTime(hhmm: string, minutesToAdd: number): string {
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr) || 0;
  const m = Number(mStr) || 0;
  const total = (((h * 60 + m + minutesToAdd) % 1440) + 1440) % 1440;
  const outH = String(Math.floor(total / 60)).padStart(2, '0');
  const outM = String(total % 60).padStart(2, '0');
  return `${outH}:${outM}`;
}

export default function ScheduleEnergyView({
  schedule,
  selectedDate,
  todayDateKey,
  dateActivityCounts,
  onSelectDate,
  initialFilter = 'semua',
  energy,
  onUpdateEnergy,
  onOpenEnergySettings,
  onDownloadSummaryPdf,
  onDownloadSummaryText,
  onApplyRoutinePreset,
  onAddSchedule,
  onUpdateScheduleItem,
  onToggleSchedule,
  onDeleteSchedule,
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
  departure,
  recommendedDeparture,
  onSyncFromLiveMap,
  onOpenLiveMap,
  onRebalanceNow,
  onOptimizeByEnergy,
  optimizing,
  optimizeSummary,
  onComputeWakeUpAI,
  wakeLoading,
  aiError,
  calendarConnected,
  onSignInGoogle,
  onImportCalendar,
  onExportCalendarConfirmed,
  calendarLoading,
  calendarEvents,
  calendarNotice,
  onVoiceAddSchedule,
  voiceAdding,
  onAnalyzeActivityMeta,
}: ScheduleEnergyViewProps) {
  const { t, fmt, meta } = useI18n();
  const quickDates = useMemo(
    () => buildQuickDateStrip(todayDateKey, selectedDate),
    [todayDateKey, selectedDate]
  );
  const selectedDDMM = formatShortDDMM(selectedDate);
  const [filter, setFilter] = useState<'semua' | 'utama' | 'belum' | 'selesai'>(initialFilter);
  const [title, setTitle] = useState('');
  const [time, setTime] = useState('10:00');
  const [endTime, setEndTime] = useState('11:00');
  const [priority, setPriority] = useState<PriorityLevel>('utama');
  const [energyRequired, setEnergyRequired] = useState<EnergyLevel>('tinggi');
  const [category, setCategory] = useState<ScheduleItem['category']>('kerja');
  const [reminderEnabled, setReminderEnabled] = useState(true);
  const [reminderMinutesDraft, setReminderMinutesDraft] = useState(String(defaultAlertMinutes));
  const [defaultAlertDraft, setDefaultAlertDraft] = useState<string | null>(null);
  const [confirmExportOpen, setConfirmExportOpen] = useState(false);

  // Automatic AI analysis state for Nama Aktiviti -> Tahap & Tenaga
  const [analyzingMeta, setAnalyzingMeta] = useState(false);
  const [autoMetaInfo, setAutoMetaInfo] = useState<{
    priority: PriorityLevel;
    energyRequired: EnergyLevel;
    reason: string;
  } | null>(null);
  const manualMetaOverrideRef = useRef(false);

  // Voice recording state
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [voiceFeedback, setVoiceFeedback] = useState<string | null>(null);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordingTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Inline editing state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editTime, setEditTime] = useState('');
  const [editEndTime, setEditEndTime] = useState('');
  const [editPriority, setEditPriority] = useState<PriorityLevel>('biasa');
  const [editEnergy, setEditEnergy] = useState<EnergyLevel>('sederhana');
  const [editReminderEnabled, setEditReminderEnabled] = useState(true);
  const [editReminderMinutes, setEditReminderMinutes] = useState(String(defaultAlertMinutes));

  const overlapCount = useMemo(() => countScheduleOverlaps(schedule), [schedule]);

  // Clean up mic stream / timers on unmount
  useEffect(() => {
    return () => {
      if (recordingTimerRef.current) clearInterval(recordingTimerRef.current);
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((tr) => tr.stop());
      }
    };
  }, []);

  // Debounced AI auto-analysis whenever user writes Nama Aktiviti
  const trimmedTitle = title.trim();
  useEffect(() => {
    if (trimmedTitle.length < 3 || manualMetaOverrideRef.current) {
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setAnalyzingMeta(true);
      try {
        const result = await onAnalyzeActivityMeta(trimmedTitle, time, controller.signal);
        if (!controller.signal.aborted && result && !manualMetaOverrideRef.current) {
          setPriority(result.priority);
          setEnergyRequired(result.energyRequired);
          setCategory(result.category);
          setReminderEnabled(result.priority === 'utama');
          setAutoMetaInfo({
            priority: result.priority,
            energyRequired: result.energyRequired,
            reason: result.reason,
          });
        }
      } catch {
        // Silently ignore aborted or transient auto-classification errors
      } finally {
        if (!controller.signal.aborted) {
          setAnalyzingMeta(false);
        }
      }
    }, 550);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [trimmedTitle, time, onAnalyzeActivityMeta]);

  const stopRecordingTracks = () => {
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((tr) => tr.stop());
      mediaStreamRef.current = null;
    }
    setIsRecording(false);
    setRecordingSeconds(0);
  };

  const handleStopVoiceRecording = () => {
    const rec = mediaRecorderRef.current;
    if (rec && rec.state !== 'inactive') {
      rec.stop();
    } else {
      stopRecordingTracks();
    }
  };

  const handleStartVoiceRecording = async () => {
    if (voiceAdding) return;
    setVoiceError(null);
    setVoiceFeedback(null);

    if (typeof window === 'undefined') return;

    // Primary path: MediaRecorder -> Gemini multimodal audio transcription & auto-add
    if (navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined') {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaStreamRef.current = stream;

        const mimeCandidates = [
          'audio/webm;codecs=opus',
          'audio/webm',
          'audio/mp4',
          'audio/ogg;codecs=opus',
          'audio/ogg',
        ];
        const chosenMime =
          mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || '';

        const recorder = chosenMime
          ? new MediaRecorder(stream, { mimeType: chosenMime })
          : new MediaRecorder(stream);

        audioChunksRef.current = [];
        mediaRecorderRef.current = recorder;

        recorder.ondataavailable = (ev: BlobEvent) => {
          if (ev.data && ev.data.size > 0) {
            audioChunksRef.current.push(ev.data);
          }
        };

        recorder.onstop = () => {
          const finalMime = (recorder.mimeType || chosenMime || 'audio/webm')
            .split(';')[0]
            .trim()
            .toLowerCase();
          const blob = new Blob(audioChunksRef.current, { type: finalMime });
          audioChunksRef.current = [];
          stopRecordingTracks();

          if (blob.size < 400) {
            setVoiceError('Rakaman terlalu singkat. Sila cuba sebut aktiviti sekali lagi.');
            return;
          }

          const reader = new FileReader();
          reader.onloadend = async () => {
            const dataUrl = String(reader.result || '');
            const base64 = dataUrl.split(',')[1] || '';
            if (!base64) {
              setVoiceError('Gagal memproses audio rakaman.');
              return;
            }
            const res = await onVoiceAddSchedule({
              audioBase64: base64,
              mimeType: finalMime,
            });
            if (res && res.addedCount > 0) {
              setVoiceFeedback(
                fmt(t.scheduleView.voiceAddedBanner, {
                  transcript: res.transcript || res.summary,
                  count: res.addedCount,
                })
              );
            } else if (res) {
              setVoiceError(res.summary || 'Tiada aktiviti dapat dikesan daripada suara.');
            }
          };
          reader.readAsDataURL(blob);
        };

        recorder.start();
        setIsRecording(true);
        setRecordingSeconds(0);
        recordingTimerRef.current = setInterval(() => {
          setRecordingSeconds((prev) => {
            if (prev >= 29) {
              if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
                mediaRecorderRef.current.stop();
              }
              return 30;
            }
            return prev + 1;
          });
        }, 1000);
        return;
      } catch {
        stopRecordingTracks();
        setVoiceError(t.scheduleView.voiceDeniedError);
        return;
      }
    }

    // Fallback path: Web Speech API if MediaRecorder is unavailable
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => SpeechRecognitionLike; webkitSpeechRecognition?: new () => SpeechRecognitionLike }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecognitionLike }).webkitSpeechRecognition;

    if (!SpeechRec) {
      setVoiceError(t.scheduleView.voiceUnsupportedError);
      return;
    }

    try {
      const recognition = new SpeechRec();
      recognition.lang = meta.bcp47;
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      setIsRecording(true);

      recognition.onresult = async (ev: { results?: ArrayLike<ArrayLike<{ transcript?: string }>> }) => {
        setIsRecording(false);
        const spoken = ev.results?.[0]?.[0]?.transcript?.trim() || '';
        if (!spoken) {
          setVoiceError('Tiada suara dikesan. Sila cuba semula.');
          return;
        }
        const res = await onVoiceAddSchedule({ transcriptText: spoken });
        if (res && res.addedCount > 0) {
          setVoiceFeedback(
            fmt(t.scheduleView.voiceAddedBanner, {
              transcript: res.transcript || spoken,
              count: res.addedCount,
            })
          );
        } else if (res) {
          setVoiceError(res.summary || 'Tiada aktiviti dapat dikesan daripada suara.');
        }
      };

      recognition.onerror = () => {
        setIsRecording(false);
        setVoiceError(t.scheduleView.voiceDeniedError);
      };

      recognition.onend = () => {
        setIsRecording(false);
      };

      recognition.start();
    } catch {
      setIsRecording(false);
      setVoiceError(t.scheduleView.voiceUnsupportedError);
    }
  };

  const exportableTasks = useMemo(
    () => schedule.filter((s) => !s.completed).slice(0, 8),
    [schedule]
  );

  const sleepCycleOptions = useMemo(() => {
    return [4, 5, 6].map((cycles) => {
      const totalMinutes = 15 + cycles * 90;
      const wake = addMinutesToTime(energy.bedTime, totalMinutes);
      const hours = (cycles * 90) / 60;
      return {
        cycles,
        hours,
        wakeTime: wake,
      };
    });
  }, [energy.bedTime]);

  const energyMetrics = useMemo(() => getEffectiveEnergyMetrics(energy), [energy]);

  const handleSyncPeakWithSleep = () => {
    const calc = computePeakWindowFromSleep(
      energy.bedTime || '23:00',
      energy.recommendedWake || '06:30'
    );
    onUpdateEnergy(
      {
        peakStart: calc.peakStart,
        peakEnd: calc.peakEnd,
        pagi: calc.pagi,
        tengahHari: calc.tengahHari,
        petang: calc.petang,
        autoSyncPeakWithSleep: true,
        wakeAdvice: calc.summary,
      },
      { alignSchedule: schedule.length >= 2 }
    );
  };

  const filteredSchedule = useMemo(() => {
    return schedule.filter((item) => {
      if (filter === 'utama') return item.priority === 'utama';
      if (filter === 'belum') return !item.completed;
      if (filter === 'selesai') return item.completed;
      return true;
    });
  }, [schedule, filter]);

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const parsedMins = Math.max(1, Math.min(180, Math.round(Number(reminderMinutesDraft) || defaultAlertMinutes)));
    onAddSchedule({
      date: selectedDate,
      title: title.trim(),
      time,
      endTime,
      priority,
      energyRequired,
      category,
      reminderEnabled,
      reminderMinutesBefore: parsedMins,
    });
    setTitle('');
    setAutoMetaInfo(null);
    manualMetaOverrideRef.current = false;
    setReminderMinutesDraft(String(defaultAlertMinutes));
  };

  const startInlineEdit = (item: ScheduleItem) => {
    setEditingId(item.id);
    setEditTitle(item.title);
    setEditTime(item.time);
    setEditEndTime(item.endTime);
    setEditPriority(item.priority);
    setEditEnergy(item.energyRequired);
    setEditReminderEnabled(item.reminderEnabled ?? item.priority === 'utama');
    setEditReminderMinutes(String(item.reminderMinutesBefore ?? defaultAlertMinutes));
  };

  const saveInlineEdit = () => {
    if (!editingId || !editTitle.trim()) return;
    const parsedMins = Math.max(1, Math.min(180, Math.round(Number(editReminderMinutes) || defaultAlertMinutes)));
    onUpdateScheduleItem(editingId, {
      title: editTitle.trim(),
      time: editTime,
      endTime: editEndTime,
      priority: editPriority,
      energyRequired: editEnergy,
      reminderEnabled: editReminderEnabled,
      reminderMinutesBefore: parsedMins,
    });
    setEditingId(null);
  };

  const handleConfirmExport = async () => {
    setConfirmExportOpen(false);
    await onExportCalendarConfirmed();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#3B2E26] tracking-tight">
            {t.scheduleView.title}
          </h1>
          <p className="text-[15px] text-[#7A6A5E] mt-1">{t.scheduleView.subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {onDownloadSummaryPdf && onDownloadSummaryText && (
            <SummaryDownloadButtons
              compact
              onDownloadPdf={onDownloadSummaryPdf}
              onDownloadText={onDownloadSummaryText}
            />
          )}
          <button
            type="button"
            onClick={onOptimizeByEnergy}
            disabled={optimizing}
            className="inline-flex items-center justify-center gap-2 min-h-[42px] px-5 py-2 text-sm font-semibold text-white bg-[#EE855E] hover:bg-[#DF724A] rounded-2xl shadow-[0_4px_12px_rgba(238,133,94,0.3)] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
          >
            {optimizing ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <BatteryCharging className="w-4 h-4" />
            )}
            <span>{t.scheduleView.optimizeEnergyBtn}</span>
          </button>
        </div>
      </div>

      {aiError && (
        <div className="p-4 rounded-2xl border border-[#F0C2BA] bg-[#FDF1EE] text-sm text-[#9E3F34]">
          {aiError}
        </div>
      )}

      {optimizeSummary && (
        <div className="p-4 rounded-2xl border border-[#CEE0C6] bg-[#DFEAD9] text-sm text-[#39573C]">
          {t.scheduleView.aiSummaryPrefix}: {optimizeSummary}
        </div>
      )}

      {/* Google Calendar Sync Bar */}
      <section className="bg-[#FFF9F1] border border-[#EFE3D1] rounded-3xl p-6 shadow-[0_6px_18px_rgba(92,70,50,0.05)] space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <span className="w-10 h-10 rounded-2xl bg-[#D6E3EB] flex items-center justify-center shrink-0">
              <Calendar className="w-5 h-5 text-[#4A7094]" />
            </span>
            <div>
              <h2 className="font-display text-base font-bold text-[#3B2E26]">
                {t.scheduleView.gcalTitle}
              </h2>
              <p className="text-sm text-[#7A6A5E] mt-0.5">
                {calendarConnected
                  ? t.scheduleView.gcalConnectedDesc
                  : t.scheduleView.gcalDisconnectedDesc}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {!calendarConnected ? (
              <button
                type="button"
                onClick={onSignInGoogle}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#3B2E26] bg-white hover:bg-[#FDF7EE] border border-[#DFD2C2] rounded-full shadow-[0_3px_10px_rgba(92,70,50,0.06)] cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4 text-[#4285F4]" />
                <span>{t.scheduleView.signInGoogle}</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={onImportCalendar}
                  disabled={calendarLoading}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#6FA69A] hover:bg-[#5B9185] rounded-full transition-colors cursor-pointer disabled:opacity-50"
                >
                  {calendarLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Download className="w-4 h-4" />
                  )}
                  <span>{t.scheduleView.importToday}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmExportOpen(true)}
                  disabled={calendarLoading || exportableTasks.length === 0}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#3B2E26] bg-[#FCE7B8] hover:bg-[#F5DA9D] border border-[#EED08E] rounded-full transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Upload className="w-4 h-4" />
                  <span>
                    {t.scheduleView.exportCalendar} ({exportableTasks.length})
                  </span>
                </button>
              </>
            )}
          </div>
        </div>

        {calendarNotice && (
          <p className="text-sm text-[#4C7A6F] font-medium pt-1">{calendarNotice}</p>
        )}

        {calendarEvents.length > 0 && (
          <div className="pt-3 border-t border-[#F2E7D8] flex flex-wrap gap-2">
            {calendarEvents.map((ev) => (
              <span
                key={ev.id}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#D6E3EB]/60 text-sm text-[#2C4154]"
              >
                <span className="font-mono font-semibold">{ev.startTime}</span>
                <span>{ev.summary}</span>
              </span>
            ))}
          </div>
        )}
      </section>

      {/* Confirmation Dialog for Exporting Google Calendar Events */}
      {confirmExportOpen && (
        <div className="fixed inset-0 z-50 bg-[#3B2E26]/40 backdrop-blur-[1px] flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#FFF9F1] border border-[#EFE3D1] rounded-3xl p-6 shadow-xl space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="font-display text-lg font-bold text-[#3B2E26]">
                  {t.scheduleView.confirmExportTitle}
                </h3>
                <p className="text-sm text-[#7A6A5E] mt-1">
                  {fmt(t.scheduleView.confirmExportDesc, { count: exportableTasks.length })}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setConfirmExportOpen(false)}
                aria-label="Close dialog"
                className="p-1 text-[#8C7B6E] hover:text-[#3B2E26] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <ul className="max-h-52 overflow-y-auto divide-y divide-[#F3E9DB] rounded-2xl bg-[#FDF7EE] border border-[#EFE3D1] px-3.5">
              {exportableTasks.map((task) => (
                <li key={task.id} className="py-2.5 flex items-center justify-between gap-2 text-sm">
                  <span className="font-semibold text-[#3B2E26] truncate">{task.title}</span>
                  <span className="font-mono text-[#7A6A5E] shrink-0">
                    {task.time}–{task.endTime}
                  </span>
                </li>
              ))}
            </ul>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setConfirmExportOpen(false)}
                className="px-4 py-2 text-sm font-semibold text-[#6B5A4E] bg-[#F3E9DB] hover:bg-[#EAE0D0] rounded-full cursor-pointer"
              >
                {t.dynamic.cancel}
              </button>
              <button
                type="button"
                onClick={handleConfirmExport}
                className="px-4 py-2 text-sm font-semibold text-white bg-[#EE855E] hover:bg-[#DF724A] rounded-full cursor-pointer"
              >
                {t.scheduleView.confirmExportBtn}
              </button>
            </div>
          </div>
        </div>
      )}

      <EnergyDistributionChart
        energy={energy}
        schedule={schedule}
        onUpdateEnergy={onUpdateEnergy}
        onOpenEnergySettings={onOpenEnergySettings}
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        <section className="bg-[#FFF9F1] border border-[#EFE3D1] rounded-3xl p-6 shadow-[0_6px_18px_rgba(92,70,50,0.05)] flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-[#3B2E26]">
                  {t.scheduleView.wakeTitle}
                </h2>
                <p className="text-sm text-[#7A6A5E] mt-0.5">{t.scheduleView.wakeDesc}</p>
              </div>
              <span className="w-10 h-10 rounded-2xl bg-[#FCE7B8] flex items-center justify-center shrink-0">
                <AlarmClock className="w-5 h-5 text-[#D69B3A]" />
              </span>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="bed-time"
                  className="block text-sm font-semibold text-[#5A4B40] mb-1.5"
                >
                  {t.scheduleView.bedTime}
                </label>
                <input
                  id="bed-time"
                  type="time"
                  value={energy.bedTime}
                  onChange={(e) => onUpdateEnergy({ bedTime: e.target.value })}
                  className="w-full px-3.5 py-2.5 font-mono tabular-nums text-sm text-[#3B2E26] bg-[#FDF7EE] border border-[#EBDCCB] rounded-2xl focus:outline-none focus:bg-white focus:border-[#EE855E]"
                />
              </div>
              <div>
                <label
                  htmlFor="first-commitment"
                  className="block text-sm font-semibold text-[#5A4B40] mb-1.5"
                >
                  {t.scheduleView.firstActivity}
                </label>
                <input
                  id="first-commitment"
                  type="time"
                  value={energy.firstCommitment}
                  onChange={(e) => onUpdateEnergy({ firstCommitment: e.target.value })}
                  className="w-full px-3.5 py-2.5 font-mono tabular-nums text-sm text-[#3B2E26] bg-[#FDF7EE] border border-[#EBDCCB] rounded-2xl focus:outline-none focus:bg-white focus:border-[#EE855E]"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 pt-1">
              {sleepCycleOptions.map((opt) => (
                <button
                  key={opt.cycles}
                  type="button"
                  onClick={() => onUpdateEnergy({ recommendedWake: opt.wakeTime })}
                  className={`p-3.5 rounded-2xl border text-start transition-colors cursor-pointer ${
                    energy.recommendedWake === opt.wakeTime
                      ? 'border-[#EE855E] bg-[#FAD7C7]/55'
                      : 'border-[#EFE3D1] hover:border-[#DFCBB5] bg-[#FDF7EE]'
                  }`}
                >
                  <p className="font-mono tabular-nums text-xl font-bold text-[#3B2E26]">
                    {opt.wakeTime}
                  </p>
                  <p className="text-xs text-[#6B5A4E] mt-1 font-mono tabular-nums">
                    {opt.cycles} {t.scheduleView.cyclesLabel} · {opt.hours}{' '}
                    {t.scheduleView.hoursLabel}
                  </p>
                </button>
              ))}
            </div>

            <div className="pt-3 border-t border-[#F2E7D8] space-y-1">
              <p className="text-sm font-medium text-[#6B5A4E]">
                {t.scheduleView.selectedWake}:{' '}
                <span className="font-mono tabular-nums text-[#5C8F83] font-bold">
                  {energy.recommendedWake}
                </span>
              </p>
              <p className="text-sm text-[#5A4B40] leading-relaxed">
                {energy.wakeAdvice || t.scheduleView.wakeEmptyAdvice}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onComputeWakeUpAI}
            disabled={wakeLoading}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#6FA69A] hover:bg-[#5B9185] rounded-full transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${wakeLoading ? 'animate-spin' : ''}`} />
            <span>{t.scheduleView.computeWakeBtn}</span>
          </button>
        </section>

        <section className="bg-[#FFF9F1] dark:bg-[#231D19] border border-[#EFE3D1] dark:border-[#3A3029] rounded-3xl p-6 shadow-[0_6px_18px_rgba(92,70,50,0.05)] flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-[#3B2E26] dark:text-[#F6EEE4]">
                  {t.scheduleView.energyTitle}
                </h2>
                <p className="text-sm text-[#7A6A5E] dark:text-[#B8A89A] mt-0.5">
                  {t.scheduleView.energyDesc}
                </p>
              </div>
              {onOpenEnergySettings && (
                <button
                  type="button"
                  onClick={onOpenEnergySettings}
                  className="min-h-[44px] px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#D96B43] dark:text-[#F49A76] bg-[#FDF7EE] dark:bg-[#191411] border border-[#ECC3AB] dark:border-[#4A3B31] hover:bg-[#FAD7C7]/45 dark:hover:bg-[#31251D] rounded-2xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Tetapan Penuh
                </button>
              )}
            </div>

            {/* Sleep-Synced Peak Energy Window */}
            <div className="p-4 rounded-2xl bg-[#FDF7EE] dark:bg-[#191411] border border-[#EFE3D1] dark:border-[#3A3027] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Zap className="w-4 h-4 text-[#EE855E]" />
                  <span className="text-sm font-bold text-[#3B2E26] dark:text-[#F6EEE4]">
                    Waktu Tenaga Puncak
                  </span>
                </div>
                <span className="text-xs font-mono tabular-nums text-[#6B5A4E] dark:text-[#B8A89A]">
                  Tidur {energy.bedTime} → Bangun {energy.recommendedWake} ·{' '}
                  {energyMetrics.sleepHoursFormatted}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="inline-peak-start"
                    className="block text-xs font-semibold text-[#5A4B40] dark:text-[#D5C3B4] mb-1"
                  >
                    Mula Puncak
                  </label>
                  <input
                    id="inline-peak-start"
                    type="time"
                    value={energyMetrics.peakStart}
                    onChange={(e) =>
                      onUpdateEnergy({
                        peakStart: e.target.value,
                        autoSyncPeakWithSleep: false,
                      })
                    }
                    className="w-full min-h-[44px] px-3 py-2 font-mono tabular-nums text-sm font-semibold text-[#3B2E26] dark:text-[#F6EEE4] bg-[#FFF9F1] dark:bg-[#231D19] border border-[#EBDCCB] dark:border-[#3E332A] rounded-xl focus:outline-none focus:border-[#EE855E]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="inline-peak-end"
                    className="block text-xs font-semibold text-[#5A4B40] dark:text-[#D5C3B4] mb-1"
                  >
                    Tamat Puncak
                  </label>
                  <input
                    id="inline-peak-end"
                    type="time"
                    value={energyMetrics.peakEnd}
                    onChange={(e) =>
                      onUpdateEnergy({
                        peakEnd: e.target.value,
                        autoSyncPeakWithSleep: false,
                      })
                    }
                    className="w-full min-h-[44px] px-3 py-2 font-mono tabular-nums text-sm font-semibold text-[#3B2E26] dark:text-[#F6EEE4] bg-[#FFF9F1] dark:bg-[#231D19] border border-[#EBDCCB] dark:border-[#3E332A] rounded-xl focus:outline-none focus:border-[#EE855E]"
                  />
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
                <p className="text-xs text-[#6B5A4E] dark:text-[#B8A89A] leading-relaxed">
                  Cadangan ritma tidur:{' '}
                  <span className="font-mono tabular-nums font-semibold text-[#D96B43] dark:text-[#F49A76]">
                    {energyMetrics.recommendedPeakStart}–{energyMetrics.recommendedPeakEnd}
                  </span>{' '}
                  · Rehat {energyMetrics.dipStart}–{energyMetrics.dipEnd}
                </p>
                <button
                  type="button"
                  onClick={handleSyncPeakWithSleep}
                  className="min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-semibold text-white bg-[#EE855E] hover:bg-[#DF724A] transition-colors whitespace-nowrap shrink-0 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Sesuaikan Ikut Rutin Tidur</span>
                </button>
              </div>
            </div>

            <div className="space-y-4 pt-1">
              {(
                [
                  {
                    key: 'pagi' as const,
                    label: t.scheduleView.morningSlot,
                    window: '07:00 – 12:00',
                    val: energy.pagi,
                  },
                  {
                    key: 'tengahHari' as const,
                    label: t.scheduleView.middaySlot,
                    window: '12:00 – 15:00',
                    val: energy.tengahHari,
                  },
                  {
                    key: 'petang' as const,
                    label: t.scheduleView.afternoonSlot,
                    window: '15:00 – 18:30',
                    val: energy.petang,
                  },
                ] as const
              ).map((slot) => (
                <div
                  key={slot.key}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3.5 border-b border-[#F2E7D8] dark:border-[#322923] last:border-b-0 last:pb-0"
                >
                  <div>
                    <p className="text-[15px] font-semibold text-[#3B2E26] dark:text-[#F6EEE4]">
                      {slot.label}
                    </p>
                    <p className="text-xs text-[#7A6A5E] dark:text-[#A9988A] font-mono tabular-nums">
                      {slot.window}
                    </p>
                  </div>
                  <div className="inline-flex items-center gap-1 p-1 bg-[#F3E9DB] dark:bg-[#191411] rounded-full shrink-0">
                    {ENERGY_KEYS.map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => onUpdateEnergy({ [slot.key]: lvl })}
                        className={`min-h-[38px] px-3.5 py-1.5 text-sm font-semibold rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          slot.val === lvl
                            ? 'bg-[#EE855E] text-white'
                            : 'text-[#6B5A4E] dark:text-[#B8A89A] hover:text-[#3B2E26] dark:hover:text-[#F6EEE4]'
                        }`}
                      >
                        {t.energy[lvl]}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-[#F2E7D8] dark:border-[#322923] text-sm text-[#5A4B40] dark:text-[#D5C3B4] leading-relaxed">
            {t.scheduleView.energyNote}
          </div>
        </section>
      </div>

      {onApplyRoutinePreset && (
        <RoutinePresetsBar onApplyPreset={onApplyRoutinePreset} />
      )}

      {/* Dynamic Schedule List Section */}
      <section className="bg-[#FFF9F1] border border-[#EFE3D1] rounded-3xl shadow-[0_6px_18px_rgba(92,70,50,0.05)] overflow-hidden">
        <div className="p-6 border-b border-[#F2E7D8] space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-bold text-[#3B2E26]">
                {t.scheduleView.listTitle} ·{' '}
                <span className="font-mono text-[#D96B43]">{selectedDDMM}</span>
              </h2>
              <p className="text-sm text-[#7A6A5E] mt-0.5 font-mono tabular-nums">
                {fmt(t.scheduleView.listMeta, {
                  total: schedule.length,
                  top: schedule.filter((s) => s.priority === 'utama').length,
                })}
              </p>
            </div>

            <div className="inline-flex items-center gap-1 p-1 bg-[#F3E9DB] rounded-full self-start">
              {(
                [
                  { id: 'semua', label: t.scheduleView.filterAll },
                  { id: 'utama', label: t.scheduleView.filterTop },
                  { id: 'belum', label: t.scheduleView.filterPending },
                  { id: 'selesai', label: t.scheduleView.filterDone },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`px-3.5 py-1.5 text-sm font-semibold rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    filter === tab.id
                      ? 'bg-[#6FA69A] text-white'
                      : 'text-[#6B5A4E] hover:text-[#3B2E26]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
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

          {/* Dynamic Auto-Update, Mesej Amaran ON/OFF & Auto Kira dari Peta Live Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 p-3.5 rounded-2xl bg-[#FDF7EE] border border-[#EFE3D1]">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onToggleAutoDynamic}
                title={t.dynamic.toggleTooltip}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl border transition-colors cursor-pointer ${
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

              {/* Master Mesej Amaran ON/OFF + Editable Default Minutes */}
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
                  <label htmlFor="default-alert-mins" className="font-medium whitespace-nowrap">
                    {t.scheduleView.alertBeforeLabel}:
                  </label>
                  <input
                    id="default-alert-mins"
                    type="number"
                    min={1}
                    max={180}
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
                    className="w-14 px-1.5 py-0.5 text-center font-mono tabular-nums font-semibold text-[#3B2E26] bg-[#FDF7EE] border border-[#E4D6C3] rounded-lg focus:outline-none focus:border-[#EE855E]"
                  />
                  <span className="text-[#7A6A5E] whitespace-nowrap">
                    {t.scheduleView.alertMinUnit}
                  </span>
                </div>
              )}

              {overlapCount > 0 ? (
                <button
                  type="button"
                  onClick={onRebalanceNow}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#9E3F34] bg-[#FBE7E3] hover:bg-[#F7D7D0] border border-[#F0C2BA] rounded-xl cursor-pointer"
                >
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>
                    {fmt(t.dynamic.overlapWarning, { count: overlapCount })} ·{' '}
                    {t.dynamic.rebalanceNow}
                  </span>
                </button>
              ) : (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-[#4E8577] px-2">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{t.dynamic.noOverlaps}</span>
                </span>
              )}
            </div>

            {/* Auto Kira dari Peta Live (replaces manual +15m/+30m/-15m shift buttons) */}
            <div className="flex flex-wrap items-center gap-2">
              {departure.liveTraffic ? (
                <>
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2E5469] bg-[#E5EFF5] border border-[#C6DCE8] px-3 py-1.5 rounded-xl">
                    <Navigation className="w-3.5 h-3.5 text-[#4A7094] shrink-0" />
                    <span className="truncate max-w-[260px]">
                      {fmt(t.scheduleView.liveMapSyncLabel, {
                        mins: departure.liveTraffic.liveDurationMin,
                        dest: departure.destination || departure.liveTraffic.destinationLabel,
                        dep: recommendedDeparture,
                      })}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={onSyncFromLiveMap}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#4E8577] hover:bg-[#3E7164] rounded-xl transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Navigation className="w-3.5 h-3.5" />
                    <span>{t.scheduleView.liveMapSyncBtn}</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={onOpenLiveMap}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#3C5B75] bg-[#E5EFF5] hover:bg-[#D6E6F0] border border-[#C1D4E0] rounded-xl transition-colors cursor-pointer"
                >
                  <Navigation className="w-3.5 h-3.5 text-[#4A7094]" />
                  <span>{t.scheduleView.liveMapNoRouteHint}</span>
                </button>
              )}
            </div>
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
        </div>

        {/* Voice-to-Activity Quick Entry Bar */}
        <div className="px-6 py-4 bg-[#FAF2E6] border-b border-[#EFE3D1] space-y-2.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() =>
                  isRecording ? handleStopVoiceRecording() : void handleStartVoiceRecording()
                }
                disabled={voiceAdding}
                className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white rounded-2xl shadow-[0_4px_12px_rgba(92,62,42,0.16)] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 ${
                  isRecording
                    ? 'bg-[#C84B3B] hover:bg-[#AD3B2C]'
                    : 'bg-[#4E8577] hover:bg-[#3F7164]'
                }`}
              >
                {voiceAdding ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : isRecording ? (
                  <Square className="w-4 h-4 fill-current" />
                ) : (
                  <Mic className="w-4 h-4" />
                )}
                <span>
                  {voiceAdding
                    ? t.scheduleView.voiceProcessing
                    : isRecording
                      ? `${t.scheduleView.voiceStopBtn} (0:${String(recordingSeconds).padStart(2, '0')})`
                      : t.scheduleView.voiceAddBtn}
                </span>
              </button>

              <p className="text-xs sm:text-sm text-[#5A4B40] leading-snug">
                {isRecording ? (
                  <span className="inline-flex items-center gap-2 font-semibold text-[#B44032]">
                    <span className="relative flex h-2.5 w-2.5">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#F27D6E] opacity-80" />
                      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#D94F3D]" />
                    </span>
                    {t.scheduleView.voiceListening}
                  </span>
                ) : (
                  t.scheduleView.voiceHint
                )}
              </p>
            </div>
          </div>

          {voiceFeedback && (
            <div className="px-3.5 py-2 rounded-xl bg-[#E7F1E4] border border-[#C6DDC0] text-xs sm:text-sm font-medium text-[#2E4E35] flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#4E8577] shrink-0" />
              <span>{voiceFeedback}</span>
            </div>
          )}

          {voiceError && (
            <div className="px-3.5 py-2 rounded-xl bg-[#FDF1EE] border border-[#F0C2BA] text-xs sm:text-sm text-[#9E3F34]">
              {voiceError}
            </div>
          )}
        </div>

        {/* Add Activity Form (with AI Auto-Analysis for Tahap & Tenaga) */}
        <form
          onSubmit={handleAddSubmit}
          className="px-6 py-4 bg-[#FDF7EE] border-b border-[#F2E7D8] space-y-2.5"
        >
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
            <div className="md:col-span-4">
              <label
                htmlFor="new-task-title"
                className="block text-sm font-semibold text-[#5A4B40] mb-1"
              >
                {t.scheduleView.activityName}
              </label>
              <input
                id="new-task-title"
                type="text"
                value={title}
                onChange={(e) => {
                  const nextVal = e.target.value;
                  manualMetaOverrideRef.current = false;
                  setTitle(nextVal);
                  if (nextVal.trim().length < 3) {
                    setAnalyzingMeta(false);
                    setAutoMetaInfo(null);
                  }
                }}
                placeholder={t.scheduleView.activityPlaceholder}
                className="w-full px-3.5 py-2.5 text-sm text-[#3B2E26] bg-white border border-[#EBDCCB] rounded-2xl focus:outline-none focus:border-[#EE855E]"
              />
            </div>
            <div className="md:col-span-2">
              <label
                htmlFor="new-task-start"
                className="block text-sm font-semibold text-[#5A4B40] mb-1"
              >
                {t.scheduleView.startTime}
              </label>
              <input
                id="new-task-start"
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="w-full px-3.5 py-2.5 font-mono tabular-nums text-sm text-[#3B2E26] bg-white border border-[#EBDCCB] rounded-2xl focus:outline-none focus:border-[#EE855E]"
              />
            </div>
            <div className="md:col-span-2">
              <label
                htmlFor="new-task-end"
                className="block text-sm font-semibold text-[#5A4B40] mb-1"
              >
                {t.scheduleView.endTime}
              </label>
              <input
                id="new-task-end"
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full px-3.5 py-2.5 font-mono tabular-nums text-sm text-[#3B2E26] bg-white border border-[#EBDCCB] rounded-2xl focus:outline-none focus:border-[#EE855E]"
              />
            </div>
            <div className="md:col-span-1">
              <label
                htmlFor="new-task-prio"
                className="flex items-center gap-1 text-sm font-semibold text-[#5A4B40] mb-1"
              >
                <span>{t.scheduleView.level}</span>
                {analyzingMeta && <Loader2 className="w-3 h-3 animate-spin text-[#4E8577]" />}
              </label>
              <select
                id="new-task-prio"
                value={priority}
                onChange={(e) => {
                  manualMetaOverrideRef.current = true;
                  setAutoMetaInfo(null);
                  setPriority(e.target.value as PriorityLevel);
                }}
                className={`w-full px-2.5 py-2.5 text-sm text-[#3B2E26] bg-white border rounded-2xl focus:outline-none focus:border-[#EE855E] ${
                  autoMetaInfo ? 'border-[#72A699] bg-[#F5FBF8]' : 'border-[#EBDCCB]'
                }`}
              >
                <option value="utama">{t.priority.utama}</option>
                <option value="biasa">{t.priority.biasa}</option>
              </select>
            </div>
            <div className="md:col-span-1">
              <label
                htmlFor="new-task-energy"
                className="flex items-center gap-1 text-sm font-semibold text-[#5A4B40] mb-1"
              >
                <span>{t.scheduleView.energyLabel}</span>
                {analyzingMeta && <Loader2 className="w-3 h-3 animate-spin text-[#4E8577]" />}
              </label>
              <select
                id="new-task-energy"
                value={energyRequired}
                onChange={(e) => {
                  manualMetaOverrideRef.current = true;
                  setAutoMetaInfo(null);
                  setEnergyRequired(e.target.value as EnergyLevel);
                }}
                className={`w-full px-2.5 py-2.5 text-sm text-[#3B2E26] bg-white border rounded-2xl focus:outline-none focus:border-[#EE855E] ${
                  autoMetaInfo ? 'border-[#72A699] bg-[#F5FBF8]' : 'border-[#EBDCCB]'
                }`}
              >
                <option value="tinggi">{t.energy.tinggi}</option>
                <option value="sederhana">{t.energy.sederhana}</option>
                <option value="rendah">{t.energy.rendah}</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <button
                type="submit"
                disabled={!title.trim()}
                className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-white bg-[#EE855E] hover:bg-[#DF724A] rounded-full transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50"
              >
                <Plus className="w-4 h-4" />
                <span>{t.scheduleView.addBtn}</span>
              </button>
            </div>
          </div>

          {/* Per-Activity Editable Reminder Alert Row in Add Form */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setReminderEnabled((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl border transition-colors cursor-pointer ${
                  reminderEnabled
                    ? 'bg-[#FCE7B8] text-[#6B4A14] border-[#E8C77B]'
                    : 'bg-white text-[#7A6A5E] border-[#EBDCCB]'
                }`}
              >
                {reminderEnabled ? (
                  <Bell className="w-3.5 h-3.5 text-[#C87A19]" />
                ) : (
                  <BellOff className="w-3.5 h-3.5 text-[#9C8B7E]" />
                )}
                <span>
                  {reminderEnabled ? t.scheduleView.alertOnShort : t.scheduleView.alertOffShort}
                </span>
              </button>

              {reminderEnabled && (
                <div className="inline-flex items-center gap-1.5 text-xs text-[#5A4B40]">
                  <label htmlFor="new-task-reminder-mins" className="font-medium">
                    {t.scheduleView.alertBeforeLabel}:
                  </label>
                  <input
                    id="new-task-reminder-mins"
                    type="number"
                    min={1}
                    max={180}
                    value={reminderMinutesDraft}
                    onChange={(e) => setReminderMinutesDraft(e.target.value)}
                    className="w-16 px-2 py-1 text-center font-mono tabular-nums font-semibold text-[#3B2E26] bg-white border border-[#EBDCCB] rounded-xl focus:outline-none focus:border-[#EE855E]"
                  />
                  <span className="text-[#7A6A5E]">{t.scheduleView.alertMinUnit}</span>
                </div>
              )}
            </div>

            {(analyzingMeta || autoMetaInfo) && (
              <div className="flex items-center gap-2 text-xs text-[#3C6A5E]">
                {analyzingMeta ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                    <span>{t.scheduleView.aiAutoAnalyzing}</span>
                  </>
                ) : autoMetaInfo ? (
                  <>
                    <Sparkles className="w-3.5 h-3.5 text-[#4E8577] shrink-0" />
                    <span className="font-semibold">
                      {fmt(t.scheduleView.aiAutoApplied, {
                        priority: t.priority[autoMetaInfo.priority],
                        energy: t.energy[autoMetaInfo.energyRequired],
                      })}
                    </span>
                    {autoMetaInfo.reason && (
                      <span className="text-[#6B5A4E] truncate max-w-[260px]">
                        — {autoMetaInfo.reason}
                      </span>
                    )}
                  </>
                ) : null}
              </div>
            )}
          </div>
        </form>

        <div className="overflow-x-auto">
          <table className="w-full text-start border-collapse">
            <thead>
              <tr className="border-b border-[#F2E7D8] text-xs font-semibold text-[#7A6A5E] uppercase tracking-wider">
                <th className="py-3.5 ps-6 pe-3 w-12">{t.scheduleView.colStatus}</th>
                <th className="py-3.5 px-3 w-40">{t.scheduleView.colTime}</th>
                <th className="py-3.5 px-3">{t.scheduleView.colActivity}</th>
                <th className="py-3.5 px-3 w-28">{t.scheduleView.colPriority}</th>
                <th className="py-3.5 px-3 w-28">{t.scheduleView.colEnergy}</th>
                <th className="py-3.5 ps-3 pe-6 w-36 text-end">{t.scheduleView.colActions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3E9DB] text-sm">
              {filteredSchedule.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-sm text-[#7A6A5E]">
                    {schedule.length === 0
                      ? `Belum ada butiran aktiviti diisi untuk tarikh ${selectedDDMM}. Isi borang di atas atau sebut melalui suara — makluman hanya diberi selepas anda mengisi butiran.`
                      : t.scheduleView.emptyFilter}
                  </td>
                </tr>
              ) : (
                filteredSchedule.map((item) => {
                  const isEditing = editingId === item.id;
                  const isHighlighted = highlightedScheduleIds.includes(item.id);
                  return (
                    <tr
                      key={item.id}
                      className={`hover:bg-[#FDF7EE] transition-colors ${
                        item.completed ? 'opacity-60' : ''
                      } ${isHighlighted ? 'bg-[#FCE7B8]/45' : ''}`}
                    >
                      <td className="py-3.5 ps-6 pe-3">
                        <button
                          type="button"
                          onClick={() => onToggleSchedule(item.id)}
                          className="text-[#B4A394] hover:text-[#72A699] cursor-pointer"
                        >
                          {item.completed ? (
                            <CheckCircle2 className="w-5 h-5 text-[#72A699]" />
                          ) : (
                            <Circle className="w-5 h-5" />
                          )}
                        </button>
                      </td>

                      <td className="py-3.5 px-3 font-mono tabular-nums text-sm text-[#6B5A4E] whitespace-nowrap">
                        {isEditing ? (
                          <div className="flex items-center gap-1">
                            <input
                              type="time"
                              value={editTime}
                              onChange={(e) => setEditTime(e.target.value)}
                              className="w-24 px-2 py-1 text-xs bg-white border border-[#DFCBB5] rounded-lg"
                            />
                            <span>–</span>
                            <input
                              type="time"
                              value={editEndTime}
                              onChange={(e) => setEditEndTime(e.target.value)}
                              className="w-24 px-2 py-1 text-xs bg-white border border-[#DFCBB5] rounded-lg"
                            />
                          </div>
                        ) : (
                          `${item.time} – ${item.endTime}`
                        )}
                      </td>

                      <td className="py-3.5 px-3">
                        {isEditing ? (
                          <div className="space-y-2">
                            <input
                              type="text"
                              value={editTitle}
                              onChange={(e) => setEditTitle(e.target.value)}
                              onKeyDown={(e) => e.key === 'Enter' && saveInlineEdit()}
                              className="w-full px-3 py-1.5 text-sm text-[#3B2E26] bg-white border border-[#EE855E] rounded-xl focus:outline-none"
                            />
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setEditReminderEnabled((prev) => !prev)}
                                className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg border cursor-pointer ${
                                  editReminderEnabled
                                    ? 'bg-[#FCE7B8] text-[#6B4A14] border-[#E8C77B]'
                                    : 'bg-[#F3E9DB] text-[#7A6A5E] border-[#E4D6C3]'
                                }`}
                              >
                                {editReminderEnabled ? (
                                  <Bell className="w-3 h-3 text-[#C87A19]" />
                                ) : (
                                  <BellOff className="w-3 h-3 text-[#8C7B6E]" />
                                )}
                                <span>
                                  {editReminderEnabled
                                    ? t.scheduleView.alertOnShort
                                    : t.scheduleView.alertOffShort}
                                </span>
                              </button>
                              {editReminderEnabled && (
                                <div className="inline-flex items-center gap-1 text-xs text-[#5A4B40]">
                                  <input
                                    type="number"
                                    min={1}
                                    max={180}
                                    value={editReminderMinutes}
                                    onChange={(e) => setEditReminderMinutes(e.target.value)}
                                    className="w-14 px-1.5 py-0.5 text-center font-mono tabular-nums bg-white border border-[#DFCBB5] rounded-lg focus:outline-none focus:border-[#EE855E]"
                                  />
                                  <span className="text-[#7A6A5E]">
                                    {t.scheduleView.alertMinUnit}
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>
                        ) : (
                          <>
                            <p
                              className={`text-[15px] font-semibold text-[#3B2E26] ${
                                item.completed ? 'line-through text-[#A19184]' : ''
                              }`}
                            >
                              {item.title}
                            </p>
                            <div className="flex flex-wrap items-center gap-2 mt-1">
                              {item.notes && (
                                <span className="text-xs sm:text-sm text-[#7A6A5E]">
                                  {item.notes}
                                </span>
                              )}
                              {!item.completed && (
                                <button
                                  type="button"
                                  onClick={() => onToggleItemReminder(item.id)}
                                  title={`${t.scheduleView.alertBeforeLabel}: ${
                                    item.reminderMinutesBefore ?? defaultAlertMinutes
                                  } ${t.scheduleView.alertMinUnit}`}
                                  className={`inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                                    (item.reminderEnabled ?? item.priority === 'utama') && alertsEnabled
                                      ? 'bg-[#FCE7B8]/70 text-[#6B4A14] border-[#E8C77B]'
                                      : 'bg-[#F6EFE5] text-[#8C7B6E] border-[#E8DAC8]'
                                  }`}
                                >
                                  {(item.reminderEnabled ?? item.priority === 'utama') && alertsEnabled ? (
                                    <Bell className="w-3 h-3 text-[#C87A19]" />
                                  ) : (
                                    <BellOff className="w-3 h-3 text-[#9C8B7E]" />
                                  )}
                                  <span className="font-mono tabular-nums">
                                    {(item.reminderEnabled ?? item.priority === 'utama') && alertsEnabled
                                      ? `${item.reminderMinutesBefore ?? defaultAlertMinutes} ${t.scheduleView.alertMinUnit}`
                                      : t.scheduleView.alertOffShort}
                                  </span>
                                </button>
                              )}
                            </div>
                          </>
                        )}
                      </td>

                      <td className="py-3.5 px-3 text-sm whitespace-nowrap">
                        {isEditing ? (
                          <select
                            value={editPriority}
                            onChange={(e) => setEditPriority(e.target.value as PriorityLevel)}
                            className="px-2 py-1 text-xs bg-white border border-[#DFCBB5] rounded-lg"
                          >
                            <option value="utama">{t.priority.utama}</option>
                            <option value="biasa">{t.priority.biasa}</option>
                          </select>
                        ) : (
                          <span
                            className={
                              item.priority === 'utama'
                                ? 'font-bold text-[#D96B43]'
                                : 'text-[#7A6A5E]'
                            }
                          >
                            {t.priority[item.priority]}
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-3 text-sm text-[#5A4B40] whitespace-nowrap">
                        {isEditing ? (
                          <select
                            value={editEnergy}
                            onChange={(e) => setEditEnergy(e.target.value as EnergyLevel)}
                            className="px-2 py-1 text-xs bg-white border border-[#DFCBB5] rounded-lg"
                          >
                            <option value="tinggi">{t.energy.tinggi}</option>
                            <option value="sederhana">{t.energy.sederhana}</option>
                            <option value="rendah">{t.energy.rendah}</option>
                          </select>
                        ) : (
                          t.energy[item.energyRequired]
                        )}
                      </td>

                      <td className="py-3.5 ps-3 pe-6 text-end whitespace-nowrap">
                        {isEditing ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={saveInlineEdit}
                              title={t.dynamic.save}
                              className="p-1.5 text-white bg-[#6FA69A] hover:bg-[#5B9185] rounded-lg cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              title={t.dynamic.cancel}
                              className="p-1.5 text-[#6B5A4E] bg-[#F3E9DB] hover:bg-[#E7DAC7] rounded-lg cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => startInlineEdit(item)}
                              aria-label={t.dynamic.edit}
                              title={t.dynamic.edit}
                              className="text-[#8C7B6E] hover:text-[#3B2E26] p-1 cursor-pointer"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteSchedule(item.id)}
                              aria-label={item.title}
                              className="text-[#CEBEB0] hover:text-[#C45342] p-1 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
