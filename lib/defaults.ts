import type { AiModelId, FamilyHomeHubState, MorningAppState, PlanTier } from './types';

export interface CityPreset {
  name: string;
  lat: number;
  lon: number;
}

export interface AiModelOption {
  id: AiModelId;
  label: string;
  shortLabel: string;
  tagline: string;
  estimatedCostPerClickRM: string;
  speedLabel: string;
  recommendedPlan: PlanTier;
}

export const AI_MODEL_CATALOG: AiModelOption[] = [
  {
    id: 'gemini-3.5-flash-lite',
    label: 'Gemini 3.5 Flash Lite',
    shortLabel: '3.5 Flash Lite',
    tagline: 'Sangat pantas & paling jimat token untuk susunan rutin harian.',
    estimatedCostPerClickRM: '~RM 0.005 / klik',
    speedLabel: 'Ultra Pantas',
    recommendedPlan: 'percuma',
  },
  {
    id: 'gemini-4-hydrogen',
    label: 'Gemini 4 Hydrogen',
    shortLabel: '4 Hydrogen',
    tagline: 'Lebih teliti untuk pelarasan jadual kompleks, trafik live & carian web.',
    estimatedCostPerClickRM: '~RM 0.02 / klik',
    speedLabel: 'Pintar & Seimbang',
    recommendedPlan: 'peribadi',
  },
];

export interface FamilyHomeModuleSpec {
  id: string;
  name: string;
  description: string;
  problemSolved: string;
  group: 'keluarga' | 'anak' | 'rumah' | 'kenangan';
}

export const FAMILY_HOME_MODULES: FamilyHomeModuleSpec[] = [
  {
    id: 'ai_family_manager',
    name: 'AI Family Manager',
    description: 'Menyelaraskan aktiviti semua ahli keluarga.',
    problemSolved: 'Jadual keluarga bercanggah.',
    group: 'keluarga',
  },
  {
    id: 'children_learning',
    name: "Children's Learning Assistant",
    description: 'Menyediakan latihan pembelajaran mengikut umur dan tahap.',
    problemSolved: 'Sukar membimbing anak belajar.',
    group: 'anak',
  },
  {
    id: 'parenting_activity',
    name: 'AI Parenting Activity Planner',
    description: 'Mencadangkan aktiviti keluarga mengikut masa dan bajet.',
    problemSolved: 'Kurang idea aktiviti anak.',
    group: 'anak',
  },
  {
    id: 'chore_manager',
    name: 'Household Chore Manager',
    description: 'Membahagikan kerja rumah secara adil.',
    problemSolved: 'Kerja rumah tidak tersusun.',
    group: 'rumah',
  },
  {
    id: 'shopping_coordinator',
    name: 'Family Shopping Coordinator',
    description: 'Menggabungkan senarai barang semua ahli keluarga.',
    problemSolved: 'Pembelian bertindih.',
    group: 'rumah',
  },
  {
    id: 'home_repair',
    name: 'Home Repair Assistant',
    description: 'Mengenal pasti masalah rumah daripada penerangan atau gambar.',
    problemSolved: 'Tidak tahu langkah pembaikan awal.',
    group: 'rumah',
  },
  {
    id: 'cleaning_planner',
    name: 'Home Cleaning Planner',
    description: 'Membina jadual pembersihan rumah.',
    problemSolved: 'Rumah tidak diselenggara secara konsisten.',
    group: 'rumah',
  },
  {
    id: 'event_planner',
    name: 'Family Event Planner',
    description: 'Mengurus majlis dan perjumpaan keluarga.',
    problemSolved: 'Sukar mengurus persediaan majlis.',
    group: 'keluarga',
  },
  {
    id: 'screen_time_coach',
    name: "Children's Screen Time Coach",
    description: 'Membantu ibu bapa menyusun rutin penggunaan skrin.',
    problemSolved: 'Penggunaan peranti tidak terkawal.',
    group: 'anak',
  },
  {
    id: 'memory_vault',
    name: 'Family Memory Vault',
    description: 'Menyimpan gambar, cerita dan kenangan keluarga.',
    problemSolved: 'Kenangan keluarga berselerak.',
    group: 'kenangan',
  },
];

export const INITIAL_FAMILY_HOME_HUB: FamilyHomeHubState = {
  chores: [],
  shopping: [],
  cleaning: [],
  events: [],
  screenRules: [],
  memories: [],
  lastLearningPlan: null,
  lastParentingIdeas: [],
  lastRepairDiagnosis: null,
  monthlyHouseholdBudgetRM: 1200,
  starGoalTarget: 20,
  starRewardLabel: 'Pilih filem & snek hujung minggu',
  redeemedStars: 0,
};

export interface SubscriptionPlanSpec {
  id: PlanTier;
  name: string;
  priceLabel: string;
  priceRM: number;
  annualMonthlyRM: number;
  annualTotalRM: number;
  annualSavingsRM: number;
  annualSavingsPct: number;
  billingCycle: string;
  badge?: string;
  hasGoogleAds: boolean;
  dailyAdSlots: number;
  description: string;
  dailyAiLimit: number;
  maxFamilyMembers: number;
  deepResearchQuota: number;
  estimatedMonthlyTokenCostRM: number;
  estimatedMonthlyAdRevRM: number;
  allowedModels: AiModelId[];
  features: string[];
  accentBg: string;
  accentBorder: string;
}

export interface PlayStoreMarketRate {
  region: string;
  currency: string;
  symbol: string;
  fxFromMyr: number;
  proMonthlyLabel: string;
  proAnnualLabel: string;
  proAnnualMonthlyEq: string;
  keluargaMonthlyLabel: string;
  keluargaAnnualLabel: string;
  keluargaAnnualMonthlyEq: string;
}

export const GOOGLE_PLAY_GLOBAL_MARKETS: PlayStoreMarketRate[] = [
  {
    region: 'Malaysia',
    currency: 'MYR',
    symbol: 'RM',
    fxFromMyr: 1,
    proMonthlyLabel: 'RM 29.90',
    proAnnualLabel: 'RM 288 / thn',
    proAnnualMonthlyEq: 'RM 24.00/bln',
    keluargaMonthlyLabel: 'RM 69.00',
    keluargaAnnualLabel: 'RM 660 / thn',
    keluargaAnnualMonthlyEq: 'RM 55.00/bln',
  },
  {
    region: 'AS & Global',
    currency: 'USD',
    symbol: '$',
    fxFromMyr: 0.225,
    proMonthlyLabel: '$4.99',
    proAnnualLabel: '$41.99 / thn',
    proAnnualMonthlyEq: '$3.50/bln',
    keluargaMonthlyLabel: '$10.99',
    keluargaAnnualLabel: '$107.99 / thn',
    keluargaAnnualMonthlyEq: '$9.00/bln',
  },
  {
    region: 'Singapura',
    currency: 'SGD',
    symbol: 'S$',
    fxFromMyr: 0.3,
    proMonthlyLabel: 'S$5.98',
    proAnnualLabel: 'S$53.98 / thn',
    proAnnualMonthlyEq: 'S$4.50/bln',
    keluargaMonthlyLabel: 'S$13.98',
    keluargaAnnualLabel: 'S$143.98 / thn',
    keluargaAnnualMonthlyEq: 'S$12.00/bln',
  },
  {
    region: 'Indonesia',
    currency: 'IDR',
    symbol: 'Rp',
    fxFromMyr: 3550,
    proMonthlyLabel: 'Rp 69.000',
    proAnnualLabel: 'Rp 624.000 / thn',
    proAnnualMonthlyEq: 'Rp 52.000/bln',
    keluargaMonthlyLabel: 'Rp 159.000',
    keluargaAnnualLabel: 'Rp 1.668.000 / thn',
    keluargaAnnualMonthlyEq: 'Rp 139.000/bln',
  },
  {
    region: 'Eropah',
    currency: 'EUR',
    symbol: '€',
    fxFromMyr: 0.21,
    proMonthlyLabel: '€4.49',
    proAnnualLabel: '€39.99 / thn',
    proAnnualMonthlyEq: '€3.33/bln',
    keluargaMonthlyLabel: '€9.99',
    keluargaAnnualLabel: '€99.99 / thn',
    keluargaAnnualMonthlyEq: '€8.33/bln',
  },
  {
    region: 'United Kingdom',
    currency: 'GBP',
    symbol: '£',
    fxFromMyr: 0.18,
    proMonthlyLabel: '£3.99',
    proAnnualLabel: '£35.99 / thn',
    proAnnualMonthlyEq: '£3.00/bln',
    keluargaMonthlyLabel: '£8.99',
    keluargaAnnualLabel: '£89.99 / thn',
    keluargaAnnualMonthlyEq: '£7.50/bln',
  },
];

export const TOKEN_AND_AD_UNIT_ECONOMICS = {
  usdToMyr: 4.45,
  flashLiteCostPerCallRM: 0.0022,
  multimodalCostPerCallRM: 0.0145,
  ttsCostPerBriefingRM: 0.018,
  mapsCostPerCheckRM: 0.022,
  defaultAdEcpmRM: 12.0,
  defaultAdImpressionsPerDay: 8,
  activeDaysPerMonth: 30,
  paymentGatewayFeePct: 3.0,
  googlePlaySubFeePct: 15.0,
  defaultTargetMarginPct: 65,
};

/**
 * Migrates cached legacy prices (19.90 / 15 / 45 / 39) from older localStorage or Firestore
 * workspaces to the current token-safe pricing (29.90 / 24 / 69 / 55) without resetting user data.
 */
export function normalizeCustomPlanPrices(
  raw?: Partial<{
    percuma: number;
    peribadi: number;
    peribadiAnnual: number;
    keluarga: number;
    keluargaAnnual: number;
    billingCycle: 'tahunan' | 'bulanan';
    freeDailyAds: number;
  }> | null
) {
  const isLegacyPro = !raw?.peribadi || raw.peribadi <= 20;
  const isLegacyProAnnual = !raw?.peribadiAnnual || raw.peribadiAnnual <= 16;
  const isLegacyFamily = !raw?.keluarga || raw.keluarga <= 46;
  const isLegacyFamilyAnnual = !raw?.keluargaAnnual || raw.keluargaAnnual <= 40;

  return {
    percuma: 0,
    peribadi: isLegacyPro ? 29.9 : raw.peribadi!,
    peribadiAnnual: isLegacyProAnnual ? 24 : raw.peribadiAnnual!,
    keluarga: isLegacyFamily ? 69 : raw.keluarga!,
    keluargaAnnual: isLegacyFamilyAnnual ? 55 : raw.keluargaAnnual!,
    billingCycle: (raw?.billingCycle === 'bulanan' ? 'bulanan' : 'tahunan') as 'tahunan' | 'bulanan',
    freeDailyAds: Math.max(1, Math.min(12, Math.round(raw?.freeDailyAds ?? 8))),
  };
}

export const SUBSCRIPTION_PLANS: SubscriptionPlanSpec[] = [
  {
    id: 'percuma',
    name: 'Biasa',
    priceLabel: 'RM 0',
    priceRM: 0,
    annualMonthlyRM: 0,
    annualTotalRM: 0,
    annualSavingsRM: 0,
    annualSavingsPct: 0,
    billingCycle: '/ bulan',
    badge: '8 Iklan Google / Hari',
    hasGoogleAds: true,
    dailyAdSlots: 8,
    description:
      'Kekal percuma dengan ritual harian tanpa had dan 3 panggilan AI ringkas sehari.',
    dailyAiLimit: 3,
    maxFamilyMembers: 1,
    deepResearchQuota: 0,
    estimatedMonthlyTokenCostRM: 0.25,
    estimatedMonthlyAdRevRM: 2.88,
    allowedModels: ['gemini-3.5-flash-lite'],
    features: [
      'Ritual 3 Waktu, Jadual DD/MM, amaran 30m & graf 7 hari',
      '3 panggilan AI ringkas sehari (0 iklan pada Pro & Keluarga)',
      'Senarai beli-belah, kerja rumah & cuaca lokasi langsung',
      '8 slot iklan Google ringan sehari',
      'Simpanan tempatan + sandaran akaun Google',
    ],
    accentBg: 'bg-[#DFEAD9]',
    accentBorder: 'border-[#CEE0C6]',
  },
  {
    id: 'peribadi',
    name: 'Pro',
    priceLabel: 'RM 24',
    priceRM: 29.9,
    annualMonthlyRM: 24,
    annualTotalRM: 288,
    annualSavingsRM: 70.8,
    annualSavingsPct: 20,
    billingCycle: '/ bulan',
    badge: 'Paling Popular · Jimat 20%',
    hasGoogleAds: false,
    dailyAdSlots: 0,
    description:
      '100% bebas iklan dengan kuota AI harian yang selesa, trafik Peta Live & Google Calendar.',
    dailyAiLimit: 25,
    maxFamilyMembers: 1,
    deepResearchQuota: 5,
    estimatedMonthlyTokenCostRM: 3.9,
    estimatedMonthlyAdRevRM: 0,
    allowedModels: ['gemini-3.5-flash-lite', 'gemini-4-hydrogen'],
    features: [
      '100% Bebas Iklan di seluruh aplikasi',
      '25 panggilan AI sehari + 5 Deep Research sebulan',
      'Suara-ke-jadual, analisis foto dapur & Ringkasan Audio AI',
      'Trafik Peta Live automatik + segerak 2 hala Google Calendar',
      'Jimat RM 70.80 setahun (RM 288/thn) dengan langganan Tahunan',
    ],
    accentBg: 'bg-[#FAD7C7]',
    accentBorder: 'border-[#F2C5B0]',
  },
  {
    id: 'keluarga',
    name: 'Keluarga',
    priceLabel: 'RM 55',
    priceRM: 69,
    annualMonthlyRM: 55,
    annualTotalRM: 660,
    annualSavingsRM: 168,
    annualSavingsPct: 20,
    billingCycle: '/ bulan',
    badge: '6 Ahli · 10 Modul Lengkap',
    hasGoogleAds: false,
    dailyAdSlots: 0,
    description:
      'Suite lengkap Keluarga, Anak & Rumah Tangga bebas iklan untuk sehingga 6 ahli seisi rumah.',
    dailyAiLimit: 60,
    maxFamilyMembers: 6,
    deepResearchQuota: 12,
    estimatedMonthlyTokenCostRM: 9.8,
    estimatedMonthlyAdRevRM: 0,
    allowedModels: ['gemini-3.5-flash-lite', 'gemini-4-hydrogen'],
    features: [
      'Sehingga 6 ahli keluarga segerak awan (hanya RM 9.17/ahli)',
      '60 panggilan AI sehari dikongsi + 12 Deep Research sebulan',
      '5 diagnosis foto pembaikan rumah sebulan',
      '10 modul penuh: anak belajar, kerja rumah, bintang ganjaran & bajet RM',
      'Jimat RM 168 setahun (RM 660/thn) dengan langganan Tahunan',
    ],
    accentBg: 'bg-[#FCE7B8]',
    accentBorder: 'border-[#F2D79A]',
  },
];

export const MALAYSIA_CITIES: CityPreset[] = [
  { name: 'Bukit Mertajam, Pulau Pinang', lat: 5.363, lon: 100.4667 },
  { name: 'George Town, Pulau Pinang', lat: 5.4141, lon: 100.3288 },
  { name: 'Butterworth, Pulau Pinang', lat: 5.3991, lon: 100.3638 },
  { name: 'Kuala Lumpur', lat: 3.139, lon: 101.6869 },
  { name: 'Shah Alam', lat: 3.0733, lon: 101.5185 },
  { name: 'Putrajaya', lat: 2.9264, lon: 101.6964 },
  { name: 'Ipoh', lat: 4.5975, lon: 101.0901 },
  { name: 'Johor Bahru', lat: 1.4927, lon: 103.7414 },
  { name: 'Kota Kinabalu', lat: 5.9804, lon: 116.0735 },
  { name: 'Kuching', lat: 1.5533, lon: 110.3592 },
  { name: 'Singapore', lat: 1.3521, lon: 103.8198 },
  { name: 'Jakarta, Indonesia', lat: -6.2088, lon: 106.8456 },
  { name: 'Tokyo, Japan', lat: 35.6762, lon: 139.6503 },
  { name: 'Seoul, South Korea', lat: 37.5665, lon: 126.978 },
  { name: 'London, UK', lat: 51.5072, lon: -0.1276 },
  { name: 'New York, USA', lat: 40.7128, lon: -74.006 },
  { name: 'Dubai, UAE', lat: 25.2048, lon: 55.2708 },
  { name: 'Riyadh, Saudi Arabia', lat: 24.7136, lon: 46.6753 },
  { name: 'Paris, France', lat: 48.8566, lon: 2.3522 },
  { name: 'Madrid, Spain', lat: 40.4168, lon: -3.7038 },
  { name: 'New Delhi, India', lat: 28.6139, lon: 77.209 },
  { name: 'Sydney, Australia', lat: -33.8688, lon: 151.2093 },
];

export const INITIAL_APP_STATE: MorningAppState = {
  userName: '',
  language: 'ms',
  autoDynamicSchedule: true,
  alertsEnabled: true,
  defaultAlertMinutes: 30,
  planTier: 'percuma',
  customPlanPrices: {
    percuma: 0,
    peribadi: 29.9,
    peribadiAnnual: 24,
    keluarga: 69,
    keluargaAnnual: 55,
    billingCycle: 'tahunan',
    freeDailyAds: 8,
  },
  uiPreferences: {
    themeMode: 'auto',
    onboardingCompleted: false,
    browserNotificationsEnabled: false,
    adImpressionsDate: '',
    adImpressionsCount: 1,
  },
  weeklyMetrics: [],
  familyHomeHub: INITIAL_FAMILY_HOME_HUB,
  preferredModel: 'gemini-3.5-flash-lite',
  aiUsageDate: '2026-12-18',
  aiUsageCount: 0,
  familyRoomId: '',
  familyRoomName: '',
  schedule: [],
  carryItems: [],
  hygieneItems: [],
  familyTasks: [],
  energy: {
    pagi: 'tinggi',
    tengahHari: 'sederhana',
    petang: 'rendah',
    bedTime: '23:00',
    firstCommitment: '08:00',
    recommendedWake: '06:30',
    wakeAdvice: '',
  },
  departure: {
    origin: '',
    destination: '',
    arrivalTime: '09:00',
    travelMinutes: 25,
    traffic: 'lancar',
    prepBufferMinutes: 15,
    liveTraffic: null,
  },
  motivation: {
    goal: '',
    message: '',
    focusAction: '',
    updatedAt: '',
  },
  outfitActivity: 'Pejabat / Smart Casual',
  outfitSuggestion: null,
  breakfastBudgetRM: 0,
  breakfastIngredients: '',
  breakfastStyle: 'Cepat & Tinggi Protein (<15 min)',
  breakfastOptions: [],
  researchHistory: [],
};

export const DEMO_SAMPLE_STATE: MorningAppState = {
  userName: 'Firdaus',
  language: 'ms',
  autoDynamicSchedule: true,
  alertsEnabled: true,
  defaultAlertMinutes: 30,
  planTier: 'keluarga',
  familyHomeHub: INITIAL_FAMILY_HOME_HUB,
  preferredModel: 'gemini-3.5-flash-lite',
  aiUsageDate: '2026-12-18',
  aiUsageCount: 0,
  familyRoomId: '',
  familyRoomName: 'Keluarga Pagi',
  schedule: [
    {
      id: 'sch-1',
      time: '07:15',
      endTime: '07:45',
      title: 'Rutin pagi & penjagaan diri',
      category: 'rutin',
      priority: 'biasa',
      energyRequired: 'rendah',
      completed: false,
      notes: 'Minum air suam 500ml, mandi, dan bersiap.',
    },
    {
      id: 'sch-2',
      time: '08:00',
      endTime: '08:30',
      title: 'Sarapan',
      category: 'rutin',
      priority: 'biasa',
      energyRequired: 'rendah',
      completed: false,
      notes: 'Sarapan ringkas tinggi protein untuk tenaga stabil.',
    },
    {
      id: 'sch-3',
      time: '09:00',
      endTime: '11:30',
      title: 'Tugasan utama',
      category: 'kerja',
      priority: 'utama',
      energyRequired: 'tinggi',
      completed: false,
      notes: 'Fokus mendalam ketika tenaga pagi di kemuncak.',
      reminderEnabled: true,
      reminderMinutesBefore: 30,
    },
  ],
  carryItems: [
    { id: 'car-1', label: 'Telefon', checked: false },
    { id: 'car-2', label: 'Dompet', checked: false },
    { id: 'car-3', label: 'Kunci', checked: false },
  ],
  hygieneItems: [
    {
      id: 'hyg-1',
      label: 'Gosok gigi & kumur pagi',
      timeOfDay: 'pagi',
      completedToday: false,
      streak: 3,
      history7Days: [true, true, true, false, false, false, false],
    },
    {
      id: 'hyg-2',
      label: 'Minum 500ml air kosong',
      timeOfDay: 'pagi',
      completedToday: false,
      streak: 2,
      history7Days: [true, true, false, false, false, false, false],
    },
  ],
  familyTasks: [
    {
      id: 'fam-1',
      memberName: 'Ayah',
      role: 'Kerja Pejabat',
      time: '06:30',
      endTime: '06:55',
      task: 'Mandi & bersiap ke pejabat',
      resource: 'bilik_air',
      done: false,
    },
    {
      id: 'fam-2',
      memberName: 'Ibu',
      role: 'Penyediaan Pagi',
      time: '06:45',
      endTime: '07:20',
      task: 'Sediakan sarapan & bekal anak',
      resource: 'dapur',
      done: false,
    },
  ],
  energy: {
    pagi: 'tinggi',
    tengahHari: 'sederhana',
    petang: 'rendah',
    bedTime: '23:00',
    firstCommitment: '08:00',
    recommendedWake: '06:30',
    wakeAdvice:
      'Tidur jam 23:00 memberi 5 kitaran tidur penuh (7 jam 30 minit) jika bangun pada 06:30.',
    peakStart: '08:30',
    peakEnd: '11:30',
    autoSyncPeakWithSleep: true,
  },
  departure: {
    origin: '',
    destination: 'George Town, Pulau Pinang',
    arrivalTime: '09:00',
    travelMinutes: 25,
    traffic: 'sederhana',
    prepBufferMinutes: 15,
    liveTraffic: null,
  },
  motivation: {
    goal: 'Menyiapkan tugasan utama lebih awal tanpa tekanan.',
    message:
      'Mulakan pagi dengan satu tugasan paling penting supaya momentum kekal tenang sepanjang hari.',
    focusAction: 'Fokus 30 minit pertama tanpa gangguan notifikasi telefon.',
    updatedAt: 'Hari ini',
  },
  outfitActivity: 'Pejabat / Smart Casual',
  outfitSuggestion: null,
  breakfastBudgetRM: 10,
  breakfastIngredients: 'Telur, roti, oat, buah-buahan',
  breakfastStyle: 'Cepat & Tinggi Protein (<15 min)',
  breakfastOptions: [],
  researchHistory: [],
};

export interface WorkflowModuleSpec {
  id: string;
  phase: string;
  name: string;
  problem: string;
  solution: string;
  output: string;
  navTarget: 'ringkasan' | 'jadual' | 'persediaan' | 'rutin_keluarga' | 'penyelidikan';
}

export const WORKFLOW_MODULES: WorkflowModuleSpec[] = [
  {
    id: 'm1',
    phase: 'Fasa 1 · Bangun',
    name: 'Smart Wake-Up Planner',
    problem: 'Sukar mengurus waktu bangun dan rasa letih awal pagi.',
    solution: 'Kira kitaran tidur 90 minit berdasarkan waktu tidur dan komitmen pertama.',
    output: 'Waktu bangun optimum & penampan persediaan pagi.',
    navTarget: 'jadual',
  },
  {
    id: 'm2',
    phase: 'Fasa 1 · Bangun',
    name: 'Morning Motivation AI',
    problem: 'Hilang motivasi dan hala tuju untuk memulakan hari.',
    solution: 'Hasilkan pesanan fokus harian yang dipadankan dengan matlamat peribadi.',
    output: '1 pesanan motivasi + 1 tindakan pemula berimpak tinggi.',
    navTarget: 'ringkasan',
  },
  {
    id: 'm3',
    phase: 'Fasa 2 · Rutin & Rumah',
    name: 'Personal Hygiene Tracker',
    problem: 'Terlupa atau tidak konsisten dalam rutin penjagaan diri.',
    solution: 'Senarai semak harian dengan penjejak konsistensi 7 hari.',
    output: 'Peratusan siap rutin & rekod streak harian.',
    navTarget: 'rutin_keluarga',
  },
  {
    id: 'm4',
    phase: 'Fasa 2 · Keluarga, Anak & Rumah',
    name: 'Suite 10 Modul Keluarga, Anak & Rumah Tangga',
    problem: 'Jadual bercanggah, pembelajaran anak, kerja rumah, belanja bertindih & pembaikan rumah.',
    solution:
      'AI Family Manager, Learning Assistant, Parenting Planner, Chore Manager, Shopping Coordinator, Home Repair (Foto/Teks), Cleaning, Event, Screen Time Coach & Memory Vault.',
    output: 'Pengurusan keluarga, anak dan rumah tangga tersusun dalam satu ruang kerja.',
    navTarget: 'rutin_keluarga',
  },
  {
    id: 'm5',
    phase: 'Fasa 3 · Persediaan',
    name: 'Daily Weather Outfit AI',
    problem: 'Sukar memilih pakaian sesuai dengan cuaca dan aktiviti.',
    solution: 'Gabungkan data cuaca masa nyata mengikut lokasi dengan jenis aktiviti.',
    output: 'Cadangan baju, seluar, kasut, fabrik & aksesori cuaca.',
    navTarget: 'persediaan',
  },
  {
    id: 'm6',
    phase: 'Fasa 3 · Persediaan',
    name: 'AI Breakfast Planner',
    problem: 'Tidak tahu mahu makan apa pada waktu pagi.',
    solution: 'Cadangkan menu sarapan mengikut bajet RM, bahan di dapur dan gaya pemakanan.',
    output: '2-3 pilihan menu lengkap kos, masa dan langkah ringkas.',
    navTarget: 'persediaan',
  },
  {
    id: 'm7',
    phase: 'Fasa 4 · Perancangan Kerja',
    name: 'AI Morning Assistant & Daily Schedule',
    problem: 'Tidak tahu perkara yang perlu dibuat dan jadual tidak tersusun.',
    solution: 'Paparan satu skrin dengan susunan masa automatik dan pelarasan segera.',
    output: 'Garis masa harian dinamik + senarai barang dibawa.',
    navTarget: 'ringkasan',
  },
  {
    id: 'm8',
    phase: 'Fasa 4 · Perancangan Kerja',
    name: 'Daily Energy Planner',
    problem: 'Tenaga harian tidak seimbang dengan beban kerja.',
    solution: 'Padankan tugasan berat pada waktu tenaga puncak dan tugasan ringan bila letih.',
    output: 'Agihan beban kerja seimbang mengikut profil tenaga.',
    navTarget: 'jadual',
  },
  {
    id: 'm9',
    phase: 'Fasa 5 · Bertolak',
    name: 'Smart Departure Assistant',
    problem: 'Sering terlewat keluar rumah kerana kurang anggaran masa.',
    solution: 'Kira waktu bertolak berdasarkan masa tiba, trafik dan penampan persediaan.',
    output: 'Waktu keluar tepat & semakan akhir barang dibawa.',
    navTarget: 'persediaan',
  },
  {
    id: 'm10',
    phase: 'Bonus · Penyelidikan',
    name: 'Tanya & Penyelidikan Mendalam AI Terbuka',
    problem: 'Perlukan jawapan tepat untuk apa sahaja soalan kerja, bisnes, keluarga atau ilmu.',
    solution: 'Penyelidikan web autonomi pelbagai langkah berserta sumber rujukan sahih.',
    output: 'Laporan berstruktur dengan sitasi pautan web terus dalam ruang kerja.',
    navTarget: 'penyelidikan',
  },
];

export const BONUS_IDEAS = [
  {
    title: 'Mod "Hujan Mengejut" Automatik',
    detail:
      'Apabila kebarangkalian hujan melebihi 50%, sistem menambah "Payung" ke senarai barang dibawa dan memanjangkan masa perjalanan bertolak secara automatik.',
  },
  {
    title: 'Suite 10 Modul Keluarga, Anak & Rumah Tangga',
    detail:
      'Merangkumi AI Family Manager, pembelajaran anak, aktiviti keluarga, giliran kerja rumah adil, senarai beli-belah bebas bertindih, diagnosis pembaikan rumah (foto/teks), jadual pembersihan, majlis, skrin anak & arkib kenangan.',
  },
  {
    title: 'Pelarasan Jadual Bahasa Semula Jadi',
    detail:
      'Taip sahaja perubahan seperti "Mesyuarat 09:00 ditunda ke 10:30" dan AI menyusun semula keseluruhan garis masa tanpa membuang tugasan penting.',
  },
  {
    title: 'Penyelidikan Mendalam AI Terbuka',
    detail:
      'Menjawab apa sahaja soalan merentasi semua bidang dengan pilihan gaya Ringkas, Mendalam atau Pelan Tindakan berserta pautan rujukan.',
  },
];

