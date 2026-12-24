export type EnergyLevel = 'rendah' | 'sederhana' | 'tinggi';
export type PriorityLevel = 'utama' | 'biasa';
export type TrafficLevel = 'lancar' | 'sederhana' | 'sesak';
export type FamilyResource = 'bilik_air' | 'dapur' | 'kenderaan' | 'umum';
export type AiModelId = 'gemini-3.5-flash-lite' | 'gemini-4-hydrogen';
export type PlanTier = 'percuma' | 'peribadi' | 'keluarga';
export type ThemeMode = 'auto' | 'light' | 'dark';
export type BillingCycle = 'tahunan' | 'bulanan';
export type ResearchStyle = 'ringkas' | 'mendalam' | 'tindakan';
export type AppLanguage =
  | 'ms'
  | 'en'
  | 'zh'
  | 'zh-TW'
  | 'ar'
  | 'id'
  | 'ta'
  | 'hi'
  | 'th'
  | 'vi'
  | 'tl'
  | 'ja'
  | 'ko'
  | 'es'
  | 'fr'
  | 'de'
  | 'pt'
  | 'it'
  | 'nl'
  | 'ru'
  | 'tr'
  | 'pl'
  | 'sv'
  | 'uk'
  | 'bn'
  | 'ur'
  | 'fa'
  | 'sw';

export interface DynamicScheduleUpdate {
  id: string;
  timestamp: string;
  trigger: 'add' | 'edit' | 'delete' | 'delay' | 'complete' | 'departure' | 'energy' | 'ai';
  summary: string;
  changedIds: string[];
  shiftedCount: number;
}

export type NavSection =
  | 'ringkasan'
  | 'jadual'
  | 'persediaan'
  | 'rutin_keluarga'
  | 'rangka_kerja'
  | 'penyelidikan'
  | 'pelan_tetapan';

export type ScheduleRecurrence = 'sekali' | 'harian' | 'hari_bekerja' | 'hujung_minggu';

export interface ScheduleItem {
  id: string;
  date?: string; // YYYY-MM-DD (displayed as DD/MM)
  time: string;
  endTime: string;
  title: string;
  category: 'rutin' | 'kerja' | 'rehat' | 'keluarga' | 'perjalanan';
  priority: PriorityLevel;
  energyRequired: EnergyLevel;
  completed: boolean;
  needsTravel?: boolean;
  notes?: string;
  reminderEnabled?: boolean;
  reminderMinutesBefore?: number;
  recurrence?: ScheduleRecurrence;
}

export interface CustomPlanPrices {
  percuma: number;
  peribadi: number;
  peribadiAnnual?: number;
  keluarga: number;
  keluargaAnnual?: number;
  billingCycle?: BillingCycle;
  freeDailyAds?: number;
}

export interface UiPreferences {
  themeMode: ThemeMode;
  onboardingCompleted: boolean;
  browserNotificationsEnabled: boolean;
  adImpressionsDate: string;
  adImpressionsCount: number;
}

export interface DailyMetricRecord {
  date: string;
  completedTasks: number;
  totalTasks: number;
  hygieneCompleted: number;
  hygieneTotal: number;
  avgEnergyScore?: number;
}

// --- 10-Module Keluarga, Anak & Rumah Tangga Hub Types ---

export interface ChildLearningExercise {
  childName: string;
  ageYears: number;
  subject: string;
  level: string;
  topicTitle: string;
  parentTip: string;
  questions: Array<{
    question: string;
    hint: string;
    answer: string;
  }>;
  generatedAt: string;
}

export interface ParentingActivityIdea {
  title: string;
  durationLabel: string;
  estimatedBudgetRM: number;
  setting: string;
  materials: string[];
  steps: string;
  learningBenefit: string;
}

export interface HouseholdChoreItem {
  id: string;
  title: string;
  assignee: string;
  frequency: 'harian' | 'mingguan' | 'hujung_minggu';
  effortPoints: number;
  done: boolean;
}

export interface FamilyShoppingItem {
  id: string;
  name: string;
  quantity: string;
  category: string;
  requestedBy: string;
  bought: boolean;
}

export interface HomeRepairDiagnosis {
  issueTitle: string;
  probableCause: string;
  severity: 'rendah' | 'sederhana' | 'tinggi';
  safetyWarning: string;
  toolsNeeded: string[];
  initialSteps: string[];
  whenToCallPro: string;
  analyzedAt: string;
}

export interface HomeCleaningTask {
  id: string;
  room: string;
  task: string;
  daySchedule: string;
  assignee: string;
  done: boolean;
}

export interface FamilyEventItem {
  id: string;
  title: string;
  date: string;
  guestCount: number;
  budgetRM: number;
  notes: string;
  checklist: Array<{
    id: string;
    label: string;
    done: boolean;
  }>;
}

export interface ChildScreenRule {
  id: string;
  childName: string;
  ageYears: number;
  weekdayLimitMins: number;
  weekendLimitMins: number;
  deviceCurfew: string;
  allowedApps: string;
  coachAdvice?: string;
}

export interface FamilyMemoryEntry {
  id: string;
  title: string;
  date: string;
  story: string;
  tags: string[];
  photoDataUrl?: string;
}

export interface FamilyHomeHubState {
  chores: HouseholdChoreItem[];
  shopping: FamilyShoppingItem[];
  cleaning: HomeCleaningTask[];
  events: FamilyEventItem[];
  screenRules: ChildScreenRule[];
  memories: FamilyMemoryEntry[];
  lastLearningPlan: ChildLearningExercise | null;
  lastParentingIdeas: ParentingActivityIdea[];
  lastRepairDiagnosis: HomeRepairDiagnosis | null;
  monthlyHouseholdBudgetRM?: number;
  starGoalTarget?: number;
  starRewardLabel?: string;
  redeemedStars?: number;
}

export interface CarryItem {
  id: string;
  label: string;
  checked: boolean;
  weatherSuggested?: boolean;
}

export interface HygieneItem {
  id: string;
  label: string;
  timeOfDay: 'pagi' | 'petang';
  completedToday: boolean;
  streak: number;
  history7Days: boolean[];
}

export interface FamilyTask {
  id: string;
  memberName: string;
  role: string;
  time: string;
  endTime: string;
  task: string;
  resource: FamilyResource;
  done: boolean;
}

export interface EnergyProfile {
  pagi: EnergyLevel;
  tengahHari: EnergyLevel;
  petang: EnergyLevel;
  bedTime: string;
  firstCommitment: string;
  recommendedWake: string;
  wakeAdvice: string;
  peakStart?: string;
  peakEnd?: string;
  autoSyncPeakWithSleep?: boolean;
}

export interface WeatherData {
  city: string;
  lat: number;
  lon: number;
  tempC: number;
  feelsLikeC: number;
  humidity: number;
  rainChance: number;
  windKmh: number;
  weatherCode: number;
  conditionLabel: string;
  updatedAt: string;
}

export interface ResearchStepLog {
  id: string;
  type: 'thought' | 'search' | 'url' | 'output' | 'system';
  label: string;
  detail?: string;
}

export interface ResearchSource {
  title: string;
  url: string;
}

export interface LiveTrafficResult {
  originLabel: string;
  destinationLabel: string;
  originCoords?: { lat: number; lng: number } | null;
  destinationCoords?: { lat: number; lng: number } | null;
  encodedPolyline?: string | null;
  routeDescription?: string | null;
  dataSource?: 'google_routes' | 'osrm_ai';
  distanceKm: number | null;
  baseDurationMin: number;
  liveDurationMin: number;
  delayMinutes: number;
  trafficLevel: TrafficLevel;
  recommendedDeparture: string;
  trafficSummary: string;
  routeNotes: string;
  sources: ResearchSource[];
  modelUsed: AiModelId;
  checkedAt: string;
}

export interface DepartureConfig {
  origin: string;
  destination: string;
  arrivalTime: string;
  travelMinutes: number;
  traffic: TrafficLevel;
  prepBufferMinutes: number;
  liveTraffic?: LiveTrafficResult | null;
}

export interface OutfitSuggestion {
  top: string;
  bottom: string;
  footwear: string;
  accessories: string[];
  reason: string;
  fabricTip: string;
}

export interface BreakfastOption {
  name: string;
  estimatedCostRM: number;
  prepMinutes: number;
  caloriesApprox: string;
  ingredientsUsed: string[];
  quickSteps: string;
}

export interface NearbyEatery {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  distanceKm: number;
  rating: number | null;
  userRatingCount: number | null;
  openNow: boolean | null;
  primaryType: string;
  priceLevel: string | null;
  googleMapsUri: string | null;
}

export interface IngredientPhotoAnalysis {
  detectedIngredients: string[];
  ingredientCount: number;
  analysisSummary: string;
  options: BreakfastOption[];
  analyzedAt: string;
}

export interface MotivationState {
  goal: string;
  message: string;
  focusAction: string;
  updatedAt: string;
}

export interface ResearchRecord {
  id: string;
  interactionId?: string;
  query: string;
  mode: 'search' | 'deep';
  collaborative?: boolean;
  status: 'idle' | 'planning' | 'awaiting_approval' | 'in_progress' | 'completed' | 'failed';
  planText?: string;
  steps: ResearchStepLog[];
  reportMarkdown: string;
  sources: ResearchSource[];
  error?: string;
  createdAt: string;
}

export interface CalendarEventItem {
  id: string;
  summary: string;
  startTime: string;
  endTime: string;
  location?: string;
  htmlLink?: string;
}

export interface AudioBriefingState {
  script: string;
  audioBase64: string;
  mimeType: string;
  generatedAt: string;
  modelUsed: AiModelId;
}

export interface MorningAppState {
  userName: string;
  language: AppLanguage;
  autoDynamicSchedule: boolean;
  alertsEnabled: boolean;
  defaultAlertMinutes: number;
  planTier: PlanTier;
  customPlanPrices?: CustomPlanPrices;
  uiPreferences?: UiPreferences;
  weeklyMetrics?: DailyMetricRecord[];
  familyHomeHub?: FamilyHomeHubState;
  preferredModel: AiModelId;
  aiUsageDate: string;
  aiUsageCount: number;
  familyRoomId: string;
  familyRoomName: string;
  schedule: ScheduleItem[];
  carryItems: CarryItem[];
  hygieneItems: HygieneItem[];
  familyTasks: FamilyTask[];
  energy: EnergyProfile;
  departure: DepartureConfig;
  motivation: MotivationState;
  outfitActivity: string;
  outfitSuggestion: OutfitSuggestion | null;
  breakfastBudgetRM: number;
  breakfastIngredients: string;
  breakfastStyle: string;
  breakfastOptions: BreakfastOption[];
  researchHistory: ResearchRecord[];
}
