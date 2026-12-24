'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import {
  AlertTriangle,
  BookOpen,
  CalendarHeart,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Compass,
  Crown,
  Heart,
  ImagePlus,
  ListChecks,
  Loader2,
  MonitorSmartphone,
  Plus,
  ShoppingCart,
  Sparkles,
  SprayCan,
  Trash2,
  Wrench,
  X,
} from 'lucide-react';
import { FAMILY_HOME_MODULES, INITIAL_FAMILY_HOME_HUB } from '@/lib/defaults';
import { safeFetchJson } from '@/lib/safeFetch';
import VoiceInputButton from './VoiceInputButton';
import type {
  AppLanguage,
  FamilyEventItem,
  FamilyHomeHubState,
  FamilyMemoryEntry,
  HouseholdChoreItem,
  PlanTier,
} from '@/lib/types';

interface FamilyHomeSuiteProps {
  hub: FamilyHomeHubState;
  planTier: PlanTier;
  language: AppLanguage;
  onUpdateHub: (updater: (prev: FamilyHomeHubState) => FamilyHomeHubState) => void;
  onTrackAiCall: () => void;
  onNavigatePlan: () => void;
}

type SuiteCategory = 'anak' | 'rumah' | 'majlis' | 'memori';

function compressImageToDataUrl(
  file: File,
  maxDimension: number,
  quality: number
): Promise<{ dataUrl: string; base64: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca fail gambar.'));
    reader.onload = () => {
      const img = new window.Image();
      img.onerror = () => reject(new Error('Fail bukan gambar yang sah.'));
      img.onload = () => {
        const ratio = Math.min(1, maxDimension / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * ratio));
        const height = Math.max(1, Math.round(img.height * ratio));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Kanvas pelayar tidak tersedia.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        const base64 = dataUrl.split(',')[1] || '';
        resolve({ dataUrl, base64, mimeType: 'image/jpeg' });
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

export default function FamilyHomeSuite({
  hub,
  planTier,
  language,
  onUpdateHub,
  onTrackAiCall,
  onNavigatePlan,
}: FamilyHomeSuiteProps) {
  const safeHub = hub || INITIAL_FAMILY_HOME_HUB;
  const [activeCat, setActiveCat] = useState<SuiteCategory>('anak');
  const [activeAnakMod, setActiveAnakMod] = useState<'belajar' | 'aktiviti' | 'skrin' | 'semua'>('belajar');
  const [activeRumahMod, setActiveRumahMod] = useState<'tugasan' | 'belibelah' | 'baiki' | 'kemas' | 'semua'>('tugasan');
  const [showAllModules, setShowAllModules] = useState(false);
  const [suiteError, setSuiteError] = useState<string | null>(null);
  const [suiteNotice, setSuiteNotice] = useState<string | null>(null);

  // 1. Children's Learning Assistant
  const [learnChild, setLearnChild] = useState('Aisyah');
  const [learnAge, setLearnAge] = useState('8');
  const [learnSubject, setLearnSubject] = useState('Matematik (Darab & Bahagi)');
  const [learnLevel, setLearnLevel] = useState('Sederhana');
  const [loadingLearn, setLoadingLearn] = useState(false);
  const [revealedAnswers, setRevealedAnswers] = useState<Record<number, boolean>>({});
  const [revealedHints, setRevealedHints] = useState<Record<number, boolean>>({});

  // 2. AI Parenting Activity Planner
  const [actAges, setActAges] = useState('6 & 9 tahun');
  const [actDuration, setActDuration] = useState('1 - 2 jam');
  const [actBudget, setActBudget] = useState('30');
  const [actSetting, setActSetting] = useState('Dalam rumah & taman');
  const [loadingAct, setLoadingAct] = useState(false);

  // 3. Children's Screen Time Coach
  const [scrChild, setScrChild] = useState('Adam');
  const [scrAge, setScrAge] = useState('9');
  const [scrHabit, setScrHabit] = useState('Menonton video dan bermain permainan selepas sekolah');
  const [loadingScreen, setLoadingScreen] = useState(false);

  // 4. Household Chore Manager
  const [choreTitle, setChoreTitle] = useState('');
  const [choreAssignee, setChoreAssignee] = useState('Ayah');
  const [choreFreq, setChoreFreq] = useState<HouseholdChoreItem['frequency']>('harian');
  const [choreMembersInput, setChoreMembersInput] = useState('Ayah, Ibu, Kakak, Adik');
  const [loadingChores, setLoadingChores] = useState(false);

  // 5. Family Shopping Coordinator
  const [shopName, setShopName] = useState('');
  const [shopQty, setShopQty] = useState('1 pek');
  const [shopBy, setShopBy] = useState('Ibu');
  const [loadingShopMerge, setLoadingShopMerge] = useState(false);

  // 6. Home Cleaning Planner
  const [cleanHomeType, setCleanHomeType] = useState('Rumah teres 3 bilik');
  const [cleanMembers, setCleanMembers] = useState('Ayah, Ibu, Anak-anak');
  const [cleanRoom, setCleanRoom] = useState('Dapur');
  const [cleanTaskInput, setCleanTaskInput] = useState('');
  const [loadingClean, setLoadingClean] = useState(false);

  // 7. Home Repair Assistant (Text + Photo)
  const [repairDesc, setRepairDesc] = useState('');
  const [repairPhotoPreview, setRepairPhotoPreview] = useState<string | null>(null);
  const [repairPhotoBase64, setRepairPhotoBase64] = useState<string>('');
  const [repairPhotoMime, setRepairPhotoMime] = useState<string>('image/jpeg');
  const [loadingRepair, setLoadingRepair] = useState(false);
  const repairFileRef = useRef<HTMLInputElement | null>(null);
  const repairCameraRef = useRef<HTMLInputElement | null>(null);

  // 8. Family Event Planner
  const [eventTitle, setEventTitle] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [eventGuests, setEventGuests] = useState('25');
  const [eventBudget, setEventBudget] = useState('400');
  const [eventNotes, setEventNotes] = useState('');
  const [loadingEvent, setLoadingEvent] = useState(false);

  // 9. Family Memory Vault
  const [memTitle, setMemTitle] = useState('');
  const [memDate, setMemDate] = useState('');
  useEffect(() => {
    const timer = setTimeout(() => {
      setMemDate((prev) => prev || new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kuala_Lumpur' }));
    }, 0);
    return () => clearTimeout(timer);
  }, []);
  const [memStory, setMemStory] = useState('');
  const [memTags, setMemTags] = useState('Percutian, Keluarga');
  const [memPhotoUrl, setMemPhotoUrl] = useState<string>('');
  const [memFilterTag, setMemFilterTag] = useState<string>('semua');
  const memFileRef = useRef<HTMLInputElement | null>(null);
  const memCameraRef = useRef<HTMLInputElement | null>(null);

  const callFamilyAi = async (payload: Record<string, unknown>) => {
    setSuiteError(null);
    setSuiteNotice(null);
    const result = await safeFetchJson<Record<string, any>>(
      '/api/family-home-ai',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...payload, language }),
      },
      35000
    );
    if (!result.ok || !result.data) {
      throw new Error(result.error || 'Permintaan AI keluarga gagal. Sila cuba semula.');
    }
    onTrackAiCall();
    return result.data;
  };

  // Handlers
  const handleGenerateLearning = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoadingLearn(true);
    try {
      const data = await callFamilyAi({
        action: 'child_learning',
        childName: learnChild,
        ageYears: Math.max(3, Math.min(17, Number(learnAge) || 8)),
        subject: learnSubject,
        level: learnLevel,
      });
      setRevealedAnswers({});
      setRevealedHints({});
      onUpdateHub((prev) => ({ ...prev, lastLearningPlan: data.plan }));
      setSuiteNotice(`Latihan pembelajaran untuk ${learnChild} berjaya dijana.`);
    } catch (err) {
      setSuiteError(err instanceof Error ? err.message : 'Gagal menjana latihan.');
    } finally {
      setLoadingLearn(false);
    }
  };

  const handleGenerateActivities = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoadingAct(true);
    try {
      const data = await callFamilyAi({
        action: 'parenting_activities',
        ages: actAges,
        duration: actDuration,
        budgetRM: Math.max(0, Number(actBudget) || 0),
        setting: actSetting,
      });
      onUpdateHub((prev) => ({ ...prev, lastParentingIdeas: data.ideas || [] }));
      setSuiteNotice('3 cadangan aktiviti keluarga baharu telah disusun.');
    } catch (err) {
      setSuiteError(err instanceof Error ? err.message : 'Gagal menjana aktiviti.');
    } finally {
      setLoadingAct(false);
    }
  };

  const handleGenerateScreenCoach = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoadingScreen(true);
    try {
      const data = await callFamilyAi({
        action: 'screen_time_coach',
        childName: scrChild,
        ageYears: Math.max(2, Math.min(17, Number(scrAge) || 9)),
        currentHabit: scrHabit,
      });
      if (data.rule) {
        onUpdateHub((prev) => ({
          ...prev,
          screenRules: [data.rule, ...prev.screenRules],
        }));
        setSuiteNotice(`Rutin penggunaan skrin untuk ${scrChild} berjaya disimpan.`);
      }
    } catch (err) {
      setSuiteError(err instanceof Error ? err.message : 'Gagal menjana rutin skrin.');
    } finally {
      setLoadingScreen(false);
    }
  };

  const handleAddChore = (e: React.FormEvent) => {
    e.preventDefault();
    if (!choreTitle.trim()) return;
    const item: HouseholdChoreItem = {
      id: `chr-${Date.now()}`,
      title: choreTitle.trim(),
      assignee: choreAssignee.trim() || 'Ayah',
      frequency: choreFreq,
      effortPoints: 2,
      done: false,
    };
    onUpdateHub((prev) => ({ ...prev, chores: [...prev.chores, item] }));
    setChoreTitle('');
  };

  const handleDistributeChoresAI = async () => {
    setLoadingChores(true);
    try {
      const data = await callFamilyAi({
        action: 'chore_distribute',
        members: choreMembersInput,
        chores: safeHub.chores,
      });
      onUpdateHub((prev) => ({ ...prev, chores: data.chores || prev.chores }));
      setSuiteNotice(data.summary || 'Kerja rumah telah diagihkan secara adil.');
    } catch (err) {
      setSuiteError(err instanceof Error ? err.message : 'Gagal mengagih kerja rumah.');
    } finally {
      setLoadingChores(false);
    }
  };

  const handleAddShopping = (e: React.FormEvent) => {
    e.preventDefault();
    if (!shopName.trim()) return;
    onUpdateHub((prev) => ({
      ...prev,
      shopping: [
        ...prev.shopping,
        {
          id: `shp-${Date.now()}`,
          name: shopName.trim(),
          quantity: shopQty.trim() || '1',
          category: 'Umum',
          requestedBy: shopBy.trim() || 'Keluarga',
          bought: false,
        },
      ],
    }));
    setShopName('');
  };

  const handleMergeShoppingAI = async () => {
    if (safeHub.shopping.length === 0) return;
    setLoadingShopMerge(true);
    try {
      const data = await callFamilyAi({
        action: 'shopping_merge',
        items: safeHub.shopping,
      });
      onUpdateHub((prev) => ({ ...prev, shopping: data.items || prev.shopping }));
      setSuiteNotice(
        data.summary ||
          `Senarai digabungkan (${data.duplicatesRemoved || 0} item bertindih dibuang).`
      );
    } catch (err) {
      setSuiteError(err instanceof Error ? err.message : 'Gagal menggabungkan senarai.');
    } finally {
      setLoadingShopMerge(false);
    }
  };

  const handleGenerateCleaningAI = async () => {
    setLoadingClean(true);
    try {
      const data = await callFamilyAi({
        action: 'cleaning_plan',
        homeType: cleanHomeType,
        members: cleanMembers,
      });
      onUpdateHub((prev) => ({ ...prev, cleaning: data.tasks || prev.cleaning }));
      setSuiteNotice('Jadual pembersihan rumah mingguan berjaya dibina.');
    } catch (err) {
      setSuiteError(err instanceof Error ? err.message : 'Gagal membina jadual pembersihan.');
    } finally {
      setLoadingClean(false);
    }
  };

  const handleAddCleaningTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cleanTaskInput.trim()) return;
    onUpdateHub((prev) => ({
      ...prev,
      cleaning: [
        ...prev.cleaning,
        {
          id: `cln-${Date.now()}`,
          room: cleanRoom.trim() || 'Ruang Tamu',
          task: cleanTaskInput.trim(),
          daySchedule: 'Hujung Minggu',
          assignee: 'Keluarga',
          done: false,
        },
      ],
    }));
    setCleanTaskInput('');
  };

  const handleRepairPhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageToDataUrl(file, 1024, 0.78);
      setRepairPhotoPreview(compressed.dataUrl);
      setRepairPhotoBase64(compressed.base64);
      setRepairPhotoMime(compressed.mimeType);
    } catch (err) {
      setSuiteError(err instanceof Error ? err.message : 'Gagal memproses gambar.');
    } finally {
      e.target.value = '';
    }
  };

  const handleDiagnoseRepair = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!repairDesc.trim() && !repairPhotoBase64) return;
    setLoadingRepair(true);
    try {
      const data = await callFamilyAi({
        action: 'home_repair',
        description: repairDesc,
        imageBase64: repairPhotoBase64 || undefined,
        imageMimeType: repairPhotoBase64 ? repairPhotoMime : undefined,
      });
      if (data.diagnosis) {
        onUpdateHub((prev) => ({ ...prev, lastRepairDiagnosis: data.diagnosis }));
        setSuiteNotice('Diagnosis pembaikan awal rumah berjaya dijana.');
      }
    } catch (err) {
      setSuiteError(err instanceof Error ? err.message : 'Gagal menganalisis kerosakan.');
    } finally {
      setLoadingRepair(false);
    }
  };

  const handleCreateEventAI = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!eventTitle.trim()) return;
    setLoadingEvent(true);
    try {
      const parsedGuests = Math.max(2, Number(eventGuests) || 25);
      const parsedBudget = Math.max(0, Number(eventBudget) || 0);
      const data = await callFamilyAi({
        action: 'event_plan',
        title: eventTitle.trim(),
        date: eventDate,
        guestCount: parsedGuests,
        budgetRM: parsedBudget,
        notes: eventNotes,
      });
      const newEvent: FamilyEventItem = {
        id: `evt-${Date.now()}`,
        title: eventTitle.trim(),
        date: eventDate || 'Akan datang',
        guestCount: parsedGuests,
        budgetRM: parsedBudget,
        notes: data.notes || eventNotes,
        checklist: Array.isArray(data.checklist) ? data.checklist : [],
      };
      onUpdateHub((prev) => ({ ...prev, events: [newEvent, ...prev.events] }));
      setEventTitle('');
      setEventNotes('');
      setSuiteNotice(`Pelan persediaan majlis "${newEvent.title}" siap dijana.`);
    } catch (err) {
      setSuiteError(err instanceof Error ? err.message : 'Gagal menjana pelan majlis.');
    } finally {
      setLoadingEvent(false);
    }
  };

  const handleMemoryPhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageToDataUrl(file, 720, 0.72);
      setMemPhotoUrl(compressed.dataUrl);
    } catch (err) {
      setSuiteError(err instanceof Error ? err.message : 'Gagal memuat gambar kenangan.');
    } finally {
      e.target.value = '';
    }
  };

  const handleSaveMemory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!memTitle.trim() && !memStory.trim()) return;
    const tags = memTags
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 5);
    const entry: FamilyMemoryEntry = {
      id: `mem-${Date.now()}`,
      title: memTitle.trim() || 'Kenangan Keluarga',
      date: memDate || new Date().toISOString().slice(0, 10),
      story: memStory.trim(),
      tags: tags.length > 0 ? tags : ['Keluarga'],
      photoDataUrl: memPhotoUrl || undefined,
    };
    onUpdateHub((prev) => ({ ...prev, memories: [entry, ...prev.memories] }));
    setMemTitle('');
    setMemStory('');
    setMemPhotoUrl('');
    setSuiteNotice('Kenangan keluarga disimpan ke Family Memory Vault.');
  };

  const effortByMember = useMemo(() => {
    const map: Record<string, number> = {};
    safeHub.chores.forEach((c) => {
      map[c.assignee] = (map[c.assignee] || 0) + (c.effortPoints || 1);
    });
    return Object.entries(map);
  }, [safeHub.chores]);

  const allMemoryTags = useMemo(() => {
    const set = new Set<string>();
    safeHub.memories.forEach((m) => m.tags.forEach((t) => set.add(t)));
    return Array.from(set);
  }, [safeHub.memories]);

  const filteredMemories = useMemo(() => {
    if (memFilterTag === 'semua') return safeHub.memories;
    return safeHub.memories.filter((m) => m.tags.includes(memFilterTag));
  }, [safeHub.memories, memFilterTag]);

  const tabs: Array<{ id: SuiteCategory; label: string; count: string; icon: React.ReactNode }> = [
    {
      id: 'anak',
      label: 'Anak & Belajar',
      count: '3 modul',
      icon: <BookOpen className="w-4 h-4" />,
    },
    {
      id: 'rumah',
      label: 'Rumah Tangga',
      count: '4 modul',
      icon: <Wrench className="w-4 h-4" />,
    },
    {
      id: 'majlis',
      label: 'Majlis & Keluarga',
      count: '2 modul',
      icon: <CalendarHeart className="w-4 h-4" />,
    },
    {
      id: 'memori',
      label: 'Memori Keluarga',
      count: '1 modul',
      icon: <Heart className="w-4 h-4" />,
    },
  ];

  return (
    <section className="space-y-6">
      {/* Header Banner */}
      <div className="rounded-3xl border border-[#F2D79A] dark:border-[#4A3D2A] bg-[#FCE7B8]/55 dark:bg-[#2B2318] p-5 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#9A6518] dark:text-[#F2C97D]">
              <Crown className="w-3.5 h-3.5" />
              <span>Pelan Keluarga, Anak &amp; Rumah Tangga · 10 Modul AI</span>
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#3B2E26] dark:text-[#F5EDE4]">
              Pusat Pengurusan Keluarga, Anak &amp; Rumah
            </h2>
            <p className="text-sm text-[#6B5A4E] dark:text-[#B8A89A]">
              Lengkap dengan bimbingan belajar anak, idea aktiviti, giliran kerja rumah adil,
              senarai beli-belah bebas bertindih, diagnosis pembaikan rumah &amp; arkib kenangan.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowAllModules((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-xl border border-[#E5C989] dark:border-[#52432D] bg-[#FFF9F1] dark:bg-[#231C16] text-[#5A4523] dark:text-[#F2D79A] cursor-pointer"
            >
              <span>Senarai 10 Modul</span>
              {showAllModules ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </button>
            {planTier !== 'keluarga' && (
              <button
                type="button"
                onClick={onNavigatePlan}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl bg-[#EE855E] hover:bg-[#DF724A] text-white cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>Pelan Keluarga RM 55/bln</span>
              </button>
            )}
          </div>
        </div>

        {/* Collapsible 10-Module Directory */}
        {showAllModules && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-2 border-t border-[#EAD19B] dark:border-[#463928]">
            {FAMILY_HOME_MODULES.map((mod, idx) => (
              <div
                key={mod.id}
                className="rounded-2xl bg-[#FFF9F1] dark:bg-[#231C16] border border-[#EFE3D1] dark:border-[#3A3027] p-3.5 flex items-start gap-3"
              >
                <span className="w-6 h-6 rounded-lg bg-[#FCE7B8] dark:bg-[#3A2E1E] text-[#8B5C15] dark:text-[#F2C97D] font-mono text-xs font-bold flex items-center justify-center shrink-0">
                  {idx + 1}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#3B2E26] dark:text-[#F5EDE4]">{mod.name}</p>
                  <p className="text-xs text-[#6B5A4E] dark:text-[#B8A89A]">{mod.description}</p>
                  <p className="text-xs font-semibold text-[#C25D3A] dark:text-[#F09A7B] mt-0.5">
                    Selesai masalah: {mod.problemSolved}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* 4-Tab Category Navigation */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
          {tabs.map((tab) => {
            const active = activeCat === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveCat(tab.id)}
                className={`flex items-center justify-between gap-2 px-3.5 py-3 rounded-2xl text-left transition-all cursor-pointer border ${
                  active
                    ? 'bg-[#3B2E26] dark:bg-[#EE855E] text-white border-[#3B2E26] dark:border-[#EE855E] shadow-sm'
                    : 'bg-[#FFF9F1] dark:bg-[#231C16] text-[#5A4B40] dark:text-[#D4C5B9] border-[#EFE3D1] dark:border-[#3A3027] hover:bg-[#FDF4E7] dark:hover:bg-[#2D241C]'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  {tab.icon}
                  <span className="text-xs sm:text-sm font-semibold truncate">{tab.label}</span>
                </span>
                <span
                  className={`text-xs font-mono shrink-0 ${
                    active ? 'text-white/85' : 'text-[#8C7B6E] dark:text-[#9E8F82]'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {suiteError && (
        <div className="p-4 rounded-2xl border border-[#F0C2BA] dark:border-[#6B332C] bg-[#FDF1EE] dark:bg-[#3A1E1B] text-sm text-[#9E3F34] dark:text-[#F5B0A6]">
          {suiteError}
        </div>
      )}
      {suiteNotice && (
        <div className="p-4 rounded-2xl border border-[#CEE0C6] dark:border-[#2F4A38] bg-[#DFEAD9] dark:bg-[#1E2E23] text-sm font-medium text-[#2E5233] dark:text-[#B4DFB9]">
          {suiteNotice}
        </div>
      )}

      {/* TAB 1: ANAK & BELAJAR (3 Modules with 1-Tap Module Focus Filter) */}
      {activeCat === 'anak' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'belajar', label: 'Bimbingan Belajar' },
                { id: 'aktiviti', label: 'Idea Aktiviti' },
                { id: 'skrin', label: 'Kawalan Skrin' },
                { id: 'semua', label: 'Papar Semua (3)' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setActiveAnakMod(opt.id)}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                  activeAnakMod === opt.id
                    ? 'bg-[#6FA69A] text-white shadow-xs'
                    : 'bg-[#FFF9F1] dark:bg-[#231C16] text-[#5A4B40] dark:text-[#CBB8A8] border border-[#E7D8C3] dark:border-[#3A3027] hover:bg-[#F5E9D9] dark:hover:bg-[#2D241C]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Module 2: Children's Learning Assistant */}
          {(activeAnakMod === 'semua' || activeAnakMod === 'belajar') && (
          <div className="bg-[#FFF9F1] dark:bg-[#231C16] border border-[#EFE3D1] dark:border-[#3A3027] rounded-3xl p-5 sm:p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-lg font-bold text-[#3B2E26] dark:text-[#F5EDE4] flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-[#6FA69A]" />
                  <span>Children&apos;s Learning Assistant</span>
                </h3>
                <p className="text-xs sm:text-sm text-[#7A6A5E] dark:text-[#B8A89A]">
                  Menyediakan latihan pembelajaran mengikut umur &amp; tahap berserta panduan ibu
                  bapa.
                </p>
              </div>
            </div>

            <form
              onSubmit={handleGenerateLearning}
              className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
            >
              <div className="sm:col-span-3">
                <label className="block text-xs font-semibold text-[#5A4B40] dark:text-[#D4C5B9] mb-1">
                  Nama Anak
                </label>
                <input
                  type="text"
                  value={learnChild}
                  onChange={(e) => setLearnChild(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-xl bg-white dark:bg-[#1A1511] border border-[#EBDCCB] dark:border-[#3A3027] text-[#3B2E26] dark:text-[#F5EDE4]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#5A4B40] dark:text-[#D4C5B9] mb-1">
                  Umur (Thn)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={learnAge}
                  onChange={(e) =>
                    setLearnAge(e.target.value.replace(/[^0-9]/g, '').replace(/^0+(?=\d)/, ''))
                  }
                  placeholder="8"
                  className="w-full px-3 py-2 text-sm rounded-xl bg-white dark:bg-[#1A1511] border border-[#EBDCCB] dark:border-[#3A3027] text-[#3B2E26] dark:text-[#F5EDE4]"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="block text-xs font-semibold text-[#5A4B40] dark:text-[#D4C5B9] mb-1">
                  Subjek / Topik
                </label>
                <input
                  type="text"
                  value={learnSubject}
                  onChange={(e) => setLearnSubject(e.target.value)}
                  placeholder="cth: Matematik Darab / Sains / Bahasa Inggeris"
                  className="w-full px-3 py-2 text-sm rounded-xl bg-white dark:bg-[#1A1511] border border-[#EBDCCB] dark:border-[#3A3027] text-[#3B2E26] dark:text-[#F5EDE4]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#5A4B40] dark:text-[#D4C5B9] mb-1">
                  Tahap
                </label>
                <select
                  value={learnLevel}
                  onChange={(e) => setLearnLevel(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-xl bg-white dark:bg-[#1A1511] border border-[#EBDCCB] dark:border-[#3A3027] text-[#3B2E26] dark:text-[#F5EDE4]"
                >
                  <option value="Asas">Asas</option>
                  <option value="Sederhana">Sederhana</option>
                  <option value="Cabar / Lanjutan">Cabar / Lanjutan</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <button
                  type="submit"
                  disabled={loadingLearn}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-sm font-semibold rounded-xl bg-[#6FA69A] hover:bg-[#5B9185] text-white cursor-pointer disabled:opacity-50"
                >
                  {loadingLearn ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Sparkles className="w-4 h-4" />
                  )}
                  <span>Jana Latihan</span>
                </button>
              </div>
            </form>

            {safeHub.lastLearningPlan && (
              <div className="rounded-2xl bg-[#FDF7EE] dark:bg-[#1D1712] border border-[#EFE3D1] dark:border-[#3A3027] p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-bold text-[#3B2E26] dark:text-[#F5EDE4]">
                      {safeHub.lastLearningPlan.topicTitle}
                    </p>
                    <p className="text-xs text-[#7A6A5E] dark:text-[#B8A89A]">
                      {safeHub.lastLearningPlan.childName} ({safeHub.lastLearningPlan.ageYears}{' '}
                      tahun) · Tahap {safeHub.lastLearningPlan.level}
                    </p>
                  </div>
                  <span className="text-xs font-mono text-[#7A6A5E] dark:text-[#B8A89A]">
                    Dijana {safeHub.lastLearningPlan.generatedAt}
                  </span>
                </div>

                <div className="p-3.5 rounded-xl bg-[#DFEAD9]/80 dark:bg-[#1F3025] text-xs sm:text-sm text-[#2E4F32] dark:text-[#B9E2BF]">
                  <strong className="font-semibold">Panduan Ibu Bapa:</strong>{' '}
                  {safeHub.lastLearningPlan.parentTip}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {safeHub.lastLearningPlan.questions.map((q, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl bg-white dark:bg-[#231C16] border border-[#EFE3D1] dark:border-[#3A3027] p-3.5 space-y-2"
                    >
                      <p className="text-sm font-semibold text-[#3B2E26] dark:text-[#F5EDE4]">
                        {idx + 1}. {q.question}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setRevealedHints((p) => ({ ...p, [idx]: !p[idx] }))
                          }
                          className="text-xs font-semibold text-[#6FA69A] hover:underline cursor-pointer"
                        >
                          {revealedHints[idx] ? 'Sembunyi Petunjuk' : 'Lihat Petunjuk'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setRevealedAnswers((p) => ({ ...p, [idx]: !p[idx] }))
                          }
                          className="text-xs font-semibold text-[#EE855E] hover:underline cursor-pointer"
                        >
                          {revealedAnswers[idx] ? 'Sembunyi Jawapan' : 'Semak Jawapan'}
                        </button>
                      </div>
                      {revealedHints[idx] && (
                        <p className="text-xs text-[#6B5A4E] dark:text-[#B8A89A] bg-[#FDF7EE] dark:bg-[#1A1511] p-2 rounded-lg">
                          Petunjuk: {q.hint}
                        </p>
                      )}
                      {revealedAnswers[idx] && (
                        <p className="text-xs font-semibold text-[#2E5233] dark:text-[#B4DFB9] bg-[#DFEAD9]/60 dark:bg-[#1E2E23] p-2 rounded-lg">
                          Jawapan: {q.answer}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
          )}

          {/* Module 3: AI Parenting Activity Planner */}
          {(activeAnakMod === 'semua' || activeAnakMod === 'aktiviti') && (
          <div className="bg-[#FFF9F1] dark:bg-[#231C16] border border-[#EFE3D1] dark:border-[#3A3027] rounded-3xl p-5 sm:p-6 space-y-5">
            <div>
              <h3 className="font-display text-lg font-bold text-[#3B2E26] dark:text-[#F5EDE4] flex items-center gap-2">
                <Compass className="w-5 h-5 text-[#EE855E]" />
                <span>AI Parenting Activity Planner</span>
              </h3>
              <p className="text-xs sm:text-sm text-[#7A6A5E] dark:text-[#B8A89A]">
                Mencadangkan aktiviti keluarga bermakna mengikut umur anak, masa lapang &amp; bajet.
              </p>
            </div>

            <form
              onSubmit={handleGenerateActivities}
              className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
            >
              <div className="sm:col-span-3">
                <label className="block text-xs font-semibold text-[#5A4B40] dark:text-[#D4C5B9] mb-1">
                  Umur Anak
                </label>
                <input
                  type="text"
                  value={actAges}
                  onChange={(e) => setActAges(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-xl bg-white dark:bg-[#1A1511] border border-[#EBDCCB] dark:border-[#3A3027] text-[#3B2E26] dark:text-[#F5EDE4]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#5A4B40] dark:text-[#D4C5B9] mb-1">
                  Masa Lapang
                </label>
                <input
                  type="text"
                  value={actDuration}
                  onChange={(e) => setActDuration(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-xl bg-white dark:bg-[#1A1511] border border-[#EBDCCB] dark:border-[#3A3027] text-[#3B2E26] dark:text-[#F5EDE4]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#5A4B40] dark:text-[#D4C5B9] mb-1">
                  Bajet Maks (RM)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={actBudget}
                  onChange={(e) =>
                    setActBudget(e.target.value.replace(/[^0-9]/g, '').replace(/^0+(?=\d)/, ''))
                  }
                  placeholder="0"
                  className="w-full px-3 py-2 text-sm rounded-xl bg-white dark:bg-[#1A1511] border border-[#EBDCCB] dark:border-[#3A3027] text-[#3B2E26] dark:text-[#F5EDE4]"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="block text-xs font-semibold text-[#5A4B40] dark:text-[#D4C5B9] mb-1">
                  Lokasi Pilihan
                </label>
                <input
                  type="text"
                  value={actSetting}
                  onChange={(e) => setActSetting(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-xl bg-white dark:bg-[#1A1511] border border-[#EBDCCB] dark:border-[#3A3027] text-[#3B2E26] dark:text-[#F5EDE4]"
                />
              </div>
              <div className="sm:col-span-2">
                <button
                  type="submit"
                  disabled={loadingAct}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-sm font-semibold rounded-xl bg-[#EE855E] hover:bg-[#DF724A] text-white cursor-pointer disabled:opacity-50"
                >
                  {loadingAct ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Sparkles className="w-4 h-4" />
                  )}
                  <span>Cadang Idea</span>
                </button>
              </div>
            </form>

            {safeHub.lastParentingIdeas.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                {safeHub.lastParentingIdeas.map((idea, idx) => (
                  <div
                    key={idx}
                    className="rounded-2xl bg-[#FDF7EE] dark:bg-[#1D1712] border border-[#EFE3D1] dark:border-[#3A3027] p-4 space-y-2.5 flex flex-col justify-between"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="font-bold text-sm text-[#3B2E26] dark:text-[#F5EDE4]">
                          {idea.title}
                        </h4>
                        <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-lg bg-[#FCE7B8] dark:bg-[#3A2E1E] text-[#8B5C15] dark:text-[#F2C97D] shrink-0">
                          RM {idea.estimatedBudgetRM}
                        </span>
                      </div>
                      <p className="text-xs text-[#7A6A5E] dark:text-[#B8A89A]">
                        {idea.durationLabel} · {idea.setting}
                      </p>
                      <p className="text-xs text-[#4F4137] dark:text-[#D4C5B9] leading-relaxed">
                        {idea.steps}
                      </p>
                    </div>
                    <div className="pt-2 border-t border-[#EFE3D1] dark:border-[#3A3027] space-y-1">
                      <p className="text-xs text-[#6B5A4E] dark:text-[#B8A89A]">
                        <strong>Bahan:</strong> {idea.materials.join(', ')}
                      </p>
                      <p className="text-xs font-semibold text-[#4B7C71] dark:text-[#8DC4B8]">
                        Manfaat: {idea.learningBenefit}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          )}

          {/* Module 9: Children's Screen Time Coach */}
          {(activeAnakMod === 'semua' || activeAnakMod === 'skrin') && (
          <div className="bg-[#FFF9F1] dark:bg-[#231C16] border border-[#EFE3D1] dark:border-[#3A3027] rounded-3xl p-5 sm:p-6 space-y-5">
            <div>
              <h3 className="font-display text-lg font-bold text-[#3B2E26] dark:text-[#F5EDE4] flex items-center gap-2">
                <MonitorSmartphone className="w-5 h-5 text-[#5D7B93]" />
                <span>Children&apos;s Screen Time Coach</span>
              </h3>
              <p className="text-xs sm:text-sm text-[#7A6A5E] dark:text-[#B8A89A]">
                Susun had skrin harian, waktu tidur tanpa peranti &amp; panduan bimbingan tenang.
              </p>
            </div>

            <form
              onSubmit={handleGenerateScreenCoach}
              className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
            >
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#5A4B40] dark:text-[#D4C5B9] mb-1">
                  Nama Anak
                </label>
                <input
                  type="text"
                  value={scrChild}
                  onChange={(e) => setScrChild(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-xl bg-white dark:bg-[#1A1511] border border-[#EBDCCB] dark:border-[#3A3027] text-[#3B2E26] dark:text-[#F5EDE4]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#5A4B40] dark:text-[#D4C5B9] mb-1">
                  Umur
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={scrAge}
                  onChange={(e) =>
                    setScrAge(e.target.value.replace(/[^0-9]/g, '').replace(/^0+(?=\d)/, ''))
                  }
                  placeholder="9"
                  className="w-full px-3 py-2 text-sm rounded-xl bg-white dark:bg-[#1A1511] border border-[#EBDCCB] dark:border-[#3A3027] text-[#3B2E26] dark:text-[#F5EDE4]"
                />
              </div>
              <div className="sm:col-span-6">
                <label className="block text-xs font-semibold text-[#5A4B40] dark:text-[#D4C5B9] mb-1">
                  Cabaran Penggunaan Peranti Semasa
                </label>
                <input
                  type="text"
                  value={scrHabit}
                  onChange={(e) => setScrHabit(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-xl bg-white dark:bg-[#1A1511] border border-[#EBDCCB] dark:border-[#3A3027] text-[#3B2E26] dark:text-[#F5EDE4]"
                />
              </div>
              <div className="sm:col-span-2">
                <button
                  type="submit"
                  disabled={loadingScreen}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-sm font-semibold rounded-xl bg-[#5D7B93] hover:bg-[#4C687E] text-white cursor-pointer disabled:opacity-50"
                >
                  {loadingScreen ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Sparkles className="w-4 h-4" />
                  )}
                  <span>Bina Rutin</span>
                </button>
              </div>
            </form>

            {safeHub.screenRules.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {safeHub.screenRules.map((rule) => (
                  <div
                    key={rule.id}
                    className="rounded-2xl bg-[#FDF7EE] dark:bg-[#1D1712] border border-[#EFE3D1] dark:border-[#3A3027] p-4 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-bold text-sm text-[#3B2E26] dark:text-[#F5EDE4]">
                          {rule.childName} ({rule.ageYears} tahun)
                        </p>
                        <p className="text-xs font-mono text-[#5D7B93] dark:text-[#98B8D1]">
                          Hari Biasa: {rule.weekdayLimitMins} min · Hujung Minggu:{' '}
                          {rule.weekendLimitMins} min · Tutup Skrin: {rule.deviceCurfew}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateHub((prev) => ({
                            ...prev,
                            screenRules: prev.screenRules.filter((r) => r.id !== rule.id),
                          }))
                        }
                        aria-label={`Padam rutin ${rule.childName}`}
                        className="text-[#B4A394] hover:text-[#C45342] p-1 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-xs text-[#6B5A4E] dark:text-[#B8A89A]">
                      <strong>Kandungan dibenarkan:</strong> {rule.allowedApps}
                    </p>
                    {rule.coachAdvice && (
                      <p className="text-xs text-[#344B61] dark:text-[#BFD4E6] bg-[#D6E3EB]/50 dark:bg-[#1E2B36] p-2.5 rounded-xl">
                        {rule.coachAdvice}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
          )}
        </div>
      )}

      {/* TAB 2: RUMAH TANGGA (4 Modules with 1-Tap Module Focus Filter) */}
      {activeCat === 'rumah' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'tugasan', label: 'Kerja Rumah' },
                { id: 'belibelah', label: 'Beli-Belah' },
                { id: 'baiki', label: 'Baiki Rumah' },
                { id: 'kemas', label: 'Kemas Rumah' },
                { id: 'semua', label: 'Papar Semua (4)' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setActiveRumahMod(opt.id)}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                  activeRumahMod === opt.id
                    ? 'bg-[#EE855E] text-white shadow-xs'
                    : 'bg-[#FFF9F1] dark:bg-[#231C16] text-[#5A4B40] dark:text-[#CBB8A8] border border-[#E7D8C3] dark:border-[#3A3027] hover:bg-[#F5E9D9] dark:hover:bg-[#2D241C]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Module 4: Household Chore Manager */}
          {(activeRumahMod === 'semua' || activeRumahMod === 'tugasan') && (
          <div className="bg-[#FFF9F1] dark:bg-[#231C16] border border-[#EFE3D1] dark:border-[#3A3027] rounded-3xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-bold text-[#3B2E26] dark:text-[#F5EDE4] flex items-center gap-2">
                  <ListChecks className="w-5 h-5 text-[#EE855E]" />
                  <span>Household Chore Manager</span>
                </h3>
                <p className="text-xs sm:text-sm text-[#7A6A5E] dark:text-[#B8A89A]">
                  Membahagikan kerja rumah secara adil mengikut mata beban setiap ahli keluarga.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={choreMembersInput}
                  onChange={(e) => setChoreMembersInput(e.target.value)}
                  placeholder="Ahli: Ayah, Ibu, Kakak"
                  className="px-3 py-2 text-xs sm:text-sm rounded-xl bg-white dark:bg-[#1A1511] border border-[#EBDCCB] dark:border-[#3A3027] text-[#3B2E26] dark:text-[#F5EDE4] w-48"
                />
                <button
                  type="button"
                  disabled={loadingChores}
                  onClick={handleDistributeChoresAI}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-xl bg-[#EE855E] hover:bg-[#DF724A] text-white cursor-pointer disabled:opacity-50"
                >
                  {loadingChores ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Sparkles className="w-4 h-4" />
                  )}
                  <span>Agih Adil (AI)</span>
                </button>
              </div>
            </div>

            {effortByMember.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {effortByMember.map(([name, pts]) => (
                  <span
                    key={name}
                    className="px-3 py-1 rounded-xl bg-[#DFEAD9] dark:bg-[#1E2E23] text-xs font-semibold text-[#2E5233] dark:text-[#B4DFB9]"
                  >
                    {name}: {pts} mata beban
                  </span>
                ))}
              </div>
            )}

            <form onSubmit={handleAddChore} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <div className="sm:col-span-5 flex items-center gap-1.5">
                <input
                  type="text"
                  value={choreTitle}
                  onChange={(e) => setChoreTitle(e.target.value)}
                  placeholder="Tambah tugasan rumah (cth: Sapu ruang tamu)"
                  className="flex-1 min-w-0 px-3.5 py-2.5 min-h-[44px] text-sm sm:text-[15px] rounded-xl bg-white dark:bg-[#1A1511] border border-[#EBDCCB] dark:border-[#3A3027] text-[#3B2E26] dark:text-[#F5EDE4]"
                />
                <VoiceInputButton
                  compact
                  language={language}
                  title="Sebut kerja rumah guna mikrofon"
                  onTranscript={(txt) =>
                    setChoreTitle((prev) => (prev.trim() ? `${prev.trim()} ${txt}` : txt))
                  }
                />
              </div>
              <input
                type="text"
                value={choreAssignee}
                onChange={(e) => setChoreAssignee(e.target.value)}
                placeholder="Pelaksana"
                className="sm:col-span-3 px-3.5 py-2 text-sm rounded-xl bg-white dark:bg-[#1A1511] border border-[#EBDCCB] dark:border-[#3A3027] text-[#3B2E26] dark:text-[#F5EDE4]"
              />
              <select
                value={choreFreq}
                onChange={(e) =>
                  setChoreFreq(e.target.value as HouseholdChoreItem['frequency'])
                }
                className="sm:col-span-2 px-3 py-2 text-sm rounded-xl bg-white dark:bg-[#1A1511] border border-[#EBDCCB] dark:border-[#3A3027] text-[#3B2E26] dark:text-[#F5EDE4]"
              >
                <option value="harian">Harian</option>
                <option value="mingguan">Mingguan</option>
                <option value="hujung_minggu">Hujung Minggu</option>
              </select>
              <button
                type="submit"
                disabled={!choreTitle.trim()}
                className="sm:col-span-2 inline-flex items-center justify-center gap-1 px-3 py-2 text-sm font-semibold rounded-xl bg-[#6FA69A] hover:bg-[#5B9185] text-white cursor-pointer disabled:opacity-50"
              >
                <Plus className="w-4 h-4" />
                <span>Tambah</span>
              </button>
            </form>

            {safeHub.chores.length === 0 ? (
              <p className="text-sm text-[#7A6A5E] dark:text-[#B8A89A] py-3">
                Belum ada kerja rumah. Klik &ldquo;Agih Adil (AI)&rdquo; untuk menjana giliran
                keluarga secara automatik.
              </p>
            ) : (
              <div className="divide-y divide-[#F2E7D8] dark:divide-[#352C24]">
                {safeHub.chores.map((c) => (
                  <div key={c.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateHub((prev) => ({
                            ...prev,
                            chores: prev.chores.map((x) =>
                              x.id === c.id ? { ...x, done: !x.done } : x
                            ),
                          }))
                        }
                        className="text-[#B4A394] hover:text-[#6FA69A] cursor-pointer shrink-0"
                      >
                        {c.done ? (
                          <CheckCircle2 className="w-5 h-5 text-[#6FA69A]" />
                        ) : (
                          <Circle className="w-5 h-5" />
                        )}
                      </button>
                      <div className="min-w-0">
                        <p
                          className={`text-sm font-semibold truncate ${
                            c.done
                              ? 'line-through text-[#A19184]'
                              : 'text-[#3B2E26] dark:text-[#F5EDE4]'
                          }`}
                        >
                          {c.title}
                        </p>
                        <p className="text-xs text-[#7A6A5E] dark:text-[#B8A89A]">
                          {c.assignee} · {c.frequency.replace('_', ' ')} · {c.effortPoints} mata
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateHub((prev) => ({
                          ...prev,
                          chores: prev.chores.filter((x) => x.id !== c.id),
                        }))
                      }
                      className="text-[#CEBEB0] hover:text-[#C45342] p-1 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
          )}

          {/* Module 5: Family Shopping Coordinator */}
          {(activeRumahMod === 'semua' || activeRumahMod === 'belibelah') && (
          <div className="bg-[#FFF9F1] dark:bg-[#231C16] border border-[#EFE3D1] dark:border-[#3A3027] rounded-3xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-bold text-[#3B2E26] dark:text-[#F5EDE4] flex items-center gap-2">
                  <ShoppingCart className="w-5 h-5 text-[#6FA69A]" />
                  <span>Family Shopping Coordinator</span>
                </h3>
                <p className="text-xs sm:text-sm text-[#7A6A5E] dark:text-[#B8A89A]">
                  Gabungkan senarai barang semua ahli keluarga &amp; buang pembelian bertindih secara
                  automatik.
                </p>
              </div>
              <button
                type="button"
                disabled={loadingShopMerge || safeHub.shopping.length < 2}
                onClick={handleMergeShoppingAI}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-xl bg-[#6FA69A] hover:bg-[#5B9185] text-white cursor-pointer disabled:opacity-50"
              >
                {loadingShopMerge ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Sparkles className="w-4 h-4" />
                )}
                <span>Gabung &amp; Buang Bertindih (AI)</span>
              </button>
            </div>

            <form onSubmit={handleAddShopping} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <div className="sm:col-span-5 flex items-center gap-1.5">
                <input
                  type="text"
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                  placeholder="Nama barang (cth: Susu segar / Telur)"
                  className="flex-1 min-w-0 px-3.5 py-2.5 min-h-[44px] text-sm sm:text-[15px] rounded-xl bg-white dark:bg-[#1A1511] border border-[#EBDCCB] dark:border-[#3A3027] text-[#3B2E26] dark:text-[#F5EDE4]"
                />
                <VoiceInputButton
                  compact
                  language={language}
                  title="Sebut nama barang belanja guna mikrofon"
                  onTranscript={(txt) =>
                    setShopName((prev) => (prev.trim() ? `${prev.trim()} ${txt}` : txt))
                  }
                />
              </div>
              <input
                type="text"
                value={shopQty}
                onChange={(e) => setShopQty(e.target.value)}
                placeholder="Kuantiti (cth: 2 kotak)"
                className="sm:col-span-3 px-3.5 py-2 text-sm rounded-xl bg-white dark:bg-[#1A1511] border border-[#EBDCCB] dark:border-[#3A3027] text-[#3B2E26] dark:text-[#F5EDE4]"
              />
              <input
                type="text"
                value={shopBy}
                onChange={(e) => setShopBy(e.target.value)}
                placeholder="Diminta oleh"
                className="sm:col-span-2 px-3.5 py-2 text-sm rounded-xl bg-white dark:bg-[#1A1511] border border-[#EBDCCB] dark:border-[#3A3027] text-[#3B2E26] dark:text-[#F5EDE4]"
              />
              <button
                type="submit"
                disabled={!shopName.trim()}
                className="sm:col-span-2 inline-flex items-center justify-center gap-1 px-3 py-2 text-sm font-semibold rounded-xl bg-[#EE855E] hover:bg-[#DF724A] text-white cursor-pointer disabled:opacity-50"
              >
                <Plus className="w-4 h-4" />
                <span>Tambah</span>
              </button>
            </form>

            {safeHub.shopping.length > 0 && (
              <div className="divide-y divide-[#F2E7D8] dark:divide-[#352C24]">
                {safeHub.shopping.map((item) => (
                  <div key={item.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateHub((prev) => ({
                            ...prev,
                            shopping: prev.shopping.map((x) =>
                              x.id === item.id ? { ...x, bought: !x.bought } : x
                            ),
                          }))
                        }
                        className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 cursor-pointer ${
                          item.bought
                            ? 'bg-[#6FA69A] border-[#6FA69A] text-white'
                            : 'border-[#D9C9B6] bg-white dark:bg-[#1A1511] text-transparent'
                        }`}
                      >
                        <Check className="w-3 h-3" />
                      </button>
                      <div className="min-w-0">
                        <p
                          className={`text-sm font-semibold truncate ${
                            item.bought
                              ? 'line-through text-[#A19184]'
                              : 'text-[#3B2E26] dark:text-[#F5EDE4]'
                          }`}
                        >
                          {item.name}{' '}
                          <span className="font-normal text-[#7A6A5E] dark:text-[#B8A89A]">
                            ({item.quantity})
                          </span>
                        </p>
                        <p className="text-xs text-[#7A6A5E] dark:text-[#B8A89A]">
                          {item.category} · Diminta: {item.requestedBy}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateHub((prev) => ({
                          ...prev,
                          shopping: prev.shopping.filter((x) => x.id !== item.id),
                        }))
                      }
                      className="text-[#CEBEB0] hover:text-[#C45342] p-1 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
          )}

          {/* Module 6: Home Repair Assistant (Text + Photo) */}
          {(activeRumahMod === 'semua' || activeRumahMod === 'baiki') && (
          <div className="bg-[#FFF9F1] dark:bg-[#231C16] border border-[#EFE3D1] dark:border-[#3A3027] rounded-3xl p-5 sm:p-6 space-y-4">
            <div>
              <h3 className="font-display text-lg font-bold text-[#3B2E26] dark:text-[#F5EDE4] flex items-center gap-2">
                <Wrench className="w-5 h-5 text-[#C25D3A]" />
                <span>Home Repair Assistant (Teks &amp; Gambar)</span>
              </h3>
              <p className="text-xs sm:text-sm text-[#7A6A5E] dark:text-[#B8A89A]">
                Terangkan kerosakan rumah atau muat naik gambar untuk langkah keselamatan &amp;
                pembaikan awal.
              </p>
            </div>

            <form onSubmit={handleDiagnoseRepair} className="space-y-3">
              <textarea
                rows={2}
                value={repairDesc}
                onChange={(e) => setRepairDesc(e.target.value)}
                placeholder="Contoh: Paip bawah sinki dapur menitis perlahan walaupun kepala paip sudah ditutup ketat..."
                className="w-full px-3.5 py-2.5 text-sm rounded-2xl bg-white dark:bg-[#1A1511] border border-[#EBDCCB] dark:border-[#3A3027] text-[#3B2E26] dark:text-[#F5EDE4]"
              />
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={repairCameraRef}
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={handleRepairPhotoSelect}
                    className="hidden"
                  />
                  <input
                    ref={repairFileRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/*"
                    onChange={handleRepairPhotoSelect}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => repairCameraRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 min-h-[44px] text-sm font-semibold rounded-xl bg-[#EE855E] hover:bg-[#DF724A] text-white cursor-pointer"
                  >
                    <Camera className="w-4 h-4" />
                    <span>Ambil Foto</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => repairFileRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 min-h-[44px] text-sm font-semibold rounded-xl bg-[#FDF7EE] dark:bg-[#2E251D] border border-[#EBDCCB] dark:border-[#3A3027] text-[#5A4B40] dark:text-[#F5EDE4] cursor-pointer"
                  >
                    <ImagePlus className="w-4 h-4 text-[#EE855E]" />
                    <span>{repairPhotoPreview ? 'Tukar Gambar' : 'Pilih Galeri'}</span>
                  </button>
                  {repairPhotoPreview && (
                    <div className="relative inline-flex items-center gap-2">
                      <Image
                        src={repairPhotoPreview}
                        alt="Pratonton kerosakan rumah"
                        width={44}
                        height={44}
                        referrerPolicy="no-referrer"
                        className="w-11 h-11 rounded-xl object-cover border border-[#EBDCCB]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setRepairPhotoPreview(null);
                          setRepairPhotoBase64('');
                        }}
                        className="p-1 text-[#A19184] hover:text-[#C45342] cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
                <button
                  type="submit"
                  disabled={loadingRepair || (!repairDesc.trim() && !repairPhotoBase64)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold rounded-xl bg-[#EE855E] hover:bg-[#DF724A] text-white cursor-pointer disabled:opacity-50"
                >
                  {loadingRepair ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Sparkles className="w-4 h-4" />
                  )}
                  <span>Kenal Pasti &amp; Langkah Awal</span>
                </button>
              </div>
            </form>

            {safeHub.lastRepairDiagnosis && (
              <div className="rounded-2xl bg-[#FDF7EE] dark:bg-[#1D1712] border border-[#EFE3D1] dark:border-[#3A3027] p-4 sm:p-5 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="font-bold text-base text-[#3B2E26] dark:text-[#F5EDE4]">
                    {safeHub.lastRepairDiagnosis.issueTitle}
                  </h4>
                  <span
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold uppercase ${
                      safeHub.lastRepairDiagnosis.severity === 'tinggi'
                        ? 'bg-[#FAD7C7] text-[#9E3F34]'
                        : safeHub.lastRepairDiagnosis.severity === 'sederhana'
                          ? 'bg-[#FCE7B8] text-[#8B5C15]'
                          : 'bg-[#DFEAD9] text-[#2E5233]'
                    }`}
                  >
                    Tahap: {safeHub.lastRepairDiagnosis.severity}
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-[#FDF1EE] dark:bg-[#3A1E1B] border border-[#F0C2BA] dark:border-[#6B332C] flex items-start gap-2.5 text-xs sm:text-sm text-[#9E3F34] dark:text-[#F5B0A6]">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <div>
                    <strong>Langkah Keselamatan Dahulu:</strong>{' '}
                    {safeHub.lastRepairDiagnosis.safetyWarning}
                  </div>
                </div>

                <p className="text-xs sm:text-sm text-[#5A4B40] dark:text-[#D4C5B9]">
                  <strong>Punca Kemungkinan:</strong> {safeHub.lastRepairDiagnosis.probableCause}
                </p>

                <div className="space-y-1.5">
                  <p className="text-xs font-bold text-[#3B2E26] dark:text-[#F5EDE4]">
                    Langkah Pembaikan Awal:
                  </p>
                  <ol className="list-decimal list-inside space-y-1 text-xs sm:text-sm text-[#4F4137] dark:text-[#D4C5B9]">
                    {safeHub.lastRepairDiagnosis.initialSteps.map((st, idx) => (
                      <li key={idx}>{st}</li>
                    ))}
                  </ol>
                </div>

                <div className="flex flex-wrap gap-3 text-xs text-[#6B5A4E] dark:text-[#B8A89A] pt-2 border-t border-[#EFE3D1] dark:border-[#3A3027]">
                  <span>
                    <strong>Peralatan:</strong>{' '}
                    {safeHub.lastRepairDiagnosis.toolsNeeded.join(', ')}
                  </span>
                  <span>
                    <strong>Bila Perlu Panggil Juruteknik:</strong>{' '}
                    {safeHub.lastRepairDiagnosis.whenToCallPro}
                  </span>
                </div>
              </div>
            )}
          </div>
          )}

          {/* Module 7: Home Cleaning Planner */}
          {(activeRumahMod === 'semua' || activeRumahMod === 'kemas') && (
          <div className="bg-[#FFF9F1] dark:bg-[#231C16] border border-[#EFE3D1] dark:border-[#3A3027] rounded-3xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-bold text-[#3B2E26] dark:text-[#F5EDE4] flex items-center gap-2">
                  <SprayCan className="w-5 h-5 text-[#6FA69A]" />
                  <span>Home Cleaning Planner</span>
                </h3>
                <p className="text-xs sm:text-sm text-[#7A6A5E] dark:text-[#B8A89A]">
                  Bina jadual pembersihan rumah yang konsisten mengikut bilik &amp; hari.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={cleanHomeType}
                  onChange={(e) => setCleanHomeType(e.target.value)}
                  className="px-3 py-2 text-xs sm:text-sm rounded-xl bg-white dark:bg-[#1A1511] border border-[#EBDCCB] dark:border-[#3A3027] text-[#3B2E26] dark:text-[#F5EDE4] w-44"
                />
                <input
                  type="text"
                  value={cleanMembers}
                  onChange={(e) => setCleanMembers(e.target.value)}
                  className="px-3 py-2 text-xs sm:text-sm rounded-xl bg-white dark:bg-[#1A1511] border border-[#EBDCCB] dark:border-[#3A3027] text-[#3B2E26] dark:text-[#F5EDE4] w-40"
                />
                <button
                  type="button"
                  disabled={loadingClean}
                  onClick={handleGenerateCleaningAI}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-xl bg-[#6FA69A] hover:bg-[#5B9185] text-white cursor-pointer disabled:opacity-50"
                >
                  {loadingClean ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Sparkles className="w-4 h-4" />
                  )}
                  <span>Jana Jadual Mingguan</span>
                </button>
              </div>
            </div>

            <form
              onSubmit={handleAddCleaningTask}
              className="grid grid-cols-1 sm:grid-cols-12 gap-2.5"
            >
              <input
                type="text"
                value={cleanRoom}
                onChange={(e) => setCleanRoom(e.target.value)}
                placeholder="Ruang (cth: Dapur)"
                className="sm:col-span-3 px-3.5 py-2 text-sm rounded-xl bg-white dark:bg-[#1A1511] border border-[#EBDCCB] dark:border-[#3A3027] text-[#3B2E26] dark:text-[#F5EDE4]"
              />
              <input
                type="text"
                value={cleanTaskInput}
                onChange={(e) => setCleanTaskInput(e.target.value)}
                placeholder="Tugas pembersihan (cth: Lap kabinet & mop lantai)"
                className="sm:col-span-7 px-3.5 py-2 text-sm rounded-xl bg-white dark:bg-[#1A1511] border border-[#EBDCCB] dark:border-[#3A3027] text-[#3B2E26] dark:text-[#F5EDE4]"
              />
              <button
                type="submit"
                disabled={!cleanTaskInput.trim()}
                className="sm:col-span-2 inline-flex items-center justify-center gap-1 px-3 py-2 text-sm font-semibold rounded-xl bg-[#EE855E] hover:bg-[#DF724A] text-white cursor-pointer disabled:opacity-50"
              >
                <Plus className="w-4 h-4" />
                <span>Tambah</span>
              </button>
            </form>

            {safeHub.cleaning.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {safeHub.cleaning.map((t) => (
                  <div
                    key={t.id}
                    className="rounded-2xl bg-[#FDF7EE] dark:bg-[#1D1712] border border-[#EFE3D1] dark:border-[#3A3027] p-3.5 flex items-center justify-between gap-2.5"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateHub((prev) => ({
                            ...prev,
                            cleaning: prev.cleaning.map((x) =>
                              x.id === t.id ? { ...x, done: !x.done } : x
                            ),
                          }))
                        }
                        className="mt-0.5 text-[#B4A394] hover:text-[#6FA69A] cursor-pointer shrink-0"
                      >
                        {t.done ? (
                          <CheckCircle2 className="w-5 h-5 text-[#6FA69A]" />
                        ) : (
                          <Circle className="w-5 h-5" />
                        )}
                      </button>
                      <div className="min-w-0">
                        <p
                          className={`text-sm font-semibold ${
                            t.done
                              ? 'line-through text-[#A19184]'
                              : 'text-[#3B2E26] dark:text-[#F5EDE4]'
                          }`}
                        >
                          {t.room}: {t.task}
                        </p>
                        <p className="text-xs text-[#7A6A5E] dark:text-[#B8A89A]">
                          {t.daySchedule} · {t.assignee}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateHub((prev) => ({
                          ...prev,
                          cleaning: prev.cleaning.filter((x) => x.id !== t.id),
                        }))
                      }
                      className="text-[#CEBEB0] hover:text-[#C45342] p-1 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
          )}
        </div>
      )}

      {/* TAB 3: MAJLIS & KELUARGA (Module 8 + AI Family Manager reminder) */}
      {activeCat === 'majlis' && (
        <div className="space-y-6">
          <div className="bg-[#FFF9F1] dark:bg-[#231C16] border border-[#EFE3D1] dark:border-[#3A3027] rounded-3xl p-5 sm:p-6 space-y-5">
            <div>
              <h3 className="font-display text-lg font-bold text-[#3B2E26] dark:text-[#F5EDE4] flex items-center gap-2">
                <CalendarHeart className="w-5 h-5 text-[#EE855E]" />
                <span>Family Event Planner</span>
              </h3>
              <p className="text-xs sm:text-sm text-[#7A6A5E] dark:text-[#B8A89A]">
                Rancang majlis hari jadi, kenduri atau perjumpaan keluarga lengkap dengan senarai
                semak &amp; agihan bajet.
              </p>
            </div>

            <form
              onSubmit={handleCreateEventAI}
              className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
            >
              <div className="sm:col-span-4">
                <label className="block text-xs font-semibold text-[#5A4B40] dark:text-[#D4C5B9] mb-1">
                  Nama Majlis
                </label>
                <input
                  type="text"
                  value={eventTitle}
                  onChange={(e) => setEventTitle(e.target.value)}
                  placeholder="cth: Hari Jadi Aisyah / Kenduri Doa Selamat"
                  className="w-full px-3 py-2 text-sm rounded-xl bg-white dark:bg-[#1A1511] border border-[#EBDCCB] dark:border-[#3A3027] text-[#3B2E26] dark:text-[#F5EDE4]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#5A4B40] dark:text-[#D4C5B9] mb-1">
                  Tarikh
                </label>
                <input
                  type="date"
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                  className="w-full px-2.5 py-2 text-sm rounded-xl bg-white dark:bg-[#1A1511] border border-[#EBDCCB] dark:border-[#3A3027] text-[#3B2E26] dark:text-[#F5EDE4]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#5A4B40] dark:text-[#D4C5B9] mb-1">
                  Tetamu
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={eventGuests}
                  onChange={(e) =>
                    setEventGuests(e.target.value.replace(/[^0-9]/g, '').replace(/^0+(?=\d)/, ''))
                  }
                  placeholder="25"
                  className="w-full px-3 py-2 text-sm rounded-xl bg-white dark:bg-[#1A1511] border border-[#EBDCCB] dark:border-[#3A3027] text-[#3B2E26] dark:text-[#F5EDE4]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#5A4B40] dark:text-[#D4C5B9] mb-1">
                  Bajet (RM)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={eventBudget}
                  onChange={(e) =>
                    setEventBudget(e.target.value.replace(/[^0-9]/g, '').replace(/^0+(?=\d)/, ''))
                  }
                  placeholder="0"
                  className="w-full px-3 py-2 text-sm rounded-xl bg-white dark:bg-[#1A1511] border border-[#EBDCCB] dark:border-[#3A3027] text-[#3B2E26] dark:text-[#F5EDE4]"
                />
              </div>
              <div className="sm:col-span-2">
                <button
                  type="submit"
                  disabled={loadingEvent || !eventTitle.trim()}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-sm font-semibold rounded-xl bg-[#EE855E] hover:bg-[#DF724A] text-white cursor-pointer disabled:opacity-50"
                >
                  {loadingEvent ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Sparkles className="w-4 h-4" />
                  )}
                  <span>Jana Pelan</span>
                </button>
              </div>
              <div className="sm:col-span-12">
                <input
                  type="text"
                  value={eventNotes}
                  onChange={(e) => setEventNotes(e.target.value)}
                  placeholder="Nota tambahan (pilihan): tema warna, menu potluck, lokasi rumah/dewan..."
                  className="w-full px-3.5 py-2 text-sm rounded-xl bg-white dark:bg-[#1A1511] border border-[#EBDCCB] dark:border-[#3A3027] text-[#3B2E26] dark:text-[#F5EDE4]"
                />
              </div>
            </form>

            {safeHub.events.length === 0 ? (
              <p className="text-sm text-[#7A6A5E] dark:text-[#B8A89A]">
                Belum ada majlis dirancang. Masukkan nama majlis di atas untuk AI membina senarai
                semak persediaan.
              </p>
            ) : (
              <div className="space-y-4">
                {safeHub.events.map((evt) => {
                  const doneCount = evt.checklist.filter((c) => c.done).length;
                  return (
                    <div
                      key={evt.id}
                      className="rounded-2xl bg-[#FDF7EE] dark:bg-[#1D1712] border border-[#EFE3D1] dark:border-[#3A3027] p-4 sm:p-5 space-y-3"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <h4 className="font-bold text-base text-[#3B2E26] dark:text-[#F5EDE4]">
                            {evt.title}
                          </h4>
                          <p className="text-xs font-mono text-[#7A6A5E] dark:text-[#B8A89A]">
                            Tarikh: {evt.date} · {evt.guestCount} tetamu · Bajet RM {evt.budgetRM} ·{' '}
                            {doneCount}/{evt.checklist.length} siap
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateHub((prev) => ({
                              ...prev,
                              events: prev.events.filter((x) => x.id !== evt.id),
                            }))
                          }
                          className="text-[#CEBEB0] hover:text-[#C45342] p-1 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      {evt.notes && (
                        <p className="text-xs sm:text-sm text-[#5A4B40] dark:text-[#D4C5B9]">
                          {evt.notes}
                        </p>
                      )}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        {evt.checklist.map((chk) => (
                          <button
                            key={chk.id}
                            type="button"
                            onClick={() =>
                              onUpdateHub((prev) => ({
                                ...prev,
                                events: prev.events.map((eItem) =>
                                  eItem.id !== evt.id
                                    ? eItem
                                    : {
                                        ...eItem,
                                        checklist: eItem.checklist.map((cItem) =>
                                          cItem.id === chk.id
                                            ? { ...cItem, done: !cItem.done }
                                            : cItem
                                        ),
                                      }
                                ),
                              }))
                            }
                            className="flex items-center gap-2.5 text-left p-2.5 rounded-xl bg-white dark:bg-[#231C16] border border-[#EFE3D1] dark:border-[#3A3027] cursor-pointer"
                          >
                            {chk.done ? (
                              <CheckCircle2 className="w-4 h-4 text-[#6FA69A] shrink-0" />
                            ) : (
                              <Circle className="w-4 h-4 text-[#B4A394] shrink-0" />
                            )}
                            <span
                              className={`text-xs sm:text-sm ${
                                chk.done
                                  ? 'line-through text-[#A19184]'
                                  : 'text-[#3B2E26] dark:text-[#F5EDE4]'
                              }`}
                            >
                              {chk.label}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: MEMORI KELUARGA (Module 10: Family Memory Vault) */}
      {activeCat === 'memori' && (
        <div className="bg-[#FFF9F1] dark:bg-[#231C16] border border-[#EFE3D1] dark:border-[#3A3027] rounded-3xl p-5 sm:p-6 space-y-5">
          <div>
            <h3 className="font-display text-lg font-bold text-[#3B2E26] dark:text-[#F5EDE4] flex items-center gap-2">
              <Heart className="w-5 h-5 text-[#EE855E]" />
              <span>Family Memory Vault</span>
            </h3>
            <p className="text-xs sm:text-sm text-[#7A6A5E] dark:text-[#B8A89A]">
              Simpan gambar, cerita dan momen berharga keluarga tersusun mengikut tarikh &amp; tag.
            </p>
          </div>

          <form onSubmit={handleSaveMemory} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <input
                type="text"
                value={memTitle}
                onChange={(e) => setMemTitle(e.target.value)}
                placeholder="Tajuk kenangan (cth: Hari Pertama Sekolah Aisyah)"
                className="sm:col-span-5 px-3.5 py-2 text-sm rounded-xl bg-white dark:bg-[#1A1511] border border-[#EBDCCB] dark:border-[#3A3027] text-[#3B2E26] dark:text-[#F5EDE4]"
              />
              <input
                type="date"
                value={memDate}
                onChange={(e) => setMemDate(e.target.value)}
                className="sm:col-span-3 px-3 py-2 text-sm rounded-xl bg-white dark:bg-[#1A1511] border border-[#EBDCCB] dark:border-[#3A3027] text-[#3B2E26] dark:text-[#F5EDE4]"
              />
              <input
                type="text"
                value={memTags}
                onChange={(e) => setMemTags(e.target.value)}
                placeholder="Tag (cth: Percutian, Hari Jadi)"
                className="sm:col-span-4 px-3.5 py-2 text-sm rounded-xl bg-white dark:bg-[#1A1511] border border-[#EBDCCB] dark:border-[#3A3027] text-[#3B2E26] dark:text-[#F5EDE4]"
              />
            </div>
            <textarea
              rows={2}
              value={memStory}
              onChange={(e) => setMemStory(e.target.value)}
              placeholder="Catatkan cerita atau dialog comel yang ingin dikenang..."
              className="w-full px-3.5 py-2.5 text-sm rounded-2xl bg-white dark:bg-[#1A1511] border border-[#EBDCCB] dark:border-[#3A3027] text-[#3B2E26] dark:text-[#F5EDE4]"
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={memCameraRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleMemoryPhotoSelect}
                  className="hidden"
                />
                <input
                  ref={memFileRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/*"
                  onChange={handleMemoryPhotoSelect}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => memCameraRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 min-h-[44px] text-sm font-semibold rounded-xl bg-[#6FA69A] hover:bg-[#5B9185] text-white cursor-pointer"
                >
                  <Camera className="w-4 h-4" />
                  <span>Ambil Foto</span>
                </button>
                <button
                  type="button"
                  onClick={() => memFileRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 min-h-[44px] text-sm font-semibold rounded-xl bg-[#FDF7EE] dark:bg-[#2E251D] border border-[#EBDCCB] dark:border-[#3A3027] text-[#5A4B40] dark:text-[#F5EDE4] cursor-pointer"
                >
                  <ImagePlus className="w-4 h-4 text-[#6FA69A]" />
                  <span>{memPhotoUrl ? 'Tukar Gambar' : 'Pilih Galeri'}</span>
                </button>
                {memPhotoUrl && (
                  <Image
                    src={memPhotoUrl}
                    alt="Pratonton kenangan"
                    width={44}
                    height={44}
                    referrerPolicy="no-referrer"
                    className="w-11 h-11 rounded-xl object-cover border border-[#EBDCCB]"
                  />
                )}
              </div>
              <button
                type="submit"
                disabled={!memTitle.trim() && !memStory.trim()}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold rounded-xl bg-[#EE855E] hover:bg-[#DF724A] text-white cursor-pointer disabled:opacity-50"
              >
                <Plus className="w-4 h-4" />
                <span>Simpan Kenangan</span>
              </button>
            </div>
          </form>

          {allMemoryTags.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setMemFilterTag('semua')}
                className={`px-3 py-1 rounded-xl text-xs font-semibold cursor-pointer ${
                  memFilterTag === 'semua'
                    ? 'bg-[#3B2E26] dark:bg-[#EE855E] text-white'
                    : 'bg-[#FDF7EE] dark:bg-[#2E251D] text-[#6B5A4E] dark:text-[#B8A89A]'
                }`}
              >
                Semua ({safeHub.memories.length})
              </button>
              {allMemoryTags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setMemFilterTag(tag)}
                  className={`px-3 py-1 rounded-xl text-xs font-semibold cursor-pointer ${
                    memFilterTag === tag
                      ? 'bg-[#3B2E26] dark:bg-[#EE855E] text-white'
                      : 'bg-[#FDF7EE] dark:bg-[#2E251D] text-[#6B5A4E] dark:text-[#B8A89A]'
                  }`}
                >
                  #{tag}
                </button>
              ))}
            </div>
          )}

          {filteredMemories.length === 0 ? (
            <p className="text-sm text-[#7A6A5E] dark:text-[#B8A89A]">
              Belum ada kenangan disimpan. Mulakan dengan menyimpan foto atau cerita keluarga hari
              ini.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredMemories.map((mem) => (
                <article
                  key={mem.id}
                  className="rounded-2xl overflow-hidden bg-[#FDF7EE] dark:bg-[#1D1712] border border-[#EFE3D1] dark:border-[#3A3027] flex flex-col"
                >
                  {mem.photoDataUrl && (
                    <div className="relative w-full h-44 bg-[#EFE3D1] dark:bg-[#2A221B]">
                      <Image
                        src={mem.photoDataUrl}
                        alt={mem.title}
                        fill
                        referrerPolicy="no-referrer"
                        className="object-cover"
                      />
                    </div>
                  )}
                  <div className="p-4 space-y-2 flex-1 flex flex-col justify-between">
                    <div className="space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="font-bold text-sm text-[#3B2E26] dark:text-[#F5EDE4]">
                          {mem.title}
                        </h4>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateHub((prev) => ({
                              ...prev,
                              memories: prev.memories.filter((x) => x.id !== mem.id),
                            }))
                          }
                          className="text-[#CEBEB0] hover:text-[#C45342] p-0.5 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <p className="text-xs font-mono text-[#8C7B6E] dark:text-[#9E8F82]">
                        {mem.date}
                      </p>
                      <p className="text-sm text-[#5A4B40] dark:text-[#D4C5B9] leading-relaxed">
                        {mem.story}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-1.5 pt-2">
                      {mem.tags.map((tag) => (
                        <span
                          key={tag}
                          className="px-2 py-0.5 rounded-lg text-xs font-medium bg-[#FCE7B8]/70 dark:bg-[#3A2E1E] text-[#8B5C15] dark:text-[#F2C97D]"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
