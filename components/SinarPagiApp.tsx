'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BellOff,
  BellRing,
  CalendarClock,
  Check,
  Cloud,
  Crown,
  Globe,
  HeartHandshake,
  Home,
  Layers,
  Loader2,
  Menu,
  Monitor,
  Moon,
  Navigation,
  Pencil,
  Plus,
  RefreshCw,
  Shirt,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  arrayUnion,
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  DEMO_SAMPLE_STATE,
  INITIAL_APP_STATE,
  INITIAL_FAMILY_HOME_HUB,
  normalizeCustomPlanPrices,
  SUBSCRIPTION_PLANS,
} from '@/lib/defaults';
import {
  clearCachedCalendarToken,
  db,
  formatFirebaseAuthError,
  getCachedCalendarToken,
  handleFirestoreError,
  initFirebaseAuth,
  OperationType,
  signInWithGoogleCalendar,
  signOutGoogle,
} from '@/lib/firebase';
import { safeFetchJson } from '@/lib/safeFetch';
import {
  getLanguageMeta,
  GLOBAL_LANGUAGES,
  interpolate,
  isValidAppLanguage,
  TRANSLATIONS,
} from '@/lib/i18n';
import { I18nProvider } from '@/lib/i18nContext';
import {
  alignScheduleByEnergyLocal,
  alignScheduleWithDeparture,
  autoRebalanceSchedule,
  compactScheduleAfterRemoval,
} from '@/lib/scheduleEngine';
import { computePeakWindowFromSleep } from '@/lib/energyEngine';
import { formatShortDDMM, getLocalDateKey, isValidDateKey } from '@/lib/dateUtils';
import {
  downloadDailySummaryPdf,
  downloadDailySummaryText,
  type DailySummaryExportPayload,
} from '@/lib/summaryExport';
import { expandRecurrenceDates, type RoutinePreset } from '@/lib/routineTemplates';
import type {
  AppLanguage,
  AudioBriefingState,
  CalendarEventItem,
  CustomPlanPrices,
  DailyMetricRecord,
  DepartureConfig,
  DynamicScheduleUpdate,
  EnergyLevel,
  EnergyProfile,
  FamilyHomeHubState,
  FamilyTask,
  HygieneItem,
  IngredientPhotoAnalysis,
  LiveTrafficResult,
  MorningAppState,
  NavSection,
  NearbyEatery,
  PlanTier,
  PriorityLevel,
  ResearchRecord,
  ScheduleItem,
  ThemeMode,
  WeatherData,
} from '@/lib/types';
import dynamic from 'next/dynamic';
import GoogleAdBanner from './GoogleAdBanner';
import MorningOverview from './MorningOverview';
import { OfflineIndicator, PWAInstallButton } from './PWAInstallButton';
import type { OnboardingPayload } from './OnboardingWizard';
import QuickAddDrawer from './QuickAddDrawer';
import SectionErrorBoundary from './SectionErrorBoundary';

function TabLoadingFallback() {
  return (
    <div className="rounded-3xl border border-[#EFE3D1] dark:border-[#3A3027] bg-[#FFF9F1] dark:bg-[#231C16] p-8 flex items-center justify-center gap-3 text-sm font-medium text-[#6B5A4E] dark:text-[#B8A89A] min-h-[260px]">
      <Loader2 className="w-5 h-5 animate-spin text-[#EE855E]" />
      <span>Memuatkan paparan...</span>
    </div>
  );
}

const ScheduleEnergyView = dynamic(() => import('./ScheduleEnergyView'), {
  loading: () => <TabLoadingFallback />,
  ssr: false,
});
const PrepAdvisorView = dynamic(() => import('./PrepAdvisorView'), {
  loading: () => <TabLoadingFallback />,
  ssr: false,
});
const HygieneFamilyView = dynamic(() => import('./HygieneFamilyView'), {
  loading: () => <TabLoadingFallback />,
  ssr: false,
});
const WorkflowBlueprintView = dynamic(() => import('./WorkflowBlueprintView'), {
  loading: () => <TabLoadingFallback />,
  ssr: false,
});
const DeepResearchView = dynamic(() => import('./DeepResearchView'), {
  loading: () => <TabLoadingFallback />,
  ssr: false,
});
const SubscriptionSetupView = dynamic(() => import('./SubscriptionSetupView'), {
  loading: () => <TabLoadingFallback />,
  ssr: false,
});
const OnboardingWizard = dynamic(() => import('./OnboardingWizard'), {
  ssr: false,
});
const EnergyProfileSettingsModal = dynamic(
  () => import('./EnergyProfileSettingsModal'),
  { ssr: false }
);

const NEARBY_SHOP_STYLE = 'Makan di Kedai Terdekat';
const STORAGE_KEY = 'sinarpagi_state_v4';
const LEGACY_ORIGINS = new Set(['', 'putrajaya', 'kuala lumpur', 'lokasi gps anda', 'lokasi gps']);

interface NavMeta {
  id: NavSection;
  label: string;
  shortLabel: string;
  breadcrumb: string;
  icon: React.ComponentType<{ className?: string }>;
  iconColor: string;
  group: 'primary' | 'secondary' | 'hidden';
}

const NAV_ITEMS: NavMeta[] = [
  { id: 'ringkasan', label: 'Utama', shortLabel: 'Utama', breadcrumb: 'Paparan Pagi', icon: Home, iconColor: 'text-[#5C8F83]', group: 'primary' },
  { id: 'jadual', label: 'Jadual & Kalendar', shortLabel: 'Jadual', breadcrumb: 'Jadual, Tenaga & Google Calendar', icon: CalendarClock, iconColor: 'text-[#EE855E]', group: 'primary' },
  { id: 'persediaan', label: 'Trafik & Persediaan', shortLabel: 'Trafik', breadcrumb: 'Trafik Live AI, Pakaian & Sarapan', icon: Shirt, iconColor: 'text-[#D69B3A]', group: 'primary' },
  { id: 'rutin_keluarga', label: 'Diri & Keluarga', shortLabel: 'Diri', breadcrumb: 'Penjagaan Diri & Segerak Keluarga', icon: HeartHandshake, iconColor: 'text-[#6A8FA9]', group: 'primary' },
  { id: 'penyelidikan', label: 'Tanya AI', shortLabel: 'Tanya AI', breadcrumb: 'Tanya & Penyelidikan Mendalam AI', icon: Sparkles, iconColor: 'text-[#EE855E]', group: 'secondary' },
  { id: 'pelan_tetapan', label: 'Pelan & Tetapan', shortLabel: 'Tetapan', breadcrumb: 'Pelan Langganan, Profil & Awan', icon: Crown, iconColor: 'text-[#C87628]', group: 'secondary' },
  { id: 'rangka_kerja', label: 'Pelan Kerja', shortLabel: 'Modul', breadcrumb: 'Carta Kerja 10 Modul', icon: Layers, iconColor: 'text-[#6B8E67]', group: 'hidden' },
];

function subtractMinutes(hhmm: string, mins: number): string {
  const [h, m] = hhmm.split(':').map(Number);
  const total = (((h || 0) * 60 + (m || 0) - mins) % 1440 + 1440) % 1440;
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

function parseHHMMToMinutes(hhmm: string): number | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec((hhmm || '').trim());
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (h < 0 || h > 23 || m < 0 || m > 59) return null;
  return h * 60 + m;
}

function playGentleAlertChime(): void {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const nowSec = ctx.currentTime;
    const notes = [587.33, 880]; // D5 -> A5 gentle chime
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, nowSec + idx * 0.16);
      gain.gain.setValueAtTime(0.001, nowSec + idx * 0.16);
      gain.gain.exponentialRampToValueAtTime(0.11, nowSec + idx * 0.16 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, nowSec + idx * 0.16 + 0.32);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(nowSec + idx * 0.16);
      osc.stop(nowSec + idx * 0.16 + 0.34);
    });
    setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 900);
  } catch {
    // Ignore Web Audio autoplay restrictions silently
  }
}

function getTodayDateKey(): string {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kuala_Lumpur' });
}

function calcDistanceMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

/**
 * Recursively removes `undefined` object properties so Firestore writes
 * never fail with "Unsupported field value: undefined".
 */
function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const cleaned: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        cleaned[k] = stripUndefined(v);
      }
    }
    return cleaned as T;
  }
  return value;
}

/**
 * Migrates the legacy conflicting default family tasks (Ayah 06:45–07:10 vs Aiman 07:00–07:20
 * and Hana 07:25–07:50 vs Ayah 07:35–08:15) to the clean non-overlapping schedule.
 */
function migrateLegacyFamilyConflicts(tasks: FamilyTask[]): FamilyTask[] {
  const ayahBath = tasks.find(
    (t) => t.id === 'fam-1' && t.time === '06:45' && t.endTime === '07:10'
  );
  const aimanBath = tasks.find(
    (t) => t.id === 'fam-2' && t.time === '07:00' && t.endTime === '07:20'
  );
  const hanaCar = tasks.find(
    (t) => t.id === 'fam-4' && t.time === '07:25' && t.endTime === '07:50'
  );
  if (!ayahBath && !aimanBath && !hanaCar) return tasks;

  return tasks.map((t) => {
    if (t.id === 'fam-1' && t.time === '06:45' && t.endTime === '07:10') {
      return { ...t, time: '06:30', endTime: '06:55' };
    }
    if (t.id === 'fam-2' && t.time === '07:00' && t.endTime === '07:20') {
      return { ...t, time: '06:55', endTime: '07:15' };
    }
    if (t.id === 'fam-4' && t.time === '07:25' && t.endTime === '07:50') {
      return { ...t, time: '07:15', endTime: '07:35' };
    }
    return t;
  });
}

function isLegacyDefaultOrigin(origin: string | undefined): boolean {
  return LEGACY_ORIGINS.has((origin || '').trim().toLowerCase());
}

function upsertTodayWeeklyMetric(
  prevMetrics: DailyMetricRecord[] | undefined,
  dateKey: string,
  schedule: ScheduleItem[],
  hygieneItems: HygieneItem[]
): DailyMetricRecord[] {
  const todaySched = schedule.filter((s) => (s.date || dateKey) === dateKey);
  const record: DailyMetricRecord = {
    date: dateKey,
    completedTasks: todaySched.filter((s) => s.completed).length,
    totalTasks: todaySched.length,
    hygieneCompleted: hygieneItems.filter((h) => h.completedToday).length,
    hygieneTotal: hygieneItems.length,
  };
  const filtered = (prevMetrics || []).filter((m) => m.date !== dateKey);
  return [...filtered, record]
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-7);
}

function sanitizeWorkspacePayload(state: MorningAppState) {
  const hub = state.familyHomeHub ?? INITIAL_FAMILY_HOME_HUB;
  const compactHub: FamilyHomeHubState = {
    chores: hub.chores.slice(0, 40),
    shopping: hub.shopping.slice(0, 50),
    cleaning: hub.cleaning.slice(0, 30),
    events: hub.events.slice(0, 15),
    screenRules: hub.screenRules.slice(0, 12),
    memories: hub.memories.slice(0, 25).map((m) => ({
      id: m.id,
      title: m.title,
      date: m.date,
      story: m.story,
      tags: m.tags,
    })),
    lastLearningPlan: hub.lastLearningPlan,
    lastParentingIdeas: hub.lastParentingIdeas.slice(0, 4),
    lastRepairDiagnosis: hub.lastRepairDiagnosis,
    monthlyHouseholdBudgetRM: hub.monthlyHouseholdBudgetRM,
    starGoalTarget: hub.starGoalTarget,
    starRewardLabel: hub.starRewardLabel,
    redeemedStars: hub.redeemedStars,
  };
  const rawPayload = stripUndefined({
    language: state.language,
    autoDynamicSchedule: state.autoDynamicSchedule,
    alertsEnabled: state.alertsEnabled,
    defaultAlertMinutes: state.defaultAlertMinutes,
    customPlanPrices: state.customPlanPrices,
    uiPreferences: state.uiPreferences,
    weeklyMetrics: (state.weeklyMetrics || []).slice(-7),
    familyHomeHub: compactHub,
    schedule: state.schedule.slice(0, 60),
    carryItems: state.carryItems.slice(0, 25),
    hygieneItems: state.hygieneItems.slice(0, 20),
    familyTasks: state.familyTasks.slice(0, 30),
    energy: state.energy,
    departure: {
      origin: String(state.departure?.origin || '').slice(0, 140),
      destination: String(state.departure?.destination || '').slice(0, 140),
      arrivalTime: String(state.departure?.arrivalTime || '09:00'),
      travelMinutes: Number.isFinite(state.departure?.travelMinutes)
        ? state.departure.travelMinutes
        : 30,
      traffic: state.departure?.traffic || 'sederhana',
      prepBufferMinutes: Number.isFinite(state.departure?.prepBufferMinutes)
        ? state.departure.prepBufferMinutes
        : 15,
    },
    motivation: state.motivation,
    outfitActivity: String(state.outfitActivity || '').slice(0, 80),
    breakfastBudgetRM: Number.isFinite(state.breakfastBudgetRM) ? state.breakfastBudgetRM : 10,
    breakfastIngredients: String(state.breakfastIngredients || '').slice(0, 200),
    breakfastStyle: String(state.breakfastStyle || '').slice(0, 80),
    familyRoomName: String(state.familyRoomName || '').slice(0, 80),
  });

  // Defensive guard: ensure serialized payload stays well below Firestore's 1 MiB doc cap
  try {
    if (JSON.stringify(rawPayload).length > 700_000) {
      return {
        ...rawPayload,
        familyHomeHub: {
          ...compactHub,
          memories: compactHub.memories.slice(0, 10),
          lastLearningPlan: null,
          lastParentingIdeas: [],
        },
        schedule: rawPayload.schedule.slice(0, 35),
      };
    }
  } catch {
    // Keep compact payload
  }

  return rawPayload;
}

export default function SinarPagiApp() {
  const [activeNav, setActiveNav] = useState<NavSection>('ringkasan');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [state, setState] = useState<MorningAppState>(INITIAL_APP_STATE);
  const [hydrated, setHydrated] = useState(false);
  const [selectedDate, setSelectedDate] = useState<string>(() => getLocalDateKey());
  const hasSyncedInitialDateRef = useRef(false);

  // Pastikan tarikh lalai sentiasa selari dengan tarikh tempatan Malaysia (elak tarikh semalam akibat SSR UTC / lewat tengah malam)
  useEffect(() => {
    const localToday = getLocalDateKey(new Date());
    if (!hasSyncedInitialDateRef.current) {
      hasSyncedInitialDateRef.current = true;
      setSelectedDate((prev) => (prev < localToday ? localToday : prev));
    }
  }, []);
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(INITIAL_APP_STATE.userName);

  // Auth & Cloud Sync state
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [calendarToken, setCalendarToken] = useState<string | null>(null);
  const [cloudSyncStatus, setCloudSyncStatus] = useState<
    'tempatan' | 'menyegerak' | 'disimpan' | 'ralat'
  >('tempatan');
  const [cloudSyncMessage, setCloudSyncMessage] = useState<string | null>(null);
  const [paymentBanner, setPaymentBanner] = useState<{
    type: 'success' | 'pending' | 'error';
    message: string;
  } | null>(null);
  const cloudDocExistsRef = useRef(false);
  const cloudLoadedUidRef = useRef<string | null>(null);
  const skipNextFamilyWriteRef = useRef(false);

  // Family Room real-time state
  const [familyMemberCount, setFamilyMemberCount] = useState(1);
  const [familySyncLoading, setFamilySyncLoading] = useState(false);
  const [familySyncMessage, setFamilySyncMessage] = useState<string | null>(null);

  // Google Calendar state
  const [calendarLoading, setCalendarLoading] = useState(false);
  const [calendarEvents, setCalendarEvents] = useState<CalendarEventItem[]>([]);
  const [calendarNotice, setCalendarNotice] = useState<string | null>(null);

  // Audio Briefing (TTS) state
  const [audioBriefing, setAudioBriefing] = useState<AudioBriefingState | null>(null);
  const [audioLoading, setAudioLoading] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);

  // Live Traffic & Interactive Map Pin state
  const [trafficLoading, setTrafficLoading] = useState(false);
  const [pinnedDestCoords, setPinnedDestCoords] = useState<{ lat: number; lng: number } | null>(
    null
  );
  const [pinningDestination, setPinningDestination] = useState(false);

  // Live clock
  const [now, setNow] = useState<Date | null>(null);

  // Real-time continuous GPS location & weather state
  const [selectedCity, setSelectedCity] = useState<string>('');
  const [locationDetecting, setLocationDetecting] = useState(true);
  const [liveLocationActive, setLiveLocationActive] = useState(false);
  const [liveLocationUpdatedAt, setLiveLocationUpdatedAt] = useState<string | null>(null);
  const [liveLocationError, setLiveLocationError] = useState<string | null>(null);
  const [detectedOriginCoords, setDetectedOriginCoords] = useState<{
    lat: number;
    lon: number;
    label: string;
  } | null>(null);
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(true);
  const [weatherError, setWeatherError] = useState<string | null>(null);
  const autoLocationRanRef = useRef(false);
  const geoWatchIdRef = useRef<number | null>(null);
  const liveLocationActiveRef = useRef(false);
  const lastGeocodedRef = useRef<{ lat: number; lon: number; time: number } | null>(null);

  // Nearby breakfast eateries (Google Maps Places API New)
  const [nearbyEateries, setNearbyEateries] = useState<NearbyEatery[]>([]);
  const [nearbyEateriesLoading, setNearbyEateriesLoading] = useState(false);
  const [nearbyEateriesError, setNearbyEateriesError] = useState<string | null>(null);
  const [nearbyRadiusMeters, setNearbyRadiusMeters] = useState(3000);

  // Kitchen ingredients photo AI analysis
  const [ingredientPhotoAnalysis, setIngredientPhotoAnalysis] =
    useState<IngredientPhotoAnalysis | null>(null);
  const [ingredientPhotoLoading, setIngredientPhotoLoading] = useState(false);
  const [ingredientPhotoError, setIngredientPhotoError] = useState<string | null>(null);

  // AI loading & feedback states
  const [replanning, setReplanning] = useState(false);
  const [replanSummary, setReplanSummary] = useState<string | null>(null);
  const [replanError, setReplanError] = useState<string | null>(null);
  const [voiceAdding, setVoiceAdding] = useState(false);
  const [motivationLoading, setMotivationLoading] = useState(false);
  const [wakeLoading, setWakeLoading] = useState(false);
  const [outfitLoading, setOutfitLoading] = useState(false);
  const [breakfastLoading, setBreakfastLoading] = useState(false);
  const [resolvingFamily, setResolvingFamily] = useState(false);
  const [familySummary, setFamilySummary] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  // Dynamic Schedule Auto-Update & Undo state
  const [lastDynamicUpdate, setLastDynamicUpdate] = useState<DynamicScheduleUpdate | null>(null);
  const [previousScheduleSnapshot, setPreviousScheduleSnapshot] = useState<ScheduleItem[] | null>(
    null
  );
  const [highlightedScheduleIds, setHighlightedScheduleIds] = useState<string[]>([]);
  const highlightTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Important-Activity Alert Banner & Official Browser Notifications state
  const [dismissedAlertKeys, setDismissedAlertKeys] = useState<Record<string, boolean>>({});
  const chimedAlertKeysRef = useRef<Set<string>>(new Set());
  const browserNotifiedKeysRef = useRef<Set<string>>(new Set());
  const [browserNotifPermission, setBrowserNotifPermission] = useState<
    NotificationPermission | 'unsupported'
  >('default');

  // 3-Step Empty Onboarding & Quick Tanya AI handoff state
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [energyModalOpen, setEnergyModalOpen] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [pendingResearchPrompt, setPendingResearchPrompt] = useState<string | null>(null);

  const langMeta = useMemo(() => getLanguageMeta(state.language), [state.language]);
  const t = useMemo(() => TRANSLATIONS[state.language] ?? TRANSLATIONS.ms, [state.language]);

  const themeMode: ThemeMode = state.uiPreferences?.themeMode ?? 'auto';
  const browserNotifEnabled = Boolean(state.uiPreferences?.browserNotificationsEnabled);

  // Sync HTML lang and dir (RTL for Arabic, LTR for others)
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = langMeta.code;
      document.documentElement.dir = langMeta.dir;
    }
  }, [langMeta.code, langMeta.dir]);

  // Automatic Day/Night (06:00-18:59 light, 19:00-05:59 dark) + manual Light/Dark theme controller
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const applyTheme = () => {
      const hour = new Date().getHours();
      const shouldDark =
        themeMode === 'dark' || (themeMode === 'auto' && (hour >= 19 || hour < 6));
      document.documentElement.classList.toggle('dark', shouldDark);
    };
    applyTheme();
    if (themeMode !== 'auto') return;
    const interval = setInterval(applyTheme, 60_000);
    return () => clearInterval(interval);
  }, [themeMode]);

  // Detect browser Notification API support once on mount
  useEffect(() => {
    const timer = setTimeout(() => {
      if (typeof window === 'undefined' || !('Notification' in window)) {
        setBrowserNotifPermission('unsupported');
      } else {
        setBrowserNotifPermission(window.Notification.permission);
      }
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    return () => {
      if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
    };
  }, []);

  const flashHighlightedIds = useCallback((ids: string[]) => {
    if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
    setHighlightedScheduleIds(ids);
    if (ids.length > 0) {
      highlightTimerRef.current = setTimeout(() => {
        setHighlightedScheduleIds([]);
      }, 3200);
    }
  }, []);

  const recordDynamicUpdate = useCallback(
    (
      trigger: DynamicScheduleUpdate['trigger'],
      summary: string,
      changedIds: string[],
      shiftedCount: number,
      prevSnapshot?: ScheduleItem[]
    ) => {
      if (prevSnapshot) {
        setPreviousScheduleSnapshot(prevSnapshot);
      }
      setLastDynamicUpdate({
        id: `dyn-${Date.now()}`,
        timestamp: new Date().toLocaleTimeString(langMeta.bcp47, {
          hour: '2-digit',
          minute: '2-digit',
        }),
        trigger,
        summary,
        changedIds,
        shiftedCount,
      });
      flashHighlightedIds(changedIds);
    },
    [langMeta.bcp47, flashHighlightedIds]
  );

  // Hydrate from v4 localStorage only so new customers always start with a clean empty workspace
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const savedV4 = window.localStorage.getItem(STORAGE_KEY);
        if (savedV4) {
          const parsedRaw = JSON.parse(savedV4) as unknown;
          const parsed =
            parsedRaw && typeof parsedRaw === 'object' && !Array.isArray(parsedRaw)
              ? (parsedRaw as Partial<MorningAppState>)
              : {};
          const todayKey = getTodayDateKey();
          setState((prev) => ({
            ...prev,
            ...parsed,
            userName: typeof parsed.userName === 'string' ? parsed.userName : prev.userName,
            planTier:
              parsed.planTier === 'percuma' ||
              parsed.planTier === 'peribadi' ||
              parsed.planTier === 'keluarga'
                ? parsed.planTier
                : prev.planTier,
            schedule: Array.isArray(parsed.schedule) ? parsed.schedule : prev.schedule,
            carryItems: Array.isArray(parsed.carryItems) ? parsed.carryItems : prev.carryItems,
            hygieneItems: Array.isArray(parsed.hygieneItems)
              ? parsed.hygieneItems
              : prev.hygieneItems,
            breakfastOptions: Array.isArray(parsed.breakfastOptions)
              ? parsed.breakfastOptions
              : prev.breakfastOptions,
            researchHistory: Array.isArray(parsed.researchHistory)
              ? parsed.researchHistory
              : prev.researchHistory,
            language: isValidAppLanguage(parsed.language) ? parsed.language : prev.language,
            autoDynamicSchedule:
              typeof parsed.autoDynamicSchedule === 'boolean'
                ? parsed.autoDynamicSchedule
                : prev.autoDynamicSchedule,
            alertsEnabled:
              typeof parsed.alertsEnabled === 'boolean'
                ? parsed.alertsEnabled
                : prev.alertsEnabled,
            defaultAlertMinutes:
              typeof parsed.defaultAlertMinutes === 'number' &&
              Number.isFinite(parsed.defaultAlertMinutes)
                ? Math.max(1, Math.min(180, Math.round(parsed.defaultAlertMinutes)))
                : prev.defaultAlertMinutes,
            familyTasks: Array.isArray(parsed.familyTasks)
              ? migrateLegacyFamilyConflicts(parsed.familyTasks)
              : prev.familyTasks,
            departure: {
              ...prev.departure,
              ...(parsed.departure && typeof parsed.departure === 'object' ? parsed.departure : {}),
            },
            energy: {
              ...prev.energy,
              ...(parsed.energy && typeof parsed.energy === 'object' ? parsed.energy : {}),
            },
            motivation: {
              ...prev.motivation,
              ...(parsed.motivation && typeof parsed.motivation === 'object'
                ? parsed.motivation
                : {}),
            },
            customPlanPrices: normalizeCustomPlanPrices(parsed.customPlanPrices),
            uiPreferences: {
              ...INITIAL_APP_STATE.uiPreferences!,
              ...(parsed.uiPreferences && typeof parsed.uiPreferences === 'object'
                ? parsed.uiPreferences
                : {}),
              adImpressionsDate: todayKey,
              adImpressionsCount:
                parsed.uiPreferences?.adImpressionsDate === todayKey
                  ? Math.max(1, parsed.uiPreferences?.adImpressionsCount || 1)
                  : 1,
            },
            weeklyMetrics: Array.isArray(parsed.weeklyMetrics) ? parsed.weeklyMetrics.slice(-7) : [],
            aiUsageDate: todayKey,
            aiUsageCount: parsed.aiUsageDate === todayKey ? parsed.aiUsageCount || 0 : 0,
          }));
          if (typeof parsed.userName === 'string') setNameDraft(parsed.userName);
          const alreadyCompleted = Boolean(parsed.uiPreferences?.onboardingCompleted);
          const hasAnyData =
            (Array.isArray(parsed.schedule) && parsed.schedule.length > 0) ||
            Boolean(typeof parsed.userName === 'string' && parsed.userName.trim());
          if (!alreadyCompleted && !hasAnyData) {
            setOnboardingOpen(true);
          }
        } else {
          setOnboardingOpen(true);
        }
      } catch {
        // Recover cleanly from corrupted localStorage without crashing
        try {
          window.localStorage.removeItem(STORAGE_KEY);
        } catch {
          // ignore
        }
      }
      setHydrated(true);
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  // Clean up deprecated local cache, honor PWA shortcut ?tab=, & verify ToyyibPay return
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        window.localStorage.removeItem('morningglow_chatterbots_v1');
        const params = new URLSearchParams(window.location.search);
        const tabParam = params.get('tab');
        if (
          tabParam === 'ringkasan' ||
          tabParam === 'jadual' ||
          tabParam === 'persediaan' ||
          tabParam === 'rutin_keluarga' ||
          tabParam === 'penyelidikan' ||
          tabParam === 'pelan_tetapan' ||
          tabParam === 'rangka_kerja'
        ) {
          setActiveNav(tabParam);
        }

        const paymentParam = params.get('payment');
        const billCode = (params.get('billcode') || params.get('billCode') || '').trim();
        if (paymentParam === 'toyyibpay' && billCode) {
          setActiveNav('pelan_tetapan');
          setPaymentBanner({
            type: 'pending',
            message: 'Menyemak status pembayaran ToyyibPay anda dengan pelayan...',
          });
          void safeFetchJson<{
            paid?: boolean;
            status?: string;
            planTier?: PlanTier | null;
            billingCycle?: 'bulanan' | 'tahunan' | null;
            amountRM?: number | null;
            error?: string;
          }>(
            `/api/payments/toyyibpay/verify?billCode=${encodeURIComponent(billCode)}`,
            { cache: 'no-store' },
            15000
          )
            .then(({ ok, data, error }) => {
              if (ok && data?.paid && (data.planTier === 'peribadi' || data.planTier === 'keluarga')) {
                setState((prev) => ({
                  ...prev,
                  planTier: data.planTier!,
                  customPlanPrices: {
                    ...prev.customPlanPrices!,
                    billingCycle: data.billingCycle || prev.customPlanPrices?.billingCycle || 'tahunan',
                  },
                }));
                setPaymentBanner({
                  type: 'success',
                  message: `Pembayaran ToyyibPay disahkan (RM ${(data.amountRM ?? 0).toFixed(2)}). Pelan ${
                    data.planTier === 'keluarga' ? 'Keluarga' : 'Pro'
                  } kini aktif!`,
                });
              } else if (data?.status === 'pending') {
                setPaymentBanner({
                  type: 'pending',
                  message: 'Bayaran anda masih diproses oleh bank/FPX. Sila semak semula sebentar lagi.',
                });
              } else {
                setPaymentBanner({
                  type: 'error',
                  message: error || data?.error || 'Pembayaran belum disahkan atau telah dibatalkan.',
                });
              }
            })
            .finally(() => {
              try {
                const cleanUrl = new URL(window.location.href);
                cleanUrl.searchParams.delete('payment');
                cleanUrl.searchParams.delete('billcode');
                cleanUrl.searchParams.delete('billCode');
                cleanUrl.searchParams.delete('status_id');
                cleanUrl.searchParams.delete('order_id');
                cleanUrl.searchParams.delete('transaction_id');
                window.history.replaceState({}, '', cleanUrl.toString());
              } catch {
                // Ignore history API issues
              }
            });
        }
      } catch {
        // Ignore storage or URL parse issues
      }
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  // Save locally whenever state updates
  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state, hydrated]);

  // Live clock
  useEffect(() => {
    const immediate = setTimeout(() => setNow(new Date()), 0);
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => {
      clearTimeout(immediate);
      clearInterval(timer);
    };
  }, []);

  // Auth listener
  useEffect(() => {
    const unsub = initFirebaseAuth((firebaseUser, token) => {
      setUser(firebaseUser);
      setCalendarToken(token);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // One-time cloud workspace load when user signs in
  const uid = user?.uid ?? null;
  useEffect(() => {
    if (!authReady || !uid || !user?.emailVerified) return;
    if (cloudLoadedUidRef.current === uid) return;

    const loadCloudWorkspace = async () => {
      const path = `users/${uid}`;
      setCloudSyncStatus('menyegerak');
      try {
        const snap = await getDoc(doc(db, 'users', uid));
        cloudLoadedUidRef.current = uid;
        if (snap.exists()) {
          cloudDocExistsRef.current = true;
          const data = snap.data();
          const payload = (data.statePayload || {}) as Partial<MorningAppState>;
          setState((prev) => {
            const loadedOrigin = payload.departure?.origin;
            const resolvedOrigin =
              loadedOrigin && !isLegacyDefaultOrigin(loadedOrigin)
                ? loadedOrigin
                : prev.departure.origin;
            return {
              ...prev,
              userName: typeof data.userName === 'string' ? data.userName : prev.userName,
              language: isValidAppLanguage(payload.language) ? payload.language : prev.language,
              autoDynamicSchedule:
                typeof payload.autoDynamicSchedule === 'boolean'
                  ? payload.autoDynamicSchedule
                  : prev.autoDynamicSchedule,
              alertsEnabled:
                typeof payload.alertsEnabled === 'boolean'
                  ? payload.alertsEnabled
                  : prev.alertsEnabled,
              defaultAlertMinutes:
                typeof payload.defaultAlertMinutes === 'number' &&
                Number.isFinite(payload.defaultAlertMinutes)
                  ? Math.max(1, Math.min(180, Math.round(payload.defaultAlertMinutes)))
                  : prev.defaultAlertMinutes,
              customPlanPrices: payload.customPlanPrices
                ? normalizeCustomPlanPrices({ ...prev.customPlanPrices, ...payload.customPlanPrices })
                : normalizeCustomPlanPrices(prev.customPlanPrices),
              uiPreferences: payload.uiPreferences
                ? { ...INITIAL_APP_STATE.uiPreferences!, ...prev.uiPreferences, ...payload.uiPreferences }
                : prev.uiPreferences,
              weeklyMetrics: Array.isArray(payload.weeklyMetrics)
                ? payload.weeklyMetrics.slice(-7)
                : prev.weeklyMetrics,
              familyHomeHub: payload.familyHomeHub
                ? {
                    ...INITIAL_FAMILY_HOME_HUB,
                    ...(prev.familyHomeHub || {}),
                    ...payload.familyHomeHub,
                    memories: Array.isArray(payload.familyHomeHub.memories)
                      ? payload.familyHomeHub.memories.map((m) => {
                          const existingPhoto = (prev.familyHomeHub?.memories || []).find(
                            (pm) => pm.id === m.id
                          )?.photoDataUrl;
                          return existingPhoto ? { ...m, photoDataUrl: existingPhoto } : m;
                        })
                      : prev.familyHomeHub?.memories || [],
                  }
                : prev.familyHomeHub,
              planTier:
                data.planTier === 'percuma' ||
                data.planTier === 'peribadi' ||
                data.planTier === 'keluarga'
                  ? data.planTier
                  : prev.planTier,
              preferredModel:
                data.preferredModel === 'gemini-3.5-flash-lite' ||
                data.preferredModel === 'gemini-4-hydrogen'
                  ? data.preferredModel
                  : prev.preferredModel,
              aiUsageDate:
                typeof data.aiUsageDate === 'string' ? data.aiUsageDate : prev.aiUsageDate,
              aiUsageCount:
                typeof data.aiUsageCount === 'number' ? data.aiUsageCount : prev.aiUsageCount,
              familyRoomId:
                typeof data.familyRoomId === 'string' ? data.familyRoomId : prev.familyRoomId,
              schedule: Array.isArray(payload.schedule) ? payload.schedule : prev.schedule,
              carryItems: Array.isArray(payload.carryItems) ? payload.carryItems : prev.carryItems,
              hygieneItems: Array.isArray(payload.hygieneItems)
                ? payload.hygieneItems
                : prev.hygieneItems,
              familyTasks: Array.isArray(payload.familyTasks)
                ? migrateLegacyFamilyConflicts(payload.familyTasks)
                : prev.familyTasks,
              energy: payload.energy ? { ...prev.energy, ...payload.energy } : prev.energy,
              departure: payload.departure
                ? { ...prev.departure, ...payload.departure, origin: resolvedOrigin }
                : prev.departure,
              motivation: payload.motivation
                ? { ...prev.motivation, ...payload.motivation }
                : prev.motivation,
              outfitActivity:
                typeof payload.outfitActivity === 'string'
                  ? payload.outfitActivity
                  : prev.outfitActivity,
              breakfastBudgetRM:
                typeof payload.breakfastBudgetRM === 'number'
                  ? payload.breakfastBudgetRM
                  : prev.breakfastBudgetRM,
              breakfastIngredients:
                typeof payload.breakfastIngredients === 'string'
                  ? payload.breakfastIngredients
                  : prev.breakfastIngredients,
              breakfastStyle:
                typeof payload.breakfastStyle === 'string'
                  ? payload.breakfastStyle
                  : prev.breakfastStyle,
              familyRoomName:
                typeof payload.familyRoomName === 'string'
                  ? payload.familyRoomName
                  : prev.familyRoomName,
            };
          });
          setCloudSyncStatus('disimpan');
          setCloudSyncMessage('Data pagi anda telah dimuatkan daripada simpanan awan.');
        } else {
          cloudDocExistsRef.current = false;
          setCloudSyncStatus('disimpan');
        }
      } catch (err) {
        setCloudSyncStatus('ralat');
        setCloudSyncMessage('Gagal memuatkan data awan. Cuba klik Segerak Sekarang.');
        try {
          handleFirestoreError(err, OperationType.GET, path);
        } catch {
          // logged by handleFirestoreError
        }
      }
    };

    void loadCloudWorkspace();
  }, [authReady, uid, user?.emailVerified]);

  const saveWorkspaceToCloud = useCallback(
    async (targetState: MorningAppState, silent = true) => {
      if (!user || !user.emailVerified) return;
      const path = `users/${user.uid}`;
      if (!silent) setCloudSyncStatus('menyegerak');
      try {
        const ref = doc(db, 'users', user.uid);
        // Ensure we know whether the doc exists before deciding updateDoc vs setDoc
        // so we never violate the immutable createdAt rule on an existing workspace.
        if (cloudLoadedUidRef.current !== user.uid) {
          const checkSnap = await getDoc(ref);
          cloudLoadedUidRef.current = user.uid;
          cloudDocExistsRef.current = checkSnap.exists();
        }
        const safeName = (targetState.userName || 'Pengguna').trim().slice(0, 80) || 'Pengguna';
        const todayKey = targetState.aiUsageDate || getTodayDateKey();
        const safeCount = Math.max(0, Math.min(10000, Math.round(targetState.aiUsageCount || 0)));
        const safePayload = sanitizeWorkspacePayload(targetState);
        // Preserve valid preferredModel value silently to satisfy Firestore security rules
        const safeModel =
          targetState.preferredModel === 'gemini-4-hydrogen'
            ? 'gemini-4-hydrogen'
            : 'gemini-3.5-flash-lite';

        if (cloudDocExistsRef.current) {
          await updateDoc(ref, {
            userName: safeName,
            planTier: targetState.planTier,
            preferredModel: safeModel,
            aiUsageDate: todayKey,
            aiUsageCount: safeCount,
            familyRoomId: (targetState.familyRoomId || '').slice(0, 64),
            statePayload: safePayload,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(ref, {
            ownerId: user.uid,
            userName: safeName,
            planTier: targetState.planTier,
            preferredModel: safeModel,
            aiUsageDate: todayKey,
            aiUsageCount: safeCount,
            familyRoomId: (targetState.familyRoomId || '').slice(0, 64),
            statePayload: safePayload,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          cloudDocExistsRef.current = true;
        }
        setCloudSyncStatus('disimpan');
        if (!silent) {
          setCloudSyncMessage('Semua data pagi berjaya disegerakkan ke simpanan awan.');
        }
      } catch (err) {
        setCloudSyncStatus('ralat');
        if (!silent) {
          setCloudSyncMessage('Segerak awan gagal. Pastikan akaun Google anda telah disahkan.');
        }
        try {
          handleFirestoreError(err, OperationType.WRITE, path);
        } catch {
          // logged
        }
      }
    },
    [user]
  );

  // Debounced cloud sync (>= 2.2s) to protect write quota
  useEffect(() => {
    if (!hydrated || !authReady || !uid || cloudLoadedUidRef.current !== uid) return;
    const timer = setTimeout(() => {
      void saveWorkspaceToCloud(state, true);
    }, 2200);
    return () => clearTimeout(timer);
  }, [state, hydrated, authReady, uid, saveWorkspaceToCloud]);

  // Real-time Family Room subscription when user joined a familyRoomId
  const activeFamilyRoomId = state.familyRoomId;
  useEffect(() => {
    if (!authReady || !uid || !activeFamilyRoomId) return;
    const roomPath = `families/${activeFamilyRoomId}`;
    const unsubscribe = onSnapshot(
      doc(db, 'families', activeFamilyRoomId),
      (snap) => {
        if (!snap.exists()) return;
        const data = snap.data();
        const members = Array.isArray(data.memberUids) ? data.memberUids : [];
        setFamilyMemberCount(members.length || 1);
        if (Array.isArray(data.tasks)) {
          skipNextFamilyWriteRef.current = true;
          setState((prev) => ({
            ...prev,
            familyRoomName:
              typeof data.familyName === 'string' ? data.familyName : prev.familyRoomName,
            familyTasks: data.tasks as FamilyTask[],
          }));
        }
      },
      (err) => {
        setFamilySyncMessage('Bilik keluarga tidak dapat disegerakkan buat masa ini.');
        try {
          handleFirestoreError(err, OperationType.GET, roomPath);
        } catch {
          // logged
        }
      }
    );
    return unsubscribe;
  }, [authReady, uid, activeFamilyRoomId]);

  const syncFamilyTasksToRoom = useCallback(
    async (nextTasks: FamilyTask[]) => {
      if (!user || !user.emailVerified || !state.familyRoomId) return;
      if (skipNextFamilyWriteRef.current) {
        skipNextFamilyWriteRef.current = false;
        return;
      }
      const roomPath = `families/${state.familyRoomId}`;
      try {
        await updateDoc(doc(db, 'families', state.familyRoomId), {
          tasks: stripUndefined(nextTasks.slice(0, 30)),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        try {
          handleFirestoreError(err, OperationType.UPDATE, roomPath);
        } catch {
          // logged
        }
      }
    },
    [user, state.familyRoomId]
  );

  // Weather fetch
  const fetchWeather = useCallback(
    async (lat: number, lon: number, city: string, showLoading = true) => {
      if (showLoading) {
        setWeatherLoading(true);
        setWeatherError(null);
      }
      try {
        const result = await safeFetchJson<WeatherData>(
          `/api/weather?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}&city=${encodeURIComponent(city)}`,
          {},
          12000
        );
        if (!result.ok || !result.data) {
          throw new Error(result.error || 'Gagal memuat turun cuaca.');
        }
        const data = result.data;
        setWeather(data);

        if (typeof data.rainChance === 'number' && data.rainChance >= 50) {
          setState((prev) => {
            const hasUmbrella = prev.carryItems.some((c) =>
              c.label.toLowerCase().includes('payung')
            );
            if (hasUmbrella) return prev;
            return {
              ...prev,
              carryItems: [
                ...prev.carryItems,
                {
                  id: 'car-rain-auto',
                  label: 'Payung lipat',
                  checked: false,
                  weatherSuggested: true,
                },
              ],
            };
          });
        }
      } catch (err) {
        setWeatherError(err instanceof Error ? err.message : 'Cuaca tidak tersedia.');
      } finally {
        setWeatherLoading(false);
      }
    },
    []
  );

  // Continuous Live GPS Location Tracking (follows user while open & refreshes when returning from background)
  const applyResolvedLocation = useCallback(
    (lat: number, lon: number, label: string, forceOriginUpdate: boolean, showWeatherSpinner: boolean) => {
      setSelectedCity(label);
      setDetectedOriginCoords({ lat, lon, label });
      setLiveLocationUpdatedAt(
        new Date().toLocaleTimeString(langMeta.bcp47, {
          hour: '2-digit',
          minute: '2-digit',
        })
      );
      void fetchWeather(lat, lon, label, showWeatherSpinner);
      setState((prev) => {
        const shouldReplaceOrigin =
          forceOriginUpdate ||
          liveLocationActiveRef.current ||
          isLegacyDefaultOrigin(prev.departure.origin);
        if (!shouldReplaceOrigin) return prev;
        return {
          ...prev,
          departure: {
            ...prev.departure,
            origin: label,
          },
        };
      });
    },
    [fetchWeather, langMeta.bcp47]
  );

  const processLiveCoords = useCallback(
    async (latitude: number, longitude: number, forceUpdate: boolean) => {
      const nowMs = Date.now();
      const last = lastGeocodedRef.current;
      const movedMeters = last
        ? calcDistanceMeters(last.lat, last.lon, latitude, longitude)
        : Infinity;
      const elapsedMs = last ? nowMs - last.time : Infinity;

      // Update coordinates and timestamp immediately, only reverse-geocode when moved >= 120m or >= 5 min or forced
      if (!forceUpdate && movedMeters < 120 && elapsedMs < 300_000) {
        setDetectedOriginCoords((prev) =>
          prev ? { ...prev, lat: latitude, lon: longitude } : prev
        );
        setLiveLocationUpdatedAt(
          new Date().toLocaleTimeString(langMeta.bcp47, {
            hour: '2-digit',
            minute: '2-digit',
          })
        );
        return;
      }

      lastGeocodedRef.current = { lat: latitude, lon: longitude, time: nowMs };
      try {
        const geoRes = await fetch(
          `/api/location?lat=${encodeURIComponent(latitude)}&lon=${encodeURIComponent(longitude)}`,
          { cache: 'no-store' }
        );
        const geoData = (await geoRes.json()) as { label?: string };
        const resolvedLabel =
          geoRes.ok && geoData.label
            ? geoData.label
            : `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;
        applyResolvedLocation(latitude, longitude, resolvedLabel, forceUpdate, forceUpdate);
      } catch {
        applyResolvedLocation(
          latitude,
          longitude,
          `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`,
          forceUpdate,
          forceUpdate
        );
      }
    },
    [applyResolvedLocation, langMeta.bcp47]
  );

  const stopLiveGpsTracking = useCallback(() => {
    if (
      typeof navigator !== 'undefined' &&
      navigator.geolocation &&
      geoWatchIdRef.current !== null
    ) {
      navigator.geolocation.clearWatch(geoWatchIdRef.current);
      geoWatchIdRef.current = null;
    }
    liveLocationActiveRef.current = false;
    setLiveLocationActive(false);
  }, []);

  const startLiveGpsTracking = useCallback(
    async (forceOriginUpdate = true, allowIpFallback = false) => {
      setLocationDetecting(true);
      setLiveLocationError(null);
      setWeatherError(null);

      const resolveViaIp = async () => {
        try {
          const ipRes = await fetch('/api/location', { cache: 'no-store' });
          if (ipRes.ok) {
            const ipData = (await ipRes.json()) as {
              label?: string;
              lat?: number | null;
              lon?: number | null;
            };
            if (
              ipData.label &&
              typeof ipData.lat === 'number' &&
              typeof ipData.lon === 'number'
            ) {
              applyResolvedLocation(ipData.lat, ipData.lon, ipData.label, forceOriginUpdate, true);
              setLocationDetecting(false);
              return true;
            }
          }
        } catch {
          // ignore
        }
        setLocationDetecting(false);
        return false;
      };

      if (typeof navigator === 'undefined' || !navigator.geolocation) {
        if (allowIpFallback) {
          await resolveViaIp();
        } else {
          setLiveLocationError(t.prepView.liveLocError);
          setLocationDetecting(false);
        }
        return;
      }

      const gpsPos = await new Promise<GeolocationPosition | null>((resolve) => {
        navigator.geolocation.getCurrentPosition(
          (pos) => resolve(pos),
          () => resolve(null),
          {
            enableHighAccuracy: true,
            timeout: 10000,
            maximumAge: 15000,
          }
        );
      });

      if (!gpsPos) {
        if (allowIpFallback) {
          await resolveViaIp();
        } else {
          setLiveLocationError(t.prepView.liveLocError);
          setLocationDetecting(false);
        }
        return;
      }

      liveLocationActiveRef.current = true;
      setLiveLocationActive(true);
      await processLiveCoords(gpsPos.coords.latitude, gpsPos.coords.longitude, forceOriginUpdate);
      setLocationDetecting(false);

      // Keep continuous live GPS watch active while app stays open
      if (geoWatchIdRef.current !== null) {
        navigator.geolocation.clearWatch(geoWatchIdRef.current);
      }
      geoWatchIdRef.current = navigator.geolocation.watchPosition(
        (pos) => {
          void processLiveCoords(pos.coords.latitude, pos.coords.longitude, false);
        },
        () => {
          // Keep current coordinates silently on transient GPS signal loss
        },
        {
          enableHighAccuracy: true,
          maximumAge: 15000,
          timeout: 20000,
        }
      );
    },
    [applyResolvedLocation, processLiveCoords, t.prepView.liveLocError]
  );

  const handleToggleLiveLocation = useCallback(() => {
    if (liveLocationActiveRef.current) {
      stopLiveGpsTracking();
    } else {
      void startLiveGpsTracking(true, false);
    }
  }, [startLiveGpsTracking, stopLiveGpsTracking]);

  // Automatically start live GPS tracking on initial load (with silent IP fallback if blocked initially)
  useEffect(() => {
    if (!hydrated || autoLocationRanRef.current) return;
    autoLocationRanRef.current = true;
    const timer = setTimeout(() => {
      void startLiveGpsTracking(false, true);
    }, 0);
    return () => clearTimeout(timer);
  }, [hydrated, startLiveGpsTracking]);

  // Refresh live GPS automatically when returning from background / switching back to app
  useEffect(() => {
    const refreshOnReturn = () => {
      if (
        !liveLocationActiveRef.current ||
        typeof navigator === 'undefined' ||
        !navigator.geolocation
      ) {
        return;
      }
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          void processLiveCoords(pos.coords.latitude, pos.coords.longitude, false);
        },
        () => {
          // ignore transient error
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 10000 }
      );
    };

    document.addEventListener('visibilitychange', refreshOnReturn);
    window.addEventListener('focus', refreshOnReturn);
    return () => {
      document.removeEventListener('visibilitychange', refreshOnReturn);
      window.removeEventListener('focus', refreshOnReturn);
    };
  }, [processLiveCoords]);

  // Clean up geolocation watch on unmount
  useEffect(() => {
    return () => {
      if (
        typeof navigator !== 'undefined' &&
        navigator.geolocation &&
        geoWatchIdRef.current !== null
      ) {
        navigator.geolocation.clearWatch(geoWatchIdRef.current);
        geoWatchIdRef.current = null;
      }
    };
  }, []);

  // Auth & Calendar handlers
  const handleSignInGoogle = async () => {
    setAuthLoading(true);
    setCloudSyncMessage(null);
    setCalendarNotice(null);
    try {
      const res = await signInWithGoogleCalendar();
      setUser(res.user);
      setCalendarToken(res.accessToken);
      if (res.user.displayName && state.userName === INITIAL_APP_STATE.userName) {
        const firstName = res.user.displayName.split(' ')[0];
        setState((prev) => ({ ...prev, userName: firstName }));
        setNameDraft(firstName);
      }
      setCloudSyncMessage(
        res.accessToken
          ? 'Berjaya log masuk! Simpanan awan & Google Calendar kini aktif.'
          : 'Berjaya log masuk ke simpanan awan automatik.'
      );
    } catch (err) {
      setCloudSyncMessage(formatFirebaseAuthError(err));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOutGoogle = async () => {
    await signOutGoogle();
    cloudLoadedUidRef.current = null;
    cloudDocExistsRef.current = false;
    setUser(null);
    setCalendarToken(null);
    setCalendarEvents([]);
    setCloudSyncStatus('tempatan');
    setCloudSyncMessage('Anda telah log keluar. Data kini disimpan secara tempatan pada peranti ini.');
  };

  const handleImportCalendar = async () => {
    const token = calendarToken || getCachedCalendarToken();
    if (!token) {
      setCalendarNotice('Sila klik Log Masuk Google terlebih dahulu.');
      return;
    }
    setCalendarLoading(true);
    setCalendarNotice(null);
    try {
      const result = await safeFetchJson<{ events?: CalendarEventItem[]; error?: string }>(
        '/api/calendar',
        { headers: { Authorization: `Bearer ${token}` } },
        15000
      );
      if (result.status === 401) {
        clearCachedCalendarToken();
        setCalendarToken(null);
        setCalendarNotice(result.error || 'Sesi Google Calendar tamat. Sila log masuk semula.');
        return;
      }
      if (!result.ok || !result.data) {
        throw new Error(result.error || 'Gagal mengimport Google Calendar.');
      }
      const events: CalendarEventItem[] = Array.isArray(result.data.events)
        ? result.data.events
        : [];
      setCalendarEvents(events);
      if (events.length === 0) {
        setCalendarNotice('Tiada acara Google Calendar ditemui untuk hari ini.');
        return;
      }
      setState((prev) => {
        const existingTitles = new Set(
          prev.schedule
            .filter((s) => (s.date || selectedDate) === selectedDate)
            .map((s) => s.title.toLowerCase())
        );
        const additions: ScheduleItem[] = events
          .filter((ev) => !existingTitles.has(ev.summary.toLowerCase()))
          .map((ev) => ({
            id: `gcal-${ev.id}`,
            date: selectedDate,
            time: ev.startTime,
            endTime: ev.endTime,
            title: ev.summary,
            category: 'kerja',
            priority: 'utama',
            energyRequired: 'sederhana',
            completed: false,
            notes: ev.location ? `Google Calendar · ${ev.location}` : 'Diimport dari Google Calendar',
          }));
        const otherDays = prev.schedule.filter((s) => (s.date || selectedDate) !== selectedDate);
        const sameDay = [
          ...prev.schedule.filter((s) => (s.date || selectedDate) === selectedDate),
          ...additions,
        ];
        if (prev.autoDynamicSchedule && additions.length > 0) {
          const rebalanced = autoRebalanceSchedule(sameDay);
          return { ...prev, schedule: [...otherDays, ...rebalanced.schedule] };
        }
        return {
          ...prev,
          schedule: [
            ...otherDays,
            ...sameDay.sort((a, b) => a.time.localeCompare(b.time)),
          ],
        };
      });
      setCalendarNotice(`${events.length} acara Google Calendar hari ini telah disegerakkan.`);
    } catch (err) {
      setCalendarNotice(
        err instanceof Error ? err.message : 'Gagal menyegerak Google Calendar.'
      );
    } finally {
      setCalendarLoading(false);
    }
  };

  const handleExportCalendarConfirmed = async () => {
    const token = calendarToken || getCachedCalendarToken();
    if (!token) {
      setCalendarNotice('Sila klik Log Masuk Google terlebih dahulu.');
      return;
    }
    setCalendarLoading(true);
    setCalendarNotice(null);
    try {
      const pending = state.schedule.filter((s) => !s.completed).slice(0, 8);
      const result = await safeFetchJson<{ createdCount?: number; error?: string }>(
        '/api/calendar',
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ events: pending }),
        },
        15000
      );
      if (result.status === 401) {
        clearCachedCalendarToken();
        setCalendarToken(null);
        setCalendarNotice(result.error || 'Sesi Google Calendar tamat. Sila log masuk semula.');
        return;
      }
      if (!result.ok) throw new Error(result.error || 'Gagal mengeksport ke Google Calendar.');
      setCalendarNotice(
        `${result.data?.createdCount || 0} tugasan pagi berjaya dieksport ke Google Calendar anda!`
      );
    } catch (err) {
      setCalendarNotice(
        err instanceof Error ? err.message : 'Gagal mengeksport ke Google Calendar.'
      );
    } finally {
      setCalendarLoading(false);
    }
  };

  // Family Room handlers
  const handleCreateFamilyRoom = async (roomName: string) => {
    if (!user || !user.emailVerified) {
      setFamilySyncMessage('Sila log masuk dengan Google terlebih dahulu.');
      return;
    }
    setFamilySyncLoading(true);
    setFamilySyncMessage(null);
    const code = generateRoomCode();
    const roomId = `fam_${code}`;
    const roomPath = `families/${roomId}`;
    try {
      await setDoc(doc(db, 'families', roomId), {
        ownerId: user.uid,
        familyName: (roomName || 'Keluarga Pagi').trim().slice(0, 80),
        joinCode: code,
        memberUids: [user.uid],
        tasks: stripUndefined(state.familyTasks.slice(0, 30)),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setState((prev) => ({
        ...prev,
        familyRoomId: roomId,
        familyRoomName: (roomName || 'Keluarga Pagi').trim().slice(0, 80),
      }));
      setFamilyMemberCount(1);
      setFamilySyncMessage(
        `Bilik keluarga dicipta! Kongsikan kod "${code}" kepada ahli keluarga lain untuk segerak masa nyata.`
      );
    } catch (err) {
      setFamilySyncMessage('Gagal mencipta bilik keluarga. Cuba sebentar lagi.');
      try {
        handleFirestoreError(err, OperationType.CREATE, roomPath);
      } catch {
        // logged
      }
    } finally {
      setFamilySyncLoading(false);
    }
  };

  const handleJoinFamilyRoom = async (rawCode: string) => {
    if (!user || !user.emailVerified) {
      setFamilySyncMessage('Sila log masuk dengan Google terlebih dahulu.');
      return;
    }
    const cleanCode = rawCode.toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (cleanCode.length < 4 || cleanCode.length > 12) {
      setFamilySyncMessage('Kod jemputan tidak sah (4–12 aksara huruf/nombor).');
      return;
    }
    setFamilySyncLoading(true);
    setFamilySyncMessage(null);
    const roomId = `fam_${cleanCode}`;
    const roomPath = `families/${roomId}`;
    try {
      await updateDoc(doc(db, 'families', roomId), {
        memberUids: arrayUnion(user.uid),
        updatedAt: serverTimestamp(),
      });
      setState((prev) => ({ ...prev, familyRoomId: roomId }));
      setFamilySyncMessage(`Berjaya menyertai bilik keluarga (Kod: ${cleanCode})!`);
    } catch (err) {
      setFamilySyncMessage('Kod bilik tidak ditemui atau bilik sudah penuh (maksimum 6 ahli).');
      try {
        handleFirestoreError(err, OperationType.UPDATE, roomPath);
      } catch {
        // logged
      }
    } finally {
      setFamilySyncLoading(false);
    }
  };

  // Today key & Per-Date Schedule Views (DD/MM: 20/12, 21/12, 22/12...)
  const todayDateKey = useMemo(() => (now ? getLocalDateKey(now) : getLocalDateKey()), [now]);

  const scheduleForSelectedDate = useMemo(() => {
    return state.schedule
      .filter((item) => (item.date || todayDateKey) === selectedDate)
      .sort((a, b) => a.time.localeCompare(b.time));
  }, [state.schedule, selectedDate, todayDateKey]);

  const scheduleForToday = useMemo(() => {
    return state.schedule
      .filter((item) => (item.date || todayDateKey) === todayDateKey)
      .sort((a, b) => a.time.localeCompare(b.time));
  }, [state.schedule, todayDateKey]);

  const dateActivityCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const item of state.schedule) {
      const key = item.date || todayDateKey;
      counts[key] = (counts[key] || 0) + 1;
    }
    return counts;
  }, [state.schedule, todayDateKey]);

  // Plan & Quota helper (Biasa RM 0 · 8 ads/day · 3 AI/day, Pro RM 29.90/24, Keluarga RM 69/55)
  const activePlanSpec = useMemo(
    () => SUBSCRIPTION_PLANS.find((p) => p.id === state.planTier) ?? SUBSCRIPTION_PLANS[0],
    [state.planTier]
  );

  const activePlanPrices: Required<CustomPlanPrices> = useMemo(
    () => normalizeCustomPlanPrices(state.customPlanPrices),
    [state.customPlanPrices]
  );

  const activePlanPriceLabel = useMemo(() => {
    if (state.planTier === 'percuma') return 'RM 0';
    const isAnnual = activePlanPrices.billingCycle === 'tahunan';
    const amount =
      state.planTier === 'peribadi'
        ? isAnnual
          ? activePlanPrices.peribadiAnnual
          : activePlanPrices.peribadi
        : isAnnual
          ? activePlanPrices.keluargaAnnual
          : activePlanPrices.keluarga;
    return Number.isInteger(amount) ? `RM ${amount}` : `RM ${amount.toFixed(2)}`;
  }, [state.planTier, activePlanPrices]);

  const dailyAdCount = useMemo(() => {
    const todayKey = getTodayDateKey();
    if (state.uiPreferences?.adImpressionsDate === todayKey) {
      return Math.min(
        activePlanPrices.freeDailyAds,
        Math.max(1, state.uiPreferences.adImpressionsCount || 1)
      );
    }
    return 1;
  }, [state.uiPreferences, activePlanPrices.freeDailyAds]);

  const incrementAdImpressionIfFree = useCallback(() => {
    const todayKey = getTodayDateKey();
    setState((prev) => {
      if (prev.planTier !== 'percuma') return prev;
      const target = prev.customPlanPrices?.freeDailyAds ?? 8;
      const curCount =
        prev.uiPreferences?.adImpressionsDate === todayKey
          ? prev.uiPreferences.adImpressionsCount || 1
          : 0;
      if (curCount >= target) return prev;
      return {
        ...prev,
        uiPreferences: {
          ...INITIAL_APP_STATE.uiPreferences!,
          ...(prev.uiPreferences || {}),
          adImpressionsDate: todayKey,
          adImpressionsCount: curCount + 1,
        },
      };
    });
  }, []);

  const handleSelectNav = useCallback(
    (nextTab: NavSection) => {
      setActiveNav(nextTab);
      setMobileMenuOpen(false);
      incrementAdImpressionIfFree();
    },
    [incrementAdImpressionIfFree]
  );

  const trackAiCall = useCallback(() => {
    const todayKey = getTodayDateKey();
    setState((prev) => {
      const targetAds = prev.customPlanPrices?.freeDailyAds ?? 8;
      const curAds =
        prev.uiPreferences?.adImpressionsDate === todayKey
          ? prev.uiPreferences.adImpressionsCount || 1
          : 0;
      const nextAds = prev.planTier === 'percuma' ? Math.min(targetAds, curAds + 1) : curAds;
      return {
        ...prev,
        aiUsageDate: todayKey,
        aiUsageCount: prev.aiUsageDate === todayKey ? prev.aiUsageCount + 1 : 1,
        uiPreferences: {
          ...INITIAL_APP_STATE.uiPreferences!,
          ...(prev.uiPreferences || {}),
          adImpressionsDate: todayKey,
          adImpressionsCount: Math.max(1, nextAds),
        },
      };
    });
  }, []);

  const checkAiQuotaOrError = (): boolean => {
    const todayKey = getTodayDateKey();
    const usedToday = state.aiUsageDate === todayKey ? state.aiUsageCount : 0;
    if (usedToday >= activePlanSpec.dailyAiLimit) {
      setAiError(
        `Had harian pelan ${activePlanSpec.name} (${activePlanSpec.dailyAiLimit} panggilan AI/hari) telah dicapai. Naik taraf ke pelan Pro (RM ${activePlanPrices.peribadiAnnual}/bln tahunan) atau Keluarga (RM ${activePlanPrices.keluargaAnnual}/bln tahunan) di tab Pelan & Tetapan.`
      );
      return false;
    }
    return true;
  };

  // Departure time calculation
  const { recommendedDeparture, effectiveTravelMinutes, rainDelayAdded } = useMemo(() => {
    if (state.departure.liveTraffic) {
      const rainExtra = weather && weather.rainChance >= 50 ? 5 : 0;
      const total =
        state.departure.liveTraffic.liveDurationMin +
        rainExtra +
        state.departure.prepBufferMinutes;
      return {
        recommendedDeparture: subtractMinutes(state.departure.arrivalTime, total),
        effectiveTravelMinutes: total,
        rainDelayAdded: rainExtra > 0,
      };
    }
    const trafficExtra =
      state.departure.traffic === 'sesak'
        ? 20
        : state.departure.traffic === 'sederhana'
          ? 10
          : 0;
    const rainExtra = weather && weather.rainChance >= 50 ? 10 : 0;
    const total =
      state.departure.travelMinutes +
      trafficExtra +
      rainExtra +
      state.departure.prepBufferMinutes;
    return {
      recommendedDeparture: subtractMinutes(state.departure.arrivalTime, total),
      effectiveTravelMinutes: total,
      rainDelayAdded: rainExtra > 0,
    };
  }, [state.departure, weather]);

  // Live Traffic AI handler (supports both typed destination & map-pinned coordinates)
  const handleCheckLiveTraffic = async (override?: {
    origin?: string;
    destination?: string;
    originLat?: number | null;
    originLon?: number | null;
    useOriginCoords?: boolean;
    destLat?: number | null;
    destLon?: number | null;
    useDestCoords?: boolean;
  }) => {
    if (!checkAiQuotaOrError()) return;
    setTrafficLoading(true);
    setAiError(null);
    try {
      const effectiveOrigin =
        (override?.origin ?? state.departure.origin).trim() ||
        weather?.city ||
        selectedCity ||
        'Current Location';
      const effectiveDestination = (override?.destination ?? state.departure.destination).trim();
      const destLat = override?.destLat ?? null;
      const destLon = override?.destLon ?? null;
      const useDestCoords = Boolean(override?.useDestCoords && destLat !== null && destLon !== null);

      const matchesDetectedCoords = Boolean(
        detectedOriginCoords &&
          effectiveOrigin.toLowerCase() === detectedOriginCoords.label.toLowerCase()
      );
      const hasOverrideOriginCoords =
        Boolean(override?.useOriginCoords) &&
        typeof override?.originLat === 'number' &&
        typeof override?.originLon === 'number';
      const resolvedReqOriginLat = hasOverrideOriginCoords
        ? override?.originLat
        : matchesDetectedCoords
          ? detectedOriginCoords?.lat
          : weather?.lat ?? null;
      const resolvedReqOriginLon = hasOverrideOriginCoords
        ? override?.originLon
        : matchesDetectedCoords
          ? detectedOriginCoords?.lon
          : weather?.lon ?? null;
      const resolvedUseOriginCoords = hasOverrideOriginCoords || matchesDetectedCoords;

      const res = await fetch('/api/traffic', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          origin: effectiveOrigin,
          destination: effectiveDestination,
          arrivalTime: state.departure.arrivalTime,
          prepBufferMinutes: state.departure.prepBufferMinutes,
          fallbackMinutes: state.departure.travelMinutes || 25,
          rainChance: weather?.rainChance ?? 0,
          originLat: resolvedReqOriginLat,
          originLon: resolvedReqOriginLon,
          useOriginCoords: resolvedUseOriginCoords,
          destLat,
          destLon,
          useDestCoords,
          language: state.language,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to check live traffic.');
      const result = data as LiveTrafficResult;
      trackAiCall();
      if (result.destinationCoords) {
        setPinnedDestCoords(result.destinationCoords);
      }
      const canonicalOrigin = result.originLabel?.trim() || effectiveOrigin;
      const canonicalDest = result.destinationLabel?.trim() || effectiveDestination;
      const prevSched = state.schedule;
      const otherDays = prevSched.filter((s) => (s.date || todayDateKey) !== selectedDate);
      const shouldAutoAlignSchedule =
        state.autoDynamicSchedule && scheduleForSelectedDate.length > 0;
      const aligned = shouldAutoAlignSchedule
        ? alignScheduleWithDeparture(
            scheduleForSelectedDate,
            result.recommendedDeparture,
            canonicalDest,
            result.liveDurationMin,
            t.dynamic.travelBlockPrefix
          )
        : null;
      const alignedTagged = aligned
        ? aligned.schedule.map((item) => ({ ...item, date: item.date || selectedDate }))
        : null;

      setState((prev) => ({
        ...prev,
        schedule: alignedTagged ? [...otherDays, ...alignedTagged] : prev.schedule,
        departure: {
          ...prev.departure,
          origin: canonicalOrigin,
          destination: canonicalDest,
          travelMinutes: result.baseDurationMin,
          traffic: result.trafficLevel,
          liveTraffic: result,
        },
      }));
      if (aligned) {
        recordDynamicUpdate(
          'departure',
          interpolate(t.dynamic.autoDepartureAligned, { time: result.recommendedDeparture }),
          aligned.changedIds,
          aligned.shiftedCount,
          prevSched
        );
      }
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Ralat semakan trafik live.');
    } finally {
      setTrafficLoading(false);
    }
  };

  // Interactive Google Map click-to-pin destination -> auto reverse geocode -> auto travel time
  const handleSelectDestinationOnMap = async (coords: { lat: number; lng: number }) => {
    setPinnedDestCoords(coords);
    setPinningDestination(true);
    setAiError(null);
    let placeLabel = `${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)}`;
    try {
      const geoRes = await fetch(
        `/api/location?lat=${encodeURIComponent(coords.lat)}&lon=${encodeURIComponent(coords.lng)}&lang=${encodeURIComponent(state.language)}`,
        { cache: 'no-store' }
      );
      if (geoRes.ok) {
        const geoData = (await geoRes.json()) as { label?: string };
        if (geoData.label) {
          placeLabel = geoData.label;
        }
      }
    } catch {
      // Keep coordinate label fallback
    }

    setState((prev) => ({
      ...prev,
      departure: {
        ...prev.departure,
        destination: placeLabel,
      },
    }));

    try {
      await handleCheckLiveTraffic({
        destination: placeLabel,
        destLat: coords.lat,
        destLon: coords.lng,
        useDestCoords: true,
      });
    } finally {
      setPinningDestination(false);
    }
  };

  // Morning Audio Briefing (TTS) handler — ONLY briefs details filled in for selectedDate
  const handleGenerateAudioBriefing = async () => {
    const selectedDDMM = formatShortDDMM(selectedDate);
    if (scheduleForSelectedDate.length === 0 && !state.departure.destination.trim()) {
      setAudioError(
        `Belum ada butiran diisi untuk tarikh ${selectedDDMM}. Isi jadual terlebih dahulu.`
      );
      return;
    }
    if (!checkAiQuotaOrError()) return;
    setAudioLoading(true);
    setAudioError(null);
    try {
      const res = await fetch('/api/audio-briefing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userName: state.userName,
          language: state.language,
          selectedDateLabel: selectedDDMM,
          weather,
          schedule: scheduleForSelectedDate,
          departure: state.departure,
          recommendedDeparture,
          motivation: state.motivation.message,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to generate audio briefing.');
      trackAiCall();
      setAudioBriefing(data as AudioBriefingState);
    } catch (err) {
      setAudioError(err instanceof Error ? err.message : 'Audio briefing error.');
    } finally {
      setAudioLoading(false);
    }
  };

  // AI handlers (all routed automatically on server: simple -> Flash Lite, complex -> Hydrogen)
  const handleReplanSchedule = async (changeRequest: string) => {
    if (!checkAiQuotaOrError()) return;
    setReplanning(true);
    setReplanError(null);
    setAiError(null);
    const prevSched = state.schedule;
    try {
      const res = await fetch('/api/morning-ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'replan_schedule',
          language: state.language,
          schedule: scheduleForSelectedDate,
          changeRequest,
          energy: state.energy,
          weather,
          liveTraffic: state.departure.liveTraffic,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to replan schedule.');
      trackAiCall();
      if (Array.isArray(data.schedule)) {
        const nextDaySchedule: ScheduleItem[] = (data.schedule as ScheduleItem[]).map((item) => ({
          ...item,
          date: selectedDate,
        }));
        const otherDays = prevSched.filter((s) => (s.date || todayDateKey) !== selectedDate);
        setState((prev) => ({ ...prev, schedule: [...otherDays, ...nextDaySchedule] }));
        recordDynamicUpdate(
          'ai',
          data.summary || t.dynamic.autoAddedClean,
          nextDaySchedule.map((s) => s.id),
          nextDaySchedule.length,
          prevSched
        );
      }
      setReplanSummary(data.summary || t.dynamic.autoAddedClean);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'AI replan error.';
      setReplanError(msg);
      setAiError(msg);
    } finally {
      setReplanning(false);
    }
  };

  const handleRefreshMotivation = async () => {
    if (!checkAiQuotaOrError()) return;
    setMotivationLoading(true);
    setAiError(null);
    try {
      const topTasks = state.schedule
        .filter((s) => s.priority === 'utama' && !s.completed)
        .map((s) => s.title);
      const res = await fetch('/api/morning-ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'motivation',
          language: state.language,
          goal: state.motivation.goal,
          topTasks,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to generate motivation.');
      trackAiCall();
      setState((prev) => ({
        ...prev,
        motivation: {
          ...prev.motivation,
          message: data.message || prev.motivation.message,
          focusAction: data.focusAction || prev.motivation.focusAction,
          updatedAt: new Date().toLocaleTimeString(langMeta.bcp47, {
            hour: '2-digit',
            minute: '2-digit',
          }),
        },
      }));
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'AI motivation error.');
    } finally {
      setMotivationLoading(false);
    }
  };

  const handleComputeWakeUpAI = async () => {
    if (!checkAiQuotaOrError()) return;
    setWakeLoading(true);
    setAiError(null);
    try {
      const res = await fetch('/api/morning-ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'wakeup',
          language: state.language,
          bedTime: state.energy.bedTime,
          firstCommitment: state.energy.firstCommitment,
          energyPagi: state.energy.pagi,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to compute wake-up time.');
      trackAiCall();
      setState((prev) => {
        const nextWake = data.recommendedWake || prev.energy.recommendedWake;
        const shouldAutoSync = prev.energy.autoSyncPeakWithSleep !== false;
        const synced = shouldAutoSync
          ? computePeakWindowFromSleep(prev.energy.bedTime, nextWake)
          : null;
        return {
          ...prev,
          energy: {
            ...prev.energy,
            recommendedWake: nextWake,
            wakeAdvice: data.wakeAdvice || prev.energy.wakeAdvice,
            ...(synced
              ? {
                  peakStart: synced.peakStart,
                  peakEnd: synced.peakEnd,
                  pagi: synced.pagi,
                  tengahHari: synced.tengahHari,
                  petang: synced.petang,
                }
              : {}),
          },
        };
      });
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Smart Wake-Up AI error.');
    } finally {
      setWakeLoading(false);
    }
  };

  const handleGenerateOutfit = async (activityOverride?: string) => {
    if (!checkAiQuotaOrError()) return;
    const chosenActivity = activityOverride || state.outfitActivity;
    setOutfitLoading(true);
    setAiError(null);
    try {
      const res = await fetch('/api/morning-ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'outfit',
          language: state.language,
          weather,
          activity: chosenActivity,
          previousTop: state.outfitSuggestion?.top || '',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to generate outfit.');
      trackAiCall();
      setState((prev) => ({
        ...prev,
        outfitActivity: chosenActivity,
        outfitSuggestion: data,
      }));
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Outfit AI error.');
    } finally {
      setOutfitLoading(false);
    }
  };

  const handleGenerateBreakfast = async (styleOverride?: string) => {
    if (!checkAiQuotaOrError()) return;
    const chosenStyle = styleOverride || state.breakfastStyle;
    if (chosenStyle === NEARBY_SHOP_STYLE) {
      await handleFetchNearbyEateries();
      return;
    }
    setBreakfastLoading(true);
    setAiError(null);
    try {
      const res = await fetch('/api/morning-ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'breakfast',
          language: state.language,
          budgetRM: state.breakfastBudgetRM > 0 ? state.breakfastBudgetRM : 10,
          ingredients: state.breakfastIngredients,
          style: chosenStyle,
          previousNames: state.breakfastOptions.map((o) => o.name),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to generate breakfast ideas.');
      trackAiCall();
      if (Array.isArray(data.options)) {
        setState((prev) => ({
          ...prev,
          breakfastStyle: chosenStyle,
          breakfastOptions: data.options,
        }));
      }
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Breakfast AI error.');
    } finally {
      setBreakfastLoading(false);
    }
  };

  // Nearby Breakfast Eateries (Google Maps Places API New — explicit user action only)
  const handleFetchNearbyEateries = async (radiusOverride?: number) => {
    const targetRadius = radiusOverride ?? nearbyRadiusMeters;
    if (radiusOverride !== undefined) {
      setNearbyRadiusMeters(radiusOverride);
    }
    const lat = detectedOriginCoords?.lat ?? weather?.lat ?? null;
    const lng = detectedOriginCoords?.lon ?? weather?.lon ?? null;
    if (lat === null || lng === null) {
      setNearbyEateriesError(t.prepView.liveLocError);
      return;
    }
    setNearbyEateriesLoading(true);
    setNearbyEateriesError(null);
    try {
      const res = await fetch(
        `/api/nearby-eateries?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}&radius=${encodeURIComponent(targetRadius)}&lang=${encodeURIComponent(langMeta.mapsLang)}`,
        { cache: 'no-store' }
      );
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal mendapatkan senarai kedai makan terdekat.');
      }
      setNearbyEateries(Array.isArray(data.eateries) ? (data.eateries as NearbyEatery[]) : []);
    } catch (err) {
      setNearbyEateriesError(
        err instanceof Error ? err.message : 'Gagal memuat turun kedai makan terdekat.'
      );
    } finally {
      setNearbyEateriesLoading(false);
    }
  };

  const handleSelectEateryAsDestination = async (eatery: NearbyEatery) => {
    const label = eatery.address ? `${eatery.name}, ${eatery.address}` : eatery.name;
    setPinnedDestCoords({ lat: eatery.lat, lng: eatery.lng });
    setState((prev) => ({
      ...prev,
      departure: {
        ...prev.departure,
        destination: label,
      },
    }));
    await handleCheckLiveTraffic({
      destination: label,
      destLat: eatery.lat,
      destLon: eatery.lng,
      useDestCoords: true,
    });
  };

  // Kitchen Ingredients Photo Capture -> Multimodal Gemini AI Analysis
  const handleAnalyzeIngredientsPhoto = async (imageBase64: string, mimeType: string) => {
    if (!checkAiQuotaOrError()) return;
    setIngredientPhotoLoading(true);
    setIngredientPhotoError(null);
    setAiError(null);
    try {
      const res = await fetch('/api/morning-ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'analyze_ingredients_photo',
          language: state.language,
          imageBase64,
          mimeType,
          budgetRM: state.breakfastBudgetRM > 0 ? state.breakfastBudgetRM : 15,
          style: state.breakfastStyle,
          extraIngredients: state.breakfastIngredients,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal menganalisis foto bahan masakan.');
      }
      trackAiCall();
      const analysis = data as IngredientPhotoAnalysis;
      setIngredientPhotoAnalysis(analysis);
      setState((prev) => ({
        ...prev,
        breakfastIngredients:
          analysis.detectedIngredients.length > 0
            ? analysis.detectedIngredients.join(', ')
            : prev.breakfastIngredients,
        breakfastOptions:
          Array.isArray(analysis.options) && analysis.options.length > 0
            ? analysis.options
            : prev.breakfastOptions,
      }));
    } catch (err) {
      setIngredientPhotoError(
        err instanceof Error ? err.message : 'Ralat semasa menganalisis foto bahan.'
      );
    } finally {
      setIngredientPhotoLoading(false);
    }
  };

  const handleClearIngredientPhoto = () => {
    setIngredientPhotoAnalysis(null);
    setIngredientPhotoError(null);
  };

  // Voice-to-Activity AI: speak activity -> auto-parse & insert into Dynamic Schedule without typing
  const handleVoiceAddSchedule = async (payload: {
    audioBase64?: string;
    mimeType?: string;
    transcriptText?: string;
  }): Promise<{ transcript: string; addedCount: number; summary: string } | null> => {
    if (!checkAiQuotaOrError()) return null;
    setVoiceAdding(true);
    setAiError(null);
    const prevSched = state.schedule;
    try {
      const nowTime = now
        ? now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false })
        : '08:00';
      const res = await fetch('/api/morning-ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'voice_add_activity',
          language: state.language,
          audioBase64: payload.audioBase64,
          mimeType: payload.mimeType,
          transcriptText: payload.transcriptText,
          currentTime: nowTime,
          todayDate: todayDateKey,
          selectedDate,
          existingSchedule: scheduleForSelectedDate,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal menganalisis suara aktiviti.');
      }
      trackAiCall();
      const parsedItems = Array.isArray(data.activities)
        ? (data.activities as Array<Omit<ScheduleItem, 'id' | 'completed'>>)
        : [];
      const transcript = typeof data.transcript === 'string' ? data.transcript : '';
      const summary = typeof data.summary === 'string' ? data.summary : '';

      if (parsedItems.length === 0) {
        return { transcript, addedCount: 0, summary };
      }

      const baseTs = Date.now();
      const newItems: ScheduleItem[] = parsedItems.map((item, idx) => ({
        ...item,
        date: isValidDateKey(item.date) ? item.date : selectedDate,
        id: `sch-voice-${baseTs}-${idx}`,
        completed: false,
        reminderEnabled:
          typeof item.reminderEnabled === 'boolean'
            ? item.reminderEnabled
            : item.priority === 'utama',
        reminderMinutesBefore:
          typeof item.reminderMinutesBefore === 'number' &&
          Number.isFinite(item.reminderMinutesBefore)
            ? Math.max(1, Math.min(180, Math.round(item.reminderMinutesBefore)))
            : state.defaultAlertMinutes,
      }));
      const targetDate = newItems[0].date || selectedDate;
      if (targetDate !== selectedDate) {
        setSelectedDate(targetDate);
      }
      const newIds = newItems.map((i) => i.id);
      const otherDays = prevSched.filter((s) => (s.date || todayDateKey) !== targetDate);
      const sameDayNext = [
        ...prevSched.filter((s) => (s.date || todayDateKey) === targetDate),
        ...newItems,
      ];

      if (state.autoDynamicSchedule) {
        const rebalanced = autoRebalanceSchedule(sameDayNext, {
          anchorId: newIds[0],
          gapMinutes: 5,
        });
        setState((prev) => ({ ...prev, schedule: [...otherDays, ...rebalanced.schedule] }));
        recordDynamicUpdate(
          'ai',
          summary ||
            interpolate(t.scheduleView.voiceAddedBanner, {
              transcript: transcript || newItems[0].title,
              count: newItems.length,
            }),
          Array.from(new Set([...newIds, ...rebalanced.changedIds])),
          rebalanced.shiftedCount,
          prevSched
        );
      } else {
        setState((prev) => ({
          ...prev,
          schedule: [...otherDays, ...sameDayNext.sort((a, b) => a.time.localeCompare(b.time))],
        }));
        recordDynamicUpdate(
          'add',
          summary ||
            interpolate(t.scheduleView.voiceAddedBanner, {
              transcript: transcript || newItems[0].title,
              count: newItems.length,
            }),
          newIds,
          0,
          prevSched
        );
      }

      return { transcript, addedCount: newItems.length, summary };
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Ralat memproses arahan suara.');
      return null;
    } finally {
      setVoiceAdding(false);
    }
  };

  // Auto-Analyze Nama Aktiviti -> automatically classify Priority (Tahap) & Energy (Tenaga)
  const handleAnalyzeActivityMeta = useCallback(
    async (
      activityTitle: string,
      activityTime: string,
      signal?: AbortSignal
    ): Promise<{
      priority: PriorityLevel;
      energyRequired: EnergyLevel;
      category: ScheduleItem['category'];
      reason: string;
    } | null> => {
      try {
        const res = await fetch('/api/morning-ai', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal,
          body: JSON.stringify({
            action: 'analyze_activity_meta',
            language: state.language,
            title: activityTitle,
            time: activityTime,
          }),
        });
        if (!res.ok) return null;
        const data = await res.json();
        return {
          priority: data.priority === 'utama' ? 'utama' : 'biasa',
          energyRequired:
            data.energyRequired === 'tinggi' ||
            data.energyRequired === 'rendah' ||
            data.energyRequired === 'sederhana'
              ? data.energyRequired
              : 'sederhana',
          category:
            data.category === 'rutin' ||
            data.category === 'kerja' ||
            data.category === 'rehat' ||
            data.category === 'keluarga' ||
            data.category === 'perjalanan'
              ? data.category
              : 'kerja',
          reason: typeof data.reason === 'string' ? data.reason : '',
        };
      } catch {
        return null;
      }
    },
    [state.language]
  );

  const handleResolveFamilyAI = async () => {
    if (!checkAiQuotaOrError()) return;
    setResolvingFamily(true);
    setAiError(null);
    try {
      const res = await fetch('/api/morning-ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'family_resolve',
          language: state.language,
          familyTasks: state.familyTasks,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to resolve family schedule.');
      trackAiCall();
      if (Array.isArray(data.familyTasks)) {
        setState((prev) => ({ ...prev, familyTasks: data.familyTasks }));
        void syncFamilyTasksToRoom(data.familyTasks);
      }
      setFamilySummary(data.summary || t.familyView.noConflictBanner);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Family Coordinator AI error.');
    } finally {
      setResolvingFamily(false);
    }
  };

  // Dynamic Schedule & State mutators
  const handleChangeLanguage = (nextLang: AppLanguage) => {
    setState((prev) => ({ ...prev, language: nextLang }));
  };

  const toggleAutoDynamicSchedule = () => {
    setState((prev) => ({ ...prev, autoDynamicSchedule: !prev.autoDynamicSchedule }));
  };

  const undoDynamicSchedule = () => {
    if (!previousScheduleSnapshot) return;
    setState((prev) => ({ ...prev, schedule: previousScheduleSnapshot }));
    setPreviousScheduleSnapshot(null);
    setLastDynamicUpdate(null);
    setHighlightedScheduleIds([]);
  };

  const toggleSchedule = (id: string) =>
    setState((prev) => {
      const nextSchedule = prev.schedule.map((s) =>
        s.id === id ? { ...s, completed: !s.completed } : s
      );
      return {
        ...prev,
        schedule: nextSchedule,
        weeklyMetrics: upsertTodayWeeklyMetric(
          prev.weeklyMetrics,
          todayDateKey,
          nextSchedule,
          prev.hygieneItems
        ),
      };
    });

  const toggleAlertsEnabled = () => {
    setState((prev) => ({ ...prev, alertsEnabled: !prev.alertsEnabled }));
  };

  const setDefaultAlertMinutes = (mins: number) => {
    const safe = Math.max(1, Math.min(180, Math.round(mins) || 30));
    setState((prev) => ({ ...prev, defaultAlertMinutes: safe }));
  };

  const toggleItemReminder = (id: string) => {
    setState((prev) => ({
      ...prev,
      schedule: prev.schedule.map((s) => {
        if (s.id !== id) return s;
        const currentlyOn = s.reminderEnabled ?? s.priority === 'utama';
        return {
          ...s,
          reminderEnabled: !currentlyOn,
          reminderMinutesBefore: s.reminderMinutesBefore ?? prev.defaultAlertMinutes,
        };
      }),
    }));
  };

  const handleSyncScheduleFromLiveMap = () => {
    const live = state.departure.liveTraffic;
    if (!live) {
      setActiveNav('persediaan');
      return;
    }
    const prevSched = state.schedule;
    const otherDays = prevSched.filter((s) => (s.date || todayDateKey) !== selectedDate);
    const aligned = alignScheduleWithDeparture(
      scheduleForSelectedDate,
      recommendedDeparture,
      state.departure.destination || live.destinationLabel,
      live.liveDurationMin,
      t.dynamic.travelBlockPrefix
    );
    const alignedTagged = aligned.schedule.map((item) => ({
      ...item,
      date: item.date || selectedDate,
    }));
    setState((prev) => ({ ...prev, schedule: [...otherDays, ...alignedTagged] }));
    recordDynamicUpdate(
      'departure',
      interpolate(t.dynamic.autoDepartureAligned, { time: recommendedDeparture }),
      aligned.changedIds,
      aligned.shiftedCount,
      prevSched
    );
  };

  const addSchedule = (item: Omit<ScheduleItem, 'id' | 'completed'>) => {
    const startDate = isValidDateKey(item.date) ? item.date : selectedDate;
    const recurrence = item.recurrence || 'sekali';
    const targetDates = expandRecurrenceDates(startDate, recurrence, 7);
    const stamp = Date.now();
    const prevSched = state.schedule;

    let workingSchedule = [...prevSched];
    let firstNewId = `sch-${stamp}-0`;
    let totalShifted = 0;
    let firstChangedIds: string[] = [];

    targetDates.forEach((targetDate, idx) => {
      const newId = `sch-${stamp}-${idx}`;
      if (idx === 0) firstNewId = newId;
      const newItem: ScheduleItem = {
        ...item,
        date: targetDate,
        id: newId,
        completed: false,
        recurrence,
        reminderEnabled:
          typeof item.reminderEnabled === 'boolean'
            ? item.reminderEnabled
            : item.priority === 'utama',
        reminderMinutesBefore:
          typeof item.reminderMinutesBefore === 'number' &&
          Number.isFinite(item.reminderMinutesBefore)
            ? Math.max(1, Math.min(180, Math.round(item.reminderMinutesBefore)))
            : state.defaultAlertMinutes,
      };

      const otherDays = workingSchedule.filter((s) => (s.date || todayDateKey) !== targetDate);
      const sameDayNext = [
        ...workingSchedule.filter((s) => (s.date || todayDateKey) === targetDate),
        newItem,
      ];

      if (state.autoDynamicSchedule) {
        const rebalanced = autoRebalanceSchedule(sameDayNext, { anchorId: newId, gapMinutes: 5 });
        workingSchedule = [...otherDays, ...rebalanced.schedule];
        totalShifted += rebalanced.shiftedCount;
        if (idx === 0) {
          firstChangedIds =
            rebalanced.changedIds.length > 0 ? [newId, ...rebalanced.changedIds] : [newId];
        }
      } else {
        workingSchedule = [
          ...otherDays,
          ...sameDayNext.sort((a, b) => a.time.localeCompare(b.time)),
        ];
      }
    });

    setState((prev) => ({ ...prev, schedule: workingSchedule }));

    if (state.autoDynamicSchedule) {
      const summary =
        targetDates.length > 1
          ? `Aktiviti berulang ditambah untuk ${targetDates.length} hari akan datang.`
          : totalShifted > 0
            ? interpolate(t.dynamic.autoShiftedSummary, { count: totalShifted })
            : t.dynamic.autoAddedClean;
      recordDynamicUpdate(
        'add',
        summary,
        firstChangedIds.length > 0 ? firstChangedIds : [firstNewId],
        totalShifted,
        prevSched
      );
    }
  };

  const handleApplyRoutinePreset = (preset: RoutinePreset, scope: 'today' | 'week') => {
    const targetDates =
      scope === 'today'
        ? [selectedDate]
        : expandRecurrenceDates(selectedDate, preset.defaultRecurrence, 7);
    const prevSched = state.schedule;
    const stamp = Date.now();
    let working = [...prevSched];
    let addedCount = 0;

    targetDates.forEach((dKey, dIdx) => {
      const existingSameDay = working.filter((s) => (s.date || todayDateKey) === dKey);
      const existingKeys = new Set(
        existingSameDay.map((s) => `${s.time}|${s.title.trim().toLowerCase()}`)
      );
      const newItems: ScheduleItem[] = [];

      preset.tasks.forEach((task, tIdx) => {
        const dedupKey = `${task.time}|${task.title.trim().toLowerCase()}`;
        if (existingKeys.has(dedupKey)) return;
        existingKeys.add(dedupKey);
        addedCount += 1;
        newItems.push({
          id: `preset-${stamp}-${dIdx}-${tIdx}`,
          date: dKey,
          time: task.time,
          endTime: task.endTime,
          title: task.title,
          category: task.category,
          priority: task.priority,
          energyRequired: task.energyRequired,
          completed: false,
          recurrence: scope === 'week' ? task.recurrence : 'sekali',
          reminderEnabled: task.priority === 'utama',
          reminderMinutesBefore: state.defaultAlertMinutes,
        });
      });

      if (newItems.length > 0) {
        const otherDays = working.filter((s) => (s.date || todayDateKey) !== dKey);
        const merged = [...existingSameDay, ...newItems].sort((a, b) =>
          a.time.localeCompare(b.time)
        );
        working = [...otherDays, ...merged];
      }
    });

    if (addedCount > 0) {
      setState((prev) => ({ ...prev, schedule: working }));
      recordDynamicUpdate(
        'add',
        `Templat "${preset.name}" diisi (${addedCount} aktiviti untuk ${targetDates.length} hari).`,
        [],
        0,
        prevSched
      );
    }
  };

  const handleQuickAddShoppingItem = (name: string, quantity: string) => {
    const clean = name.trim();
    if (!clean) return;
    handleUpdateFamilyHomeHub((prev) => ({
      ...prev,
      shopping: [
        {
          id: `shop-${Date.now()}`,
          name: clean,
          quantity: quantity || '1 unit',
          category: 'Dapur & Umum',
          requestedBy: state.userName.trim() || 'Keluarga',
          bought: false,
        },
        ...(prev.shopping || []),
      ],
    }));
  };

  const updateScheduleItem = (id: string, partial: Partial<ScheduleItem>) => {
    const prevSched = state.schedule;
    const targetItem = prevSched.find((s) => s.id === id);
    const targetDate = targetItem?.date || selectedDate;
    const otherDays = prevSched.filter((s) => (s.date || todayDateKey) !== targetDate);
    const sameDayNext = prevSched
      .filter((s) => (s.date || todayDateKey) === targetDate)
      .map((s) => (s.id === id ? { ...s, ...partial } : s));

    if (state.autoDynamicSchedule) {
      const rebalanced = autoRebalanceSchedule(sameDayNext, { anchorId: id, gapMinutes: 5 });
      setState((prev) => ({ ...prev, schedule: [...otherDays, ...rebalanced.schedule] }));
      const changed = Array.from(new Set([id, ...rebalanced.changedIds]));
      recordDynamicUpdate(
        'edit',
        interpolate(t.dynamic.autoEditedReflow, { count: changed.length }),
        changed,
        rebalanced.shiftedCount,
        prevSched
      );
    } else {
      setState((prev) => ({
        ...prev,
        schedule: [...otherDays, ...sameDayNext.sort((a, b) => a.time.localeCompare(b.time))],
      }));
    }
  };

  const deleteSchedule = (id: string) => {
    const prevSched = state.schedule;
    const removed = prevSched.find((s) => s.id === id) || null;
    const targetDate = removed?.date || selectedDate;
    const otherDays = prevSched.filter((s) => (s.date || todayDateKey) !== targetDate);
    const sameDayRemaining = prevSched.filter(
      (s) => (s.date || todayDateKey) === targetDate && s.id !== id
    );

    if (state.autoDynamicSchedule && removed) {
      const compacted = compactScheduleAfterRemoval(sameDayRemaining, removed, 5);
      setState((prev) => ({ ...prev, schedule: [...otherDays, ...compacted.schedule] }));
      if (compacted.shiftedCount > 0) {
        recordDynamicUpdate(
          'delete',
          interpolate(t.dynamic.autoDeletedCompacted, { count: compacted.shiftedCount }),
          compacted.changedIds,
          compacted.shiftedCount,
          prevSched
        );
      }
    } else {
      setState((prev) => ({ ...prev, schedule: [...otherDays, ...sameDayRemaining] }));
    }
  };

  const rebalanceScheduleNow = () => {
    const prevSched = state.schedule;
    const otherDays = prevSched.filter((s) => (s.date || todayDateKey) !== selectedDate);
    const res = autoRebalanceSchedule(scheduleForSelectedDate, { gapMinutes: 5 });
    setState((prev) => ({ ...prev, schedule: [...otherDays, ...res.schedule] }));
    if (res.shiftedCount > 0) {
      recordDynamicUpdate(
        'edit',
        interpolate(t.dynamic.autoShiftedSummary, { count: res.shiftedCount }),
        res.changedIds,
        res.shiftedCount,
        prevSched
      );
    }
  };

  const toggleCarry = (id: string) =>
    setState((prev) => ({
      ...prev,
      carryItems: prev.carryItems.map((c) =>
        c.id === id ? { ...c, checked: !c.checked } : c
      ),
    }));

  const addCarry = (label: string) =>
    setState((prev) => ({
      ...prev,
      carryItems: [
        ...prev.carryItems,
        { id: `car-${Date.now()}`, label, checked: false },
      ],
    }));

  const removeCarry = (id: string) =>
    setState((prev) => ({
      ...prev,
      carryItems: prev.carryItems.filter((c) => c.id !== id),
    }));

  const toggleHygiene = (id: string) =>
    setState((prev) => {
      const nextHygiene = prev.hygieneItems.map((h) => {
        if (h.id !== id) return h;
        const nextDone = !h.completedToday;
        const nextHistory = [...h.history7Days.slice(0, 6), nextDone];
        return {
          ...h,
          completedToday: nextDone,
          streak: nextDone ? h.streak + 1 : Math.max(0, h.streak - 1),
          history7Days: nextHistory,
        };
      });
      return {
        ...prev,
        hygieneItems: nextHygiene,
        weeklyMetrics: upsertTodayWeeklyMetric(
          prev.weeklyMetrics,
          todayDateKey,
          prev.schedule,
          nextHygiene
        ),
      };
    });

  const addHygiene = (label: string) =>
    setState((prev) => ({
      ...prev,
      hygieneItems: [
        ...prev.hygieneItems,
        {
          id: `hyg-${Date.now()}`,
          label,
          timeOfDay: 'pagi',
          completedToday: false,
          streak: 0,
          history7Days: [false, false, false, false, false, false, false],
        },
      ],
    }));

  const deleteHygiene = (id: string) =>
    setState((prev) => ({
      ...prev,
      hygieneItems: prev.hygieneItems.filter((h) => h.id !== id),
    }));

  const toggleFamilyTask = (id: string) => {
    const nextTasks = state.familyTasks.map((f) =>
      f.id === id ? { ...f, done: !f.done } : f
    );
    setState((prev) => ({ ...prev, familyTasks: nextTasks }));
    void syncFamilyTasksToRoom(nextTasks);
  };

  const addFamilyTask = (task: Omit<FamilyTask, 'id' | 'done'>) => {
    const nextTasks = [
      ...state.familyTasks,
      { ...task, id: `fam-${Date.now()}`, done: false },
    ];
    setState((prev) => ({ ...prev, familyTasks: nextTasks }));
    void syncFamilyTasksToRoom(nextTasks);
  };

  const deleteFamilyTask = (id: string) => {
    const nextTasks = state.familyTasks.filter((f) => f.id !== id);
    setState((prev) => ({ ...prev, familyTasks: nextTasks }));
    void syncFamilyTasksToRoom(nextTasks);
  };

  const updateEnergy = (
    partial: Partial<EnergyProfile>,
    options?: { alignSchedule?: boolean }
  ) => {
    const mergedEnergy: EnergyProfile = { ...state.energy, ...partial };
    const sleepChanged =
      (partial.bedTime !== undefined && partial.bedTime !== state.energy.bedTime) ||
      (partial.recommendedWake !== undefined &&
        partial.recommendedWake !== state.energy.recommendedWake);
    const manualPeakSupplied =
      partial.peakStart !== undefined || partial.peakEnd !== undefined;
    const autoSyncEnabled = mergedEnergy.autoSyncPeakWithSleep !== false;

    let nextEnergy: EnergyProfile = mergedEnergy;
    if (sleepChanged && autoSyncEnabled && !manualPeakSupplied) {
      const calc = computePeakWindowFromSleep(
        mergedEnergy.bedTime,
        mergedEnergy.recommendedWake
      );
      nextEnergy = {
        ...mergedEnergy,
        peakStart: calc.peakStart,
        peakEnd: calc.peakEnd,
        pagi: calc.pagi,
        tengahHari: calc.tengahHari,
        petang: calc.petang,
      };
    }

    const energyLevelChanged =
      nextEnergy.pagi !== state.energy.pagi ||
      nextEnergy.tengahHari !== state.energy.tengahHari ||
      nextEnergy.petang !== state.energy.petang ||
      nextEnergy.peakStart !== state.energy.peakStart ||
      nextEnergy.peakEnd !== state.energy.peakEnd;

    const shouldAlign =
      (options?.alignSchedule || (energyLevelChanged && state.autoDynamicSchedule)) &&
      scheduleForSelectedDate.length >= 2;

    if (shouldAlign) {
      const prevSched = state.schedule;
      const otherDays = prevSched.filter((s) => (s.date || todayDateKey) !== selectedDate);
      const aligned = alignScheduleByEnergyLocal(scheduleForSelectedDate, nextEnergy);
      setState((prev) => ({
        ...prev,
        energy: nextEnergy,
        schedule: [...otherDays, ...aligned.schedule],
      }));
      if (aligned.shiftedCount > 0) {
        recordDynamicUpdate(
          'energy',
          interpolate(t.dynamic.autoEnergyAligned, { count: aligned.shiftedCount }),
          aligned.changedIds,
          aligned.shiftedCount,
          prevSched
        );
      }
      return;
    }

    setState((prev) => ({ ...prev, energy: nextEnergy }));
  };

  const updateDeparture = (partial: Partial<DepartureConfig>) => {
    if (partial.destination !== undefined) {
      setPinnedDestCoords(null);
    }
    setState((prev) => ({ ...prev, departure: { ...prev.departure, ...partial } }));
  };

  const saveResearchRecord = (record: ResearchRecord) =>
    setState((prev) => ({
      ...prev,
      researchHistory: [record, ...prev.researchHistory].slice(0, 15),
    }));

  const updateResearchRecord = (id: string, partial: Partial<ResearchRecord>) =>
    setState((prev) => ({
      ...prev,
      researchHistory: prev.researchHistory.map((r) =>
        r.id === id ? { ...r, ...partial } : r
      ),
    }));

  const deleteResearchRecord = (id: string) =>
    setState((prev) => ({
      ...prev,
      researchHistory: prev.researchHistory.filter((r) => r.id !== id),
    }));

  const handleUpdateFamilyHomeHub = useCallback(
    (updater: (prev: FamilyHomeHubState) => FamilyHomeHubState) => {
      setState((prev) => ({
        ...prev,
        familyHomeHub: updater(prev.familyHomeHub ?? INITIAL_FAMILY_HOME_HUB),
      }));
    },
    []
  );

  const handleAddQuickMemory = useCallback(
    (story: string) => {
      const cleaned = story.trim();
      if (!cleaned) return;
      const dateStr = getLocalDateKey();
      handleUpdateFamilyHomeHub((prev) => ({
        ...prev,
        memories: [
          {
            id: `mem_${Date.now()}`,
            title: cleaned.length > 42 ? `${cleaned.slice(0, 42)}…` : cleaned,
            date: dateStr,
            story: cleaned,
            tags: ['Harian'],
          },
          ...prev.memories,
        ].slice(0, 50),
      }));
    },
    [handleUpdateFamilyHomeHub]
  );

  const handleSelectPlan = (tier: PlanTier) => {
    setState((prev) => ({
      ...prev,
      planTier: tier,
    }));
    setAiError(null);
  };

  const handleUpdateCustomPlanPrices = (prices: CustomPlanPrices) => {
    const round2 = (n: number, min: number) => Math.max(min, Math.round(n * 100) / 100);
    setState((prev) => ({
      ...prev,
      customPlanPrices: {
        percuma: Math.max(0, Math.round(prices.percuma)),
        peribadi: round2(prices.peribadi, 1),
        peribadiAnnual: round2(prices.peribadiAnnual ?? prev.customPlanPrices?.peribadiAnnual ?? 24, 1),
        keluarga: round2(prices.keluarga, 1),
        keluargaAnnual: round2(prices.keluargaAnnual ?? prev.customPlanPrices?.keluargaAnnual ?? 55, 1),
        billingCycle: prices.billingCycle ?? prev.customPlanPrices?.billingCycle ?? 'tahunan',
        freeDailyAds: Math.max(
          1,
          Math.min(12, Math.round(prices.freeDailyAds ?? prev.customPlanPrices?.freeDailyAds ?? 8))
        ),
      },
    }));
  };

  const handleChangeThemeMode = (mode: ThemeMode) => {
    setState((prev) => ({
      ...prev,
      uiPreferences: {
        ...INITIAL_APP_STATE.uiPreferences!,
        ...(prev.uiPreferences || {}),
        themeMode: mode,
      },
    }));
  };

  const handleCycleThemeQuick = () => {
    const next: ThemeMode =
      themeMode === 'auto' ? 'dark' : themeMode === 'dark' ? 'light' : 'auto';
    handleChangeThemeMode(next);
  };

  const handleRequestBrowserNotifications = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setBrowserNotifPermission('unsupported');
      return;
    }
    try {
      const result =
        window.Notification.permission === 'granted'
          ? 'granted'
          : await window.Notification.requestPermission();
      setBrowserNotifPermission(result);
      if (result === 'granted') {
        setState((prev) => ({
          ...prev,
          uiPreferences: {
            ...INITIAL_APP_STATE.uiPreferences!,
            ...(prev.uiPreferences || {}),
            browserNotificationsEnabled: true,
          },
        }));
      }
    } catch {
      // Ignore permission prompt cancellation
    }
  };

  const handleCompleteOnboarding = (payload: OnboardingPayload) => {
    setOnboardingOpen(false);
    const freshOrigin = detectedOriginCoords?.label || selectedCity || '';
    const baseState = payload.loadDemo ? DEMO_SAMPLE_STATE : INITIAL_APP_STATE;
    const finalName = payload.userName || baseState.userName;
    const wantsPaidPlan = payload.planTier === 'peribadi' || payload.planTier === 'keluarga';
    setNameDraft(finalName);
    setState((prev) => ({
      ...baseState,
      userName: finalName,
      language: payload.language,
      // Kunci keselamatan: pengguna baharu sentiasa bermula pada 'percuma' sehingga bayaran FPX ToyyibPay disahkan
      planTier:
        prev.planTier === 'peribadi' || prev.planTier === 'keluarga'
          ? prev.planTier
          : 'percuma',
      customPlanPrices: prev.customPlanPrices ?? INITIAL_APP_STATE.customPlanPrices,
      uiPreferences: {
        ...INITIAL_APP_STATE.uiPreferences!,
        ...(prev.uiPreferences || {}),
        onboardingCompleted: true,
      },
      energy: {
        ...baseState.energy,
        bedTime: payload.bedTime,
        firstCommitment: payload.firstCommitment,
      },
      departure: {
        ...baseState.departure,
        origin: freshOrigin || baseState.departure.origin,
      },
      aiUsageDate: getTodayDateKey(),
    }));
    if (wantsPaidPlan) {
      setActiveSection('tetapan');
      setPaymentBanner({
        type: 'pending',
        message:
          'Sila lengkapkan bayaran FPX ToyyibPay di bawah untuk mengaktifkan pelan Pro / Keluarga anda.',
      });
    }
  };

  const handleDismissOnboarding = () => {
    setOnboardingOpen(false);
    setState((prev) => ({
      ...prev,
      uiPreferences: {
        ...INITIAL_APP_STATE.uiPreferences!,
        ...(prev.uiPreferences || {}),
        onboardingCompleted: true,
      },
    }));
  };

  const handleAskQuickAi = (prompt: string) => {
    const trimmed = prompt.trim();
    if (!trimmed) return;
    setPendingResearchPrompt(trimmed);
    handleSelectNav('penyelidikan');
  };

  const handleSaveProfileData = (payload: {
    userName: string;
    origin: string;
    destination: string;
    arrivalTime: string;
    bedTime: string;
    firstCommitment: string;
    goal: string;
    breakfastBudgetRM: number;
    breakfastIngredients: string;
    outfitActivity: string;
  }) => {
    setNameDraft(payload.userName);
    setState((prev) => ({
      ...prev,
      userName: payload.userName,
      departure: {
        ...prev.departure,
        origin: payload.origin,
        destination: payload.destination,
        arrivalTime: payload.arrivalTime,
      },
      energy: {
        ...prev.energy,
        bedTime: payload.bedTime,
        firstCommitment: payload.firstCommitment,
      },
      motivation: {
        ...prev.motivation,
        goal: payload.goal,
      },
      breakfastBudgetRM: payload.breakfastBudgetRM,
      breakfastIngredients: payload.breakfastIngredients,
      outfitActivity: payload.outfitActivity,
    }));
  };

  const saveUserName = () => {
    const clean = nameDraft.trim();
    setState((prev) => ({ ...prev, userName: clean }));
    setEditingName(false);
  };

  const handleResetWorkspace = () => {
    const freshOrigin = detectedOriginCoords?.label || selectedCity || '';
    setPinnedDestCoords(null);
    setAudioBriefing(null);
    setReplanSummary(null);
    setFamilySummary(null);
    setLastDynamicUpdate(null);
    setPreviousScheduleSnapshot(null);
    setNameDraft('');
    setState({
      ...INITIAL_APP_STATE,
      language: state.language,
      autoDynamicSchedule: state.autoDynamicSchedule,
      alertsEnabled: state.alertsEnabled,
      defaultAlertMinutes: state.defaultAlertMinutes,
      aiUsageDate: getTodayDateKey(),
      departure: {
        ...INITIAL_APP_STATE.departure,
        origin: freshOrigin,
      },
    });
  };

  const handleLoadDemoSample = () => {
    const freshOrigin = detectedOriginCoords?.label || selectedCity || '';
    setNameDraft(DEMO_SAMPLE_STATE.userName);
    setState({
      ...DEMO_SAMPLE_STATE,
      language: state.language,
      autoDynamicSchedule: state.autoDynamicSchedule,
      alertsEnabled: state.alertsEnabled,
      defaultAlertMinutes: state.defaultAlertMinutes,
      aiUsageDate: getTodayDateKey(),
      departure: {
        ...DEMO_SAMPLE_STATE.departure,
        origin: freshOrigin,
      },
    });
  };

  // Compute active Important-Activity Reminder Alerts strictly for TODAY's filled-in activities
  const activeAlerts = useMemo(() => {
    if (!state.alertsEnabled || !now) return [];
    const nowMins = now.getHours() * 60 + now.getMinutes();
    const liveTravelMins = state.departure.liveTraffic?.liveDurationMin ?? 0;

    return state.schedule
      .map((item) => {
        if (item.completed) return null;
        // Only trigger live alerts for today's date (21/12 or 22/12 alerts only fire on that actual day)
        if ((item.date || todayDateKey) !== todayDateKey) return null;
        const enabled = item.reminderEnabled ?? item.priority === 'utama';
        if (!enabled) return null;
        const startMins = parseHHMMToMinutes(item.time);
        if (startMins === null) return null;
        const diffMins = startMins - nowMins;
        const baseLead = item.reminderMinutesBefore ?? state.defaultAlertMinutes;
        const includesLiveMap =
          (item.needsTravel || item.category === 'perjalanan') && liveTravelMins > 0;
        const totalLead = baseLead + (includesLiveMap ? liveTravelMins : 0);
        if (diffMins < 0 || diffMins > totalLead) return null;
        const alertKey = `${item.id}_${item.date || todayDateKey}_${item.time}_${totalLead}`;
        if (dismissedAlertKeys[alertKey]) return null;
        return {
          alertKey,
          item,
          diffMins,
          leadMins: totalLead,
          liveTravelMins: includesLiveMap ? liveTravelMins : 0,
        };
      })
      .filter((a): a is NonNullable<typeof a> => a !== null);
  }, [
    state.alertsEnabled,
    state.schedule,
    state.defaultAlertMinutes,
    state.departure.liveTraffic,
    todayDateKey,
    now,
    dismissedAlertKeys,
  ]);

  const activeAlertSignature = activeAlerts.map((a) => a.alertKey).join('|');
  useEffect(() => {
    if (!activeAlertSignature) return;
    const keys = activeAlertSignature.split('|');
    let hasNew = false;
    for (const k of keys) {
      if (!chimedAlertKeysRef.current.has(k)) {
        chimedAlertKeysRef.current.add(k);
        hasNew = true;
      }
    }
    if (hasNew) {
      playGentleAlertChime();
    }

    // Fire official Browser Notification once per alert when user granted permission
    if (
      browserNotifEnabled &&
      typeof window !== 'undefined' &&
      'Notification' in window &&
      window.Notification.permission === 'granted'
    ) {
      for (const alert of activeAlerts) {
        if (!browserNotifiedKeysRef.current.has(alert.alertKey)) {
          browserNotifiedKeysRef.current.add(alert.alertKey);
          try {
            new window.Notification('Peringatan MorningGlow', {
              body: `${alert.item.title} (${alert.item.time}) dalam ${alert.diffMins} minit.`,
              icon: '/pwa-192x192.png',
              tag: alert.alertKey,
            });
          } catch {
            // Ignore browser Notification runtime restrictions
          }
        }
      }
    }
  }, [activeAlertSignature, activeAlerts, browserNotifEnabled]);

  const currentNavMeta = NAV_ITEMS.find((n) => n.id === activeNav) ?? NAV_ITEMS[0];
  const primaryNavItems = NAV_ITEMS.filter((n) => n.group === 'primary');
  const secondaryNavItems = NAV_ITEMS.filter((n) => n.group === 'secondary');
  const todayUsageCount =
    state.aiUsageDate === getTodayDateKey() ? state.aiUsageCount : 0;

  const currentTimeStr = now
    ? now.toLocaleTimeString(langMeta.bcp47, { hour: '2-digit', minute: '2-digit', hour12: false })
    : '08:00';
  const currentDateStr = now
    ? now.toLocaleDateString(langMeta.bcp47, {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : '';

  const buildSummaryExportPayload = useCallback((): DailySummaryExportPayload => {
    return {
      userName: state.userName,
      dateLabel: `${formatShortDDMM(selectedDate)} (${selectedDate})`,
      weather,
      departure: state.departure,
      recommendedDeparture,
      energy: state.energy,
      schedule: scheduleForSelectedDate,
      familyTasks: state.familyTasks,
      hygieneItems: state.hygieneItems,
      carryItems: state.carryItems,
      familyHomeHub: state.familyHomeHub ?? INITIAL_FAMILY_HOME_HUB,
      motivation: state.motivation,
    };
  }, [
    state.userName,
    selectedDate,
    weather,
    state.departure,
    recommendedDeparture,
    state.energy,
    scheduleForSelectedDate,
    state.familyTasks,
    state.hygieneItems,
    state.carryItems,
    state.familyHomeHub,
    state.motivation,
  ]);

  const handleDownloadSummaryPdf = useCallback(() => {
    downloadDailySummaryPdf(buildSummaryExportPayload());
  }, [buildSummaryExportPayload]);

  const handleDownloadSummaryText = useCallback(() => {
    downloadDailySummaryText(buildSummaryExportPayload());
  }, [buildSummaryExportPayload]);

  const renderSidebarContent = () => (
    <>
      <div className="px-5 pt-6 pb-5 flex flex-col items-center text-center space-y-2.5">
        <div className="w-14 h-14 rounded-full bg-[#FFF8EE] border-2 border-[#FFF8EE] shadow-[0_6px_14px_rgba(59,46,38,0.12)] flex items-center justify-center">
          <span className="font-display text-lg font-bold text-[#EE855E]">
            {(state.userName.trim() || 'SP').slice(0, 2).toUpperCase()}
          </span>
        </div>

        {editingName ? (
          <div className="flex items-center gap-1.5 w-full">
            <input
              type="text"
              value={nameDraft}
              onChange={(e) => setNameDraft(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && saveUserName()}
              placeholder={t.sidebar.namePlaceholder}
              aria-label={t.sidebar.namePlaceholder}
              className="flex-1 min-w-0 px-3 py-1.5 text-sm text-[#3B2E26] bg-[#FFF8EE] border border-[#B2C4BA] rounded-xl focus:outline-none focus:border-[#EE855E]"
            />
            <button
              type="button"
              onClick={saveUserName}
              aria-label={t.dynamic.save}
              className="p-2 rounded-xl bg-[#EE855E] text-white cursor-pointer"
            >
              <Check className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="space-y-0.5">
            <button
              type="button"
              onClick={() => {
                setNameDraft(state.userName);
                setEditingName(true);
              }}
              className="inline-flex items-center gap-1.5 font-display text-base font-bold text-[#3B2E26] hover:text-[#231A14] cursor-pointer"
            >
              <span>
                {state.userName.trim()
                  ? interpolate(t.sidebar.hiName, { name: state.userName.trim() })
                  : t.sidebar.setName}
              </span>
              <Pencil className="w-3.5 h-3.5 text-[#5A6C63]" />
            </button>
            <p className="text-xs text-[#4C5E55]">
              {t.sidebar.planPrefix} {activePlanSpec.name} ({activePlanPriceLabel})
            </p>
          </div>
        )}
      </div>

      {/* Primary Navigation (4 Core Daily Tabs) */}
      <nav className="px-3.5 py-1 space-y-1" aria-label="Primary navigation">
        {primaryNavItems.map((item) => {
          const Icon = item.icon;
          const active = activeNav === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectNav(item.id)}
              className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm font-semibold rounded-2xl transition-all whitespace-nowrap cursor-pointer ${
                active
                  ? 'bg-[#FFF8EE] dark:bg-[#2A231E] text-[#3B2E26] dark:text-[#F6EEE4] shadow-[0_5px_14px_rgba(59,46,38,0.09)]'
                  : 'text-[#34453D] dark:text-[#D5CCC2] hover:bg-[#D7E2DC] dark:hover:bg-[#231D19] hover:text-[#231A14] dark:hover:text-white'
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${item.iconColor}`} />
              <span className="truncate">{t.nav[item.id].label}</span>
            </button>
          );
        })}
      </nav>

      {/* Secondary Tools: Tanya AI + Pelan & Tetapan */}
      <div className="px-3.5 pt-4 mt-3 border-t border-[#B8C9C0] dark:border-[#322B26]">
        <p className="px-4 mb-1.5 text-xs font-semibold text-[#4B5D54] dark:text-[#A9988A] uppercase tracking-wider">
          {t.sidebar.extraTools}
        </p>
        <div className="space-y-1">
          {secondaryNavItems.map((item) => {
            const Icon = item.icon;
            const active = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectNav(item.id)}
                className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm font-semibold rounded-2xl transition-all whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#FFF8EE] dark:bg-[#2A231E] text-[#3B2E26] dark:text-[#F6EEE4] shadow-[0_5px_14px_rgba(59,46,38,0.09)]'
                    : 'text-[#34453D] dark:text-[#D5CCC2] hover:bg-[#D7E2DC] dark:hover:bg-[#231D19] hover:text-[#231A14] dark:hover:text-white'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${item.iconColor}`} />
                <span className="truncate">
                  {item.id === 'penyelidikan' ? 'Tanya AI' : t.nav[item.id].label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom Peach Tactile Plan, Cloud & PWA Install Card */}
      <div className="mt-auto p-4 space-y-2.5">
        <div className="flex justify-center">
          <PWAInstallButton compact />
        </div>
        <div className="rounded-2xl bg-[#F9CEB5] dark:bg-[#2B201A] border border-[#F1BE9E] dark:border-[#4A382E] p-4 text-center space-y-2.5 shadow-[0_6px_16px_rgba(140,86,52,0.1)]">
          <div className="w-9 h-9 mx-auto rounded-xl bg-[#FCE7B8] dark:bg-[#3B2D1B] flex items-center justify-center shadow-[0_2px_6px_rgba(140,86,52,0.12)]">
            {user ? (
              <Cloud className="w-4 h-4 text-[#5C8F83]" />
            ) : (
              <Crown className="w-4 h-4 text-[#D98B2B]" />
            )}
          </div>
          <div className="space-y-0.5">
            <p className="font-display text-sm font-bold text-[#3B2E26] dark:text-[#F6EEE4]">
              {user ? t.sidebar.cloudActive : `${t.sidebar.planPrefix} ${activePlanSpec.name}`}
            </p>
            <p className="text-xs text-[#6B5041] dark:text-[#CBB8A8] font-mono tabular-nums">
              {t.sidebar.quotaToday}: {state.aiUsageCount}/{activePlanSpec.dailyAiLimit}
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleSelectNav('pelan_tetapan')}
            className="w-full py-2 px-3 text-sm font-semibold text-white bg-[#EE855E] hover:bg-[#DF724A] rounded-2xl shadow-[0_4px_10px_rgba(238,133,94,0.35)] transition-colors cursor-pointer whitespace-nowrap"
          >
            {t.sidebar.managePlanProfile}
          </button>
        </div>
      </div>
    </>
  );

  return (
    <I18nProvider language={state.language} onChangeLanguage={handleChangeLanguage}>
      <div
        dir={langMeta.dir}
        className="min-h-screen flex bg-[#FDF7EE] dark:bg-[#171311] text-[#3B2E26] dark:text-[#F6EEE4] transition-colors"
      >
        <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 start-0 bg-[#C9D7CF] dark:bg-[#1E1916] border-e border-[#B9C9C0] dark:border-[#322B26] z-30 overflow-y-auto">
          {renderSidebarContent()}
        </aside>

        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div
              className="fixed inset-0 bg-[#3B2E26]/35 backdrop-blur-[1px]"
              onClick={() => setMobileMenuOpen(false)}
            />
            <aside className="relative w-68 max-w-[84vw] bg-[#C9D7CF] dark:bg-[#1E1916] h-full border-e border-[#B9C9C0] dark:border-[#322B26] flex flex-col z-10 overflow-y-auto">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close menu"
                className="absolute top-4 end-4 p-1.5 text-[#3C4D44] dark:text-[#D5CCC2] hover:text-[#231A14] dark:hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
              {renderSidebarContent()}
            </aside>
          </div>
        )}

        <div className="flex-1 lg:ps-64 flex flex-col min-w-0">
          {/* Clean Single-Row Top Bar with Breadcrumb, Quick Theme Toggle, Language & Primary Action */}
          <header className="sticky top-0 z-20 h-16 bg-[#FDF7EE]/92 dark:bg-[#171311]/92 backdrop-blur-xs border-b border-[#EFE3D1] dark:border-[#322B26] px-4 sm:px-8 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
                className="lg:hidden p-1.5 -ms-1.5 text-[#5D4D42] dark:text-[#D5CCC2] hover:text-[#3B2E26] dark:hover:text-white cursor-pointer"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="flex items-center gap-1.5 sm:gap-2 text-sm min-w-0 flex-1 overflow-hidden">
                <span className="font-display font-bold text-[#3B2E26] dark:text-[#F6EEE4] lg:hidden truncate">
                  Morning Glow
                </span>
                <span className="hidden sm:inline text-[#D4C4B0] dark:text-[#5E5248] lg:hidden shrink-0">/</span>
                <span className="hidden lg:inline font-display font-bold text-[#3B2E26] dark:text-[#F6EEE4] text-base whitespace-nowrap">
                  Morning Glow
                </span>
                <span className="hidden lg:inline text-[#D4C4B0] dark:text-[#5E5248]">/</span>
                <span className="hidden sm:inline font-medium text-[#5A4B40] dark:text-[#C5B6A8] truncate">
                  {t.nav[currentNavMeta.id].breadcrumb}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
              <button
                type="button"
                onClick={handleCycleThemeQuick}
                title={`Tema: ${themeMode === 'auto' ? 'Auto Siang/Malam' : themeMode === 'dark' ? 'Gelap' : 'Cerah'}`}
                aria-label="Tukar tema cerah atau gelap"
                className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-[#FFF9F1] dark:bg-[#231D19] hover:bg-white dark:hover:bg-[#2D2520] border border-[#E5D6C3] dark:border-[#3A3029] text-[#5A4B40] dark:text-[#E7D9CB] cursor-pointer transition-colors"
              >
                {themeMode === 'dark' ? (
                  <Moon className="w-4 h-4 text-[#EE855E]" />
                ) : themeMode === 'light' ? (
                  <Sun className="w-4 h-4 text-[#D69B3A]" />
                ) : (
                  <Monitor className="w-4 h-4 text-[#5C8F83]" />
                )}
              </button>

              <div className="relative flex items-center">
                <Globe className="w-4 h-4 text-[#5C8F83] absolute start-2.5 pointer-events-none" />
                <label htmlFor="global-lang-select" className="sr-only">
                  {t.sidebar.globalLangLabel}
                </label>
                <select
                  id="global-lang-select"
                  value={state.language}
                  onChange={(e) => handleChangeLanguage(e.target.value as AppLanguage)}
                  aria-label={t.sidebar.globalLangLabel}
                  className="ps-8 pe-3 py-1.5 text-xs sm:text-sm font-semibold text-[#3B2E26] dark:text-[#F6EEE4] bg-[#FFF9F1] dark:bg-[#231D19] hover:bg-white dark:hover:bg-[#2D2520] border border-[#E5D6C3] dark:border-[#3A3029] rounded-2xl shadow-[0_2px_6px_rgba(92,70,50,0.05)] focus:outline-none focus:border-[#6FA69A] cursor-pointer max-w-[125px] sm:max-w-[165px] truncate"
                >
                  {GLOBAL_LANGUAGES.map((lang) => (
                    <option key={lang.code} value={lang.code}>
                      {lang.nativeName}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={() => setQuickAddOpen(true)}
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#3B2E26] dark:text-[#F6EEE4] bg-[#FFF9F1] dark:bg-[#231D19] hover:bg-white dark:hover:bg-[#2D2520] border border-[#E5D6C3] dark:border-[#3A3029] rounded-2xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4 text-[#EE855E]" />
                <span>Pantas</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  void handleReplanSchedule(
                    'Optimize today schedule based on top priorities, live traffic, and user energy profile.'
                  )
                }
                disabled={replanning}
                className="inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#EE855E] hover:bg-[#DF724A] rounded-2xl shadow-[0_4px_12px_rgba(238,133,94,0.3)] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
              >
                {replanning ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <RefreshCw className="w-4 h-4" />
                )}
                <span className="hidden sm:inline">{t.sidebar.aiScheduleBtn}</span>
                <span className="sm:hidden">AI</span>
              </button>
            </div>
          </header>

          <main className="flex-1 w-full max-w-[1160px] mx-auto px-4 sm:px-7 py-6 pb-24 lg:pb-10">
            {/* Live Important-Activity Alert Banner (in-app, dismissible, ON/OFF toggleable) */}
            {activeAlerts.length > 0 && (
              <div className="mb-5 rounded-3xl border border-[#E5B85B] bg-[#FFF4D6] p-4 sm:p-5 shadow-[0_6px_18px_rgba(180,115,28,0.14)] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-[#7A4B0E] font-display font-bold text-sm sm:text-base">
                    <BellRing className="w-5 h-5 text-[#D07A18] animate-bounce shrink-0" />
                    <span>{t.scheduleView.alertBannerTitle}</span>
                  </div>
                  <button
                    type="button"
                    onClick={toggleAlertsEnabled}
                    className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold text-[#7A4B0E] bg-white/80 hover:bg-white border border-[#E6C57A] rounded-full cursor-pointer"
                  >
                    <BellOff className="w-3.5 h-3.5" />
                    <span>{t.scheduleView.alertMasterOff}</span>
                  </button>
                </div>

                <div className="space-y-2">
                  {activeAlerts.map((alert) => (
                    <div
                      key={alert.alertKey}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl bg-white/90 border border-[#F0D79E]"
                    >
                      <div className="space-y-0.5 min-w-0">
                        <p className="text-sm font-semibold text-[#3B2E26]">
                          {interpolate(t.scheduleView.alertBannerBody, {
                            title: alert.item.title,
                            time: alert.item.time,
                            mins: alert.diffMins,
                          })}
                        </p>
                        {alert.liveTravelMins > 0 && (
                          <p className="inline-flex items-center gap-1 text-xs text-[#2E5469] font-medium">
                            <Navigation className="w-3 h-3 text-[#4A7094]" />
                            <span>
                              +{alert.liveTravelMins} min (Peta Live)
                            </span>
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setDismissedAlertKeys((prev) => ({ ...prev, [alert.alertKey]: true }))
                        }
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#6B4A14] bg-[#FCE7B8] hover:bg-[#F5D68E] rounded-xl cursor-pointer shrink-0 self-start sm:self-center"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>{t.scheduleView.alertDismiss}</span>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <AnimatePresence mode="wait">
              <motion.div
                key={activeNav}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              >
                {activeNav === 'ringkasan' && (
                  <SectionErrorBoundary sectionName="Paparan Pagi" resetKey={activeNav}>
                    <MorningOverview
                    userName={state.userName}
                    currentTimeStr={currentTimeStr}
                    currentDateStr={currentDateStr}
                    weather={weather}
                    weatherLoading={weatherLoading}
                    weatherError={weatherError}
                    locationDetecting={locationDetecting}
                    selectedCity={selectedCity}
                    liveLocationActive={liveLocationActive}
                    liveLocationUpdatedAt={liveLocationUpdatedAt}
                    liveLocationError={liveLocationError}
                    onToggleLiveLocation={handleToggleLiveLocation}
                    schedule={scheduleForSelectedDate}
                    selectedDate={selectedDate}
                    todayDateKey={todayDateKey}
                    dateActivityCounts={dateActivityCounts}
                    onSelectDate={(dKey) => {
                      setSelectedDate(dKey);
                      setAudioBriefing(null);
                      setAudioError(null);
                    }}
                    onToggleSchedule={toggleSchedule}
                    onReplanSchedule={handleReplanSchedule}
                    replanning={replanning}
                    replanSummary={replanSummary}
                    replanError={replanError}
                    autoDynamicSchedule={state.autoDynamicSchedule}
                    onToggleAutoDynamic={toggleAutoDynamicSchedule}
                    lastDynamicUpdate={lastDynamicUpdate}
                    canUndoDynamic={Boolean(previousScheduleSnapshot)}
                    onUndoDynamic={undoDynamicSchedule}
                    highlightedScheduleIds={highlightedScheduleIds}
                    alertsEnabled={state.alertsEnabled}
                    defaultAlertMinutes={state.defaultAlertMinutes}
                    onToggleAlertsEnabled={toggleAlertsEnabled}
                    onChangeDefaultAlertMinutes={setDefaultAlertMinutes}
                    onToggleItemReminder={toggleItemReminder}
                    onSyncFromLiveMap={handleSyncScheduleFromLiveMap}
                    onQuickAddSchedule={addSchedule}
                    carryItems={state.carryItems}
                    onToggleCarry={toggleCarry}
                    onAddCarry={addCarry}
                    onRemoveCarry={removeCarry}
                    hygieneItems={state.hygieneItems}
                    familyTasks={state.familyTasks}
                    energy={state.energy}
                    outfitSuggestion={state.outfitSuggestion}
                    breakfastOptions={state.breakfastOptions}
                    motivation={state.motivation}
                    onUpdateGoal={(goal) =>
                      setState((prev) => ({
                        ...prev,
                        motivation: { ...prev.motivation, goal },
                      }))
                    }
                    onRefreshMotivation={handleRefreshMotivation}
                    motivationLoading={motivationLoading}
                    departure={state.departure}
                    recommendedDeparture={recommendedDeparture}
                    audioBriefing={audioBriefing}
                    audioLoading={audioLoading}
                    audioError={audioError}
                    onGenerateAudioBriefing={handleGenerateAudioBriefing}
                    scheduleForToday={scheduleForToday}
                    weeklyMetrics={state.weeklyMetrics || []}
                    browserNotifEnabled={browserNotifEnabled}
                    onRequestBrowserNotifications={handleRequestBrowserNotifications}
                    onAskQuickAi={handleAskQuickAi}
                    familyHomeHub={state.familyHomeHub ?? INITIAL_FAMILY_HOME_HUB}
                    onAddQuickMemory={handleAddQuickMemory}
                    onOpenEnergySettings={() => setEnergyModalOpen(true)}
                    onUpdateEnergy={(partial) => updateEnergy(partial)}
                    onOpenQuickAdd={() => setQuickAddOpen(true)}
                    onDownloadSummaryPdf={handleDownloadSummaryPdf}
                    onDownloadSummaryText={handleDownloadSummaryText}
                    onNavigate={handleSelectNav}
                    />
                  </SectionErrorBoundary>
                )}

                {activeNav === 'jadual' && (
                  <SectionErrorBoundary sectionName="Jadual & Kalendar" resetKey={activeNav}>
                    <ScheduleEnergyView
                    schedule={scheduleForSelectedDate}
                    selectedDate={selectedDate}
                    todayDateKey={todayDateKey}
                    dateActivityCounts={dateActivityCounts}
                    onSelectDate={setSelectedDate}
                    energy={state.energy}
                    onUpdateEnergy={updateEnergy}
                    onOpenEnergySettings={() => setEnergyModalOpen(true)}
                    onDownloadSummaryPdf={handleDownloadSummaryPdf}
                    onDownloadSummaryText={handleDownloadSummaryText}
                    onApplyRoutinePreset={handleApplyRoutinePreset}
                    onAddSchedule={addSchedule}
                    onUpdateScheduleItem={updateScheduleItem}
                    onToggleSchedule={toggleSchedule}
                    onDeleteSchedule={deleteSchedule}
                    autoDynamicSchedule={state.autoDynamicSchedule}
                    onToggleAutoDynamic={toggleAutoDynamicSchedule}
                    lastDynamicUpdate={lastDynamicUpdate}
                    canUndoDynamic={Boolean(previousScheduleSnapshot)}
                    onUndoDynamic={undoDynamicSchedule}
                    highlightedScheduleIds={highlightedScheduleIds}
                    alertsEnabled={state.alertsEnabled}
                    defaultAlertMinutes={state.defaultAlertMinutes}
                    onToggleAlertsEnabled={toggleAlertsEnabled}
                    onChangeDefaultAlertMinutes={setDefaultAlertMinutes}
                    onToggleItemReminder={toggleItemReminder}
                    departure={state.departure}
                    recommendedDeparture={recommendedDeparture}
                    onSyncFromLiveMap={handleSyncScheduleFromLiveMap}
                    onOpenLiveMap={() => setActiveNav('persediaan')}
                    onRebalanceNow={rebalanceScheduleNow}
                    onOptimizeByEnergy={() =>
                      handleReplanSchedule(
                        'Reorder all daily tasks so high-priority and high-energy activities fit the user peak energy blocks.'
                      )
                    }
                    optimizing={replanning}
                    optimizeSummary={replanSummary}
                    onComputeWakeUpAI={handleComputeWakeUpAI}
                    wakeLoading={wakeLoading}
                    aiError={aiError}
                    calendarConnected={Boolean(calendarToken)}
                    onSignInGoogle={handleSignInGoogle}
                    onImportCalendar={handleImportCalendar}
                    onExportCalendarConfirmed={handleExportCalendarConfirmed}
                    calendarLoading={calendarLoading}
                    calendarEvents={calendarEvents}
                    calendarNotice={calendarNotice}
                    onVoiceAddSchedule={handleVoiceAddSchedule}
                    voiceAdding={voiceAdding}
                    onAnalyzeActivityMeta={handleAnalyzeActivityMeta}
                    />
                  </SectionErrorBoundary>
                )}

                {activeNav === 'persediaan' && (
                  <SectionErrorBoundary sectionName="Trafik & Persediaan" resetKey={activeNav}>
                    <PrepAdvisorView
                    weather={weather}
                    locationDetecting={locationDetecting}
                    liveLocationActive={liveLocationActive}
                    liveLocationUpdatedAt={liveLocationUpdatedAt}
                    liveLocationError={liveLocationError}
                    onToggleLiveLocation={handleToggleLiveLocation}
                    originCoords={
                      detectedOriginCoords
                        ? { lat: detectedOriginCoords.lat, lon: detectedOriginCoords.lon }
                        : null
                    }
                    pinnedDestCoords={pinnedDestCoords}
                    pinningDestination={pinningDestination}
                    onSelectDestinationOnMap={handleSelectDestinationOnMap}
                    outfitActivity={state.outfitActivity}
                    onChangeOutfitActivity={(val) =>
                      setState((prev) => ({ ...prev, outfitActivity: val }))
                    }
                    outfitSuggestion={state.outfitSuggestion}
                    onGenerateOutfit={handleGenerateOutfit}
                    outfitLoading={outfitLoading}
                    breakfastBudgetRM={state.breakfastBudgetRM}
                    onChangeBudget={(val) =>
                      setState((prev) => ({ ...prev, breakfastBudgetRM: val }))
                    }
                    breakfastIngredients={state.breakfastIngredients}
                    onChangeIngredients={(val) =>
                      setState((prev) => ({ ...prev, breakfastIngredients: val }))
                    }
                    breakfastStyle={state.breakfastStyle}
                    onChangeStyle={(val) =>
                      setState((prev) => ({ ...prev, breakfastStyle: val }))
                    }
                    breakfastOptions={state.breakfastOptions}
                    onGenerateBreakfast={handleGenerateBreakfast}
                    breakfastLoading={breakfastLoading}
                    nearbyEateries={nearbyEateries}
                    nearbyEateriesLoading={nearbyEateriesLoading}
                    nearbyEateriesError={nearbyEateriesError}
                    nearbyRadiusMeters={nearbyRadiusMeters}
                    onFetchNearbyEateries={handleFetchNearbyEateries}
                    onSelectEateryAsDestination={handleSelectEateryAsDestination}
                    ingredientPhotoAnalysis={ingredientPhotoAnalysis}
                    ingredientPhotoLoading={ingredientPhotoLoading}
                    ingredientPhotoError={ingredientPhotoError}
                    onAnalyzeIngredientsPhoto={handleAnalyzeIngredientsPhoto}
                    onClearIngredientPhoto={handleClearIngredientPhoto}
                    language={state.language}
                    departure={state.departure}
                    onUpdateDeparture={updateDeparture}
                    onCheckLiveTraffic={(override) => handleCheckLiveTraffic(override)}
                    trafficLoading={trafficLoading}
                    onApplyTrafficToSchedule={() =>
                      handleReplanSchedule(
                        `Align morning schedule with live traffic to ${state.departure.destination}: travel time ${effectiveTravelMinutes} minutes, recommended departure ${recommendedDeparture}.`
                      )
                    }
                    replanning={replanning}
                    recommendedDeparture={recommendedDeparture}
                    effectiveTravelMinutes={effectiveTravelMinutes}
                    rainDelayAdded={rainDelayAdded}
                    carryItems={state.carryItems}
                    aiError={aiError}
                    />
                  </SectionErrorBoundary>
                )}

                {activeNav === 'rutin_keluarga' && (
                  <SectionErrorBoundary sectionName="Diri & Keluarga" resetKey={activeNav}>
                    <HygieneFamilyView
                    hygieneItems={state.hygieneItems}
                    onToggleHygiene={toggleHygiene}
                    onAddHygiene={addHygiene}
                    onDeleteHygiene={deleteHygiene}
                    familyTasks={state.familyTasks}
                    onToggleFamilyTask={toggleFamilyTask}
                    onAddFamilyTask={addFamilyTask}
                    onDeleteFamilyTask={deleteFamilyTask}
                    onResolveFamilyAI={handleResolveFamilyAI}
                    resolvingFamily={resolvingFamily}
                    familySummary={familySummary}
                    aiError={aiError}
                    user={user}
                    onSignInGoogle={handleSignInGoogle}
                    familyRoomId={state.familyRoomId}
                    familyRoomName={state.familyRoomName}
                    familyMemberCount={familyMemberCount}
                    familySyncLoading={familySyncLoading}
                    familySyncMessage={familySyncMessage}
                    onCreateFamilyRoom={handleCreateFamilyRoom}
                    onJoinFamilyRoom={handleJoinFamilyRoom}
                    familyHomeHub={state.familyHomeHub ?? INITIAL_FAMILY_HOME_HUB}
                    planTier={state.planTier}
                    language={state.language}
                    onUpdateFamilyHomeHub={handleUpdateFamilyHomeHub}
                    onTrackAiCall={trackAiCall}
                    onNavigatePlan={() => handleSelectNav('pelan_tetapan')}
                    onOpenQuickAdd={() => setQuickAddOpen(true)}
                    onDownloadSummaryPdf={handleDownloadSummaryPdf}
                    onDownloadSummaryText={handleDownloadSummaryText}
                    />
                  </SectionErrorBoundary>
                )}

                {activeNav === 'pelan_tetapan' && (
                  <SectionErrorBoundary sectionName="Pelan & Tetapan" resetKey={activeNav}>
                    <SubscriptionSetupView
                    state={state}
                    user={user}
                    calendarConnected={Boolean(calendarToken)}
                    authLoading={authLoading}
                    cloudSyncStatus={cloudSyncStatus}
                    cloudSyncMessage={cloudSyncMessage}
                    locationDetecting={locationDetecting}
                    themeMode={themeMode}
                    browserNotifPermission={browserNotifPermission}
                    browserNotifEnabled={browserNotifEnabled}
                    onChangeThemeMode={handleChangeThemeMode}
                    onToggleBrowserNotifications={handleRequestBrowserNotifications}
                    onOpenOnboarding={() => setOnboardingOpen(true)}
                    onNavigateSection={handleSelectNav}
                    onDetectCurrentLocation={() => startLiveGpsTracking(true, false)}
                    onSignInGoogle={handleSignInGoogle}
                    onSignOutGoogle={handleSignOutGoogle}
                    onSelectPlan={handleSelectPlan}
                    onUpdateCustomPlanPrices={handleUpdateCustomPlanPrices}
                    onChangeLanguage={handleChangeLanguage}
                    onSaveProfileData={handleSaveProfileData}
                    onManualCloudSave={() => saveWorkspaceToCloud(state, false)}
                    onResetWorkspace={handleResetWorkspace}
                    onLoadDemoSample={handleLoadDemoSample}
                    paymentBanner={paymentBanner}
                    onDismissPaymentBanner={() => setPaymentBanner(null)}
                    />
                  </SectionErrorBoundary>
                )}

                {activeNav === 'rangka_kerja' && (
                  <SectionErrorBoundary sectionName="Pelan Kerja" resetKey={activeNav}>
                    <WorkflowBlueprintView onNavigate={handleSelectNav} />
                  </SectionErrorBoundary>
                )}

                {activeNav === 'penyelidikan' && (
                  <SectionErrorBoundary sectionName="Tanya & Penyelidikan AI" resetKey={activeNav}>
                    <DeepResearchView
                      language={state.language}
                      history={state.researchHistory}
                      initialPrompt={pendingResearchPrompt ?? undefined}
                      onConsumeInitialPrompt={() => setPendingResearchPrompt(null)}
                      onTrackAiCall={trackAiCall}
                      onSaveRecord={saveResearchRecord}
                      onUpdateRecord={updateResearchRecord}
                      onDeleteRecord={deleteResearchRecord}
                    />
                  </SectionErrorBoundary>
                )}
              </motion.div>
            </AnimatePresence>

            {/* Paid Google Ads Banner — rendered ONLY on Biasa (percuma) plan (8 slots/day); 100% hidden on Pro & Keluarga */}
            <GoogleAdBanner
              planTier={state.planTier}
              proPriceRM={activePlanPrices.peribadi}
              annualProPriceRM={activePlanPrices.peribadiAnnual}
              dailyAdIndex={dailyAdCount}
              dailyAdLimit={activePlanPrices.freeDailyAds}
              onUpgradeClick={() => handleSelectNav('pelan_tetapan')}
            />
          </main>
        </div>

        {/* Fixed Mobile Bottom Navigation Bar with Center Quick-Add Button */}
        <nav
          aria-label="Mobile navigation"
          className="lg:hidden fixed bottom-0 inset-x-0 z-40 h-16 bg-[#FFF9F1]/96 dark:bg-[#1E1916]/96 backdrop-blur-md border-t border-[#EFE3D1] dark:border-[#322B26] px-2 flex items-center justify-around shadow-[0_-4px_16px_rgba(59,46,38,0.08)]"
        >
          {(['ringkasan', 'jadual'] as NavSection[]).map((tabId) => {
            const meta = NAV_ITEMS.find((n) => n.id === tabId)!;
            const Icon = meta.icon;
            const active = activeNav === tabId;
            return (
              <button
                key={tabId}
                type="button"
                onClick={() => handleSelectNav(tabId)}
                className={`flex flex-col items-center justify-center min-w-[58px] min-h-[44px] px-2 py-1 rounded-2xl transition-colors cursor-pointer ${
                  active
                    ? 'text-[#EE855E] bg-[#FAD7C7]/35 dark:bg-[#33251D]'
                    : 'text-[#6B5A4E] dark:text-[#B9A99B]'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[11px] font-semibold mt-0.5 leading-none">
                  {meta.shortLabel}
                </span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setQuickAddOpen(true)}
            aria-label="Tambah Pantas"
            className="flex items-center justify-center w-12 h-12 -mt-4 rounded-2xl bg-[#EE855E] hover:bg-[#DF724A] text-white shadow-[0_6px_16px_rgba(238,133,94,0.42)] transition-transform active:scale-95 cursor-pointer"
          >
            <Plus className="w-6 h-6" />
          </button>

          {(['rutin_keluarga', 'persediaan'] as NavSection[]).map((tabId) => {
            const meta = NAV_ITEMS.find((n) => n.id === tabId)!;
            const Icon = meta.icon;
            const active = activeNav === tabId;
            return (
              <button
                key={tabId}
                type="button"
                onClick={() => handleSelectNav(tabId)}
                className={`flex flex-col items-center justify-center min-w-[58px] min-h-[44px] px-2 py-1 rounded-2xl transition-colors cursor-pointer ${
                  active
                    ? 'text-[#EE855E] bg-[#FAD7C7]/35 dark:bg-[#33251D]'
                    : 'text-[#6B5A4E] dark:text-[#B9A99B]'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[11px] font-semibold mt-0.5 leading-none">
                  {meta.shortLabel}
                </span>
              </button>
            );
          })}
        </nav>

        <OfflineIndicator
          onRetryOnline={() => {
            if (detectedOriginCoords) {
              void fetchWeather(
                detectedOriginCoords.lat,
                detectedOriginCoords.lon,
                detectedOriginCoords.label,
                true
              );
            } else {
              void startLiveGpsTracking(false, true);
            }
            if (user && user.emailVerified) {
              void saveWorkspaceToCloud(state, true);
            }
          }}
        />

        <OnboardingWizard
          open={onboardingOpen}
          initialName={state.userName}
          initialLanguage={state.language}
          initialBedTime={state.energy.bedTime}
          initialFirstCommitment={state.energy.firstCommitment}
          initialPlanTier={state.planTier}
          browserNotifPermission={browserNotifPermission}
          onRequestBrowserNotifications={handleRequestBrowserNotifications}
          onComplete={handleCompleteOnboarding}
          onDismiss={handleDismissOnboarding}
        />

        {energyModalOpen && (
          <EnergyProfileSettingsModal
            key={`${state.energy.bedTime}-${state.energy.recommendedWake}-${state.energy.peakStart || ''}-${state.energy.peakEnd || ''}`}
            open={energyModalOpen}
            energy={state.energy}
            hasScheduleTasks={scheduleForSelectedDate.length >= 2}
            onClose={() => setEnergyModalOpen(false)}
            onSaveEnergy={updateEnergy}
          />
        )}

        <QuickAddDrawer
          open={quickAddOpen}
          selectedDate={selectedDate}
          defaultAlertMinutes={state.defaultAlertMinutes}
          onClose={() => setQuickAddOpen(false)}
          onAddSchedule={addSchedule}
          onAddFamilyTask={addFamilyTask}
          onAddCarry={addCarry}
          onAddShoppingItem={handleQuickAddShoppingItem}
        />
      </div>
    </I18nProvider>
  );
}
