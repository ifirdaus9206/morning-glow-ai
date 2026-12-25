import type { AppLanguage, EnergyLevel, FamilyResource, NavSection, PriorityLevel, TrafficLevel } from './types';

export interface LanguageOption {
  code: AppLanguage;
  nativeName: string;
  englishName: string;
  shortCode: string;
  bcp47: string;
  mapsLang: string;
  dir: 'ltr' | 'rtl';
  aiLanguageName: string;
}

export const GLOBAL_LANGUAGES: LanguageOption[] = [
  { code: 'ms', nativeName: 'Bahasa Melayu', englishName: 'Malay', shortCode: 'BM', bcp47: 'ms-MY', mapsLang: 'ms', dir: 'ltr', aiLanguageName: 'Bahasa Melayu' },
  { code: 'en', nativeName: 'English', englishName: 'English', shortCode: 'EN', bcp47: 'en-US', mapsLang: 'en', dir: 'ltr', aiLanguageName: 'English' },
  { code: 'zh', nativeName: '中文 (简体)', englishName: 'Chinese Simplified', shortCode: '简体', bcp47: 'zh-CN', mapsLang: 'zh-CN', dir: 'ltr', aiLanguageName: 'Simplified Chinese (简体中文)' },
  { code: 'zh-TW', nativeName: '中文 (繁體)', englishName: 'Chinese Traditional', shortCode: '繁體', bcp47: 'zh-TW', mapsLang: 'zh-TW', dir: 'ltr', aiLanguageName: 'Traditional Chinese (繁體中文)' },
  { code: 'ar', nativeName: 'العربية', englishName: 'Arabic', shortCode: 'عربي', bcp47: 'ar-SA', mapsLang: 'ar', dir: 'rtl', aiLanguageName: 'Arabic (العربية)' },
  { code: 'id', nativeName: 'Bahasa Indonesia', englishName: 'Indonesian', shortCode: 'ID', bcp47: 'id-ID', mapsLang: 'id', dir: 'ltr', aiLanguageName: 'Bahasa Indonesia' },
  { code: 'ta', nativeName: 'தமிழ்', englishName: 'Tamil', shortCode: 'TA', bcp47: 'ta-IN', mapsLang: 'ta', dir: 'ltr', aiLanguageName: 'Tamil (தமிழ்)' },
  { code: 'hi', nativeName: 'हिन्दी', englishName: 'Hindi', shortCode: 'HI', bcp47: 'hi-IN', mapsLang: 'hi', dir: 'ltr', aiLanguageName: 'Hindi (हिन्दी)' },
  { code: 'th', nativeName: 'ไทย', englishName: 'Thai', shortCode: 'TH', bcp47: 'th-TH', mapsLang: 'th', dir: 'ltr', aiLanguageName: 'Thai (ไทย)' },
  { code: 'vi', nativeName: 'Tiếng Việt', englishName: 'Vietnamese', shortCode: 'VI', bcp47: 'vi-VN', mapsLang: 'vi', dir: 'ltr', aiLanguageName: 'Vietnamese (Tiếng Việt)' },
  { code: 'tl', nativeName: 'Filipino', englishName: 'Filipino / Tagalog', shortCode: 'TL', bcp47: 'fil-PH', mapsLang: 'fil', dir: 'ltr', aiLanguageName: 'Filipino (Tagalog)' },
  { code: 'ja', nativeName: '日本語', englishName: 'Japanese', shortCode: '日本語', bcp47: 'ja-JP', mapsLang: 'ja', dir: 'ltr', aiLanguageName: 'Japanese (日本語)' },
  { code: 'ko', nativeName: '한국어', englishName: 'Korean', shortCode: '한국어', bcp47: 'ko-KR', mapsLang: 'ko', dir: 'ltr', aiLanguageName: 'Korean (한국어)' },
  { code: 'es', nativeName: 'Español', englishName: 'Spanish', shortCode: 'ES', bcp47: 'es-ES', mapsLang: 'es', dir: 'ltr', aiLanguageName: 'Spanish (Español)' },
  { code: 'fr', nativeName: 'Français', englishName: 'French', shortCode: 'FR', bcp47: 'fr-FR', mapsLang: 'fr', dir: 'ltr', aiLanguageName: 'French (Français)' },
  { code: 'de', nativeName: 'Deutsch', englishName: 'German', shortCode: 'DE', bcp47: 'de-DE', mapsLang: 'de', dir: 'ltr', aiLanguageName: 'German (Deutsch)' },
  { code: 'pt', nativeName: 'Português', englishName: 'Portuguese', shortCode: 'PT', bcp47: 'pt-BR', mapsLang: 'pt', dir: 'ltr', aiLanguageName: 'Portuguese (Português)' },
  { code: 'it', nativeName: 'Italiano', englishName: 'Italian', shortCode: 'IT', bcp47: 'it-IT', mapsLang: 'it', dir: 'ltr', aiLanguageName: 'Italian (Italiano)' },
  { code: 'nl', nativeName: 'Nederlands', englishName: 'Dutch', shortCode: 'NL', bcp47: 'nl-NL', mapsLang: 'nl', dir: 'ltr', aiLanguageName: 'Dutch (Nederlands)' },
  { code: 'ru', nativeName: 'Русский', englishName: 'Russian', shortCode: 'RU', bcp47: 'ru-RU', mapsLang: 'ru', dir: 'ltr', aiLanguageName: 'Russian (Русский)' },
  { code: 'tr', nativeName: 'Türkçe', englishName: 'Turkish', shortCode: 'TR', bcp47: 'tr-TR', mapsLang: 'tr', dir: 'ltr', aiLanguageName: 'Turkish (Türkçe)' },
  { code: 'pl', nativeName: 'Polski', englishName: 'Polish', shortCode: 'PL', bcp47: 'pl-PL', mapsLang: 'pl', dir: 'ltr', aiLanguageName: 'Polish (Polski)' },
  { code: 'sv', nativeName: 'Svenska', englishName: 'Swedish', shortCode: 'SV', bcp47: 'sv-SE', mapsLang: 'sv', dir: 'ltr', aiLanguageName: 'Swedish (Svenska)' },
  { code: 'uk', nativeName: 'Українська', englishName: 'Ukrainian', shortCode: 'UK', bcp47: 'uk-UA', mapsLang: 'uk', dir: 'ltr', aiLanguageName: 'Ukrainian (Українська)' },
  { code: 'bn', nativeName: 'বাংলা', englishName: 'Bengali', shortCode: 'BN', bcp47: 'bn-BD', mapsLang: 'bn', dir: 'ltr', aiLanguageName: 'Bengali (বাংলা)' },
  { code: 'ur', nativeName: 'اردو', englishName: 'Urdu', shortCode: 'UR', bcp47: 'ur-PK', mapsLang: 'ur', dir: 'rtl', aiLanguageName: 'Urdu (اردو)' },
  { code: 'fa', nativeName: 'فارسی', englishName: 'Persian', shortCode: 'FA', bcp47: 'fa-IR', mapsLang: 'fa', dir: 'rtl', aiLanguageName: 'Persian (فارسی)' },
  { code: 'sw', nativeName: 'Kiswahili', englishName: 'Swahili', shortCode: 'SW', bcp47: 'sw-KE', mapsLang: 'sw', dir: 'ltr', aiLanguageName: 'Swahili (Kiswahili)' },
];

export function getLanguageMeta(code?: string): LanguageOption {
  return GLOBAL_LANGUAGES.find((l) => l.code === code) ?? GLOBAL_LANGUAGES[0];
}

export function isValidAppLanguage(val: unknown): val is AppLanguage {
  return typeof val === 'string' && GLOBAL_LANGUAGES.some((l) => l.code === val);
}

export interface TranslationBundle {
  // Brand & Nav
  nav: Record<NavSection, { label: string; breadcrumb: string }>;
  sidebar: {
    setName: string;
    hiName: string;
    namePlaceholder: string;
    extraTools: string;
    cloudActive: string;
    planPrefix: string;
    quotaToday: string;
    managePlanProfile: string;
    aiScheduleBtn: string;
    globalLangLabel: string;
  };
  daysShort: [string, string, string, string, string, string, string];
  energy: Record<EnergyLevel, string>;
  priority: Record<PriorityLevel, string>;
  traffic: Record<TrafficLevel, string>;
  resource: Record<FamilyResource, string>;

  // Dynamic Schedule Engine UI
  dynamic: {
    badgeOn: string;
    badgeOff: string;
    toggleTooltip: string;
    wokeUpLate15: string;
    wokeUpLate30: string;
    pullEarlier: string;
    rebalanceNow: string;
    undo: string;
    edit: string;
    save: string;
    cancel: string;
    delay15: string;
    autoShiftedSummary: string; // e.g. "{count} activities auto-adjusted to prevent overlap"
    autoAddedClean: string;
    autoDeletedCompacted: string;
    autoDelayedAll: string;
    autoDelayedSingle: string;
    autoEditedReflow: string;
    autoDepartureAligned: string;
    autoEnergyAligned: string;
    overlapWarning: string;
    noOverlaps: string;
    travelBlockPrefix: string;
    recentChangesTitle: string;
    quickAddPlaceholder: string;
    quickAddBtn: string;
  };

  // Morning Overview
  overview: {
    goodMorning: string;
    goodMorningName: string;
    detectingLocation: string;
    heroSummaryWithTasks: string;
    heroSummaryEmpty: string;
    listenBriefing: string;
    playBriefing: string;
    stopVoice: string;
    regenerate: string;
    useCurrentLocation: string;
    kpiWeather: string;
    kpiRain: string;
    kpiHumidity: string;
    kpiActivities: string;
    kpiNoActivities: string;
    kpiRemaining: string;
    kpiTopPriorities: string;
    kpiNoPriorities: string;
    kpiAllDone: string;
    kpiDeparture: string;
    kpiArrive: string;
    kpiOpenMap: string;
    kpiTo: string;
    kpiPinMapHint: string;
    scheduleTitle: string;
    scheduleSubtitle: string;
    manageSchedule: string;
    scheduleEmptyTitle: string;
    scheduleEmptyDesc: string;
    addFirstActivity: string;
    changePlaceholder: string;
    adjustAiBtn: string;
    aiAdjustmentPrefix: string;
    carryTitle: string;
    carryReady: string;
    carryTrafficLink: string;
    carryEmpty: string;
    carryPlaceholder: string;
    motivationTitle: string;
    motivationGenerate: string;
    motivationEmpty: string;
    motivationGoalPlaceholder: string;
    motivationGoalUnset: string;
    motivationGoalPrefix: string;
    motivationFocusPrefix: string;
    editBtn: string;
    setBtn: string;
    progress7Days: string;
    streakDays: string;
    outfitBreakfastTitle: string;
    openLink: string;
    weatherOutfitLabel: string;
    weatherOutfitEmpty: string;
    topBreakfastLabel: string;
    topBreakfastEmpty: string;
    selfFamilyTitle: string;
    manageLink: string;
    personalCareLabel: string;
    doneLabel: string;
    familyScheduleLabel: string;
    notFilled: string;
    conflictsLabel: string;
    organizedLabel: string;
    familyEmptyDesc: string;
    familyCountDesc: string;
  };

  // Schedule & Energy View
  scheduleView: {
    title: string;
    subtitle: string;
    optimizeEnergyBtn: string;
    aiSummaryPrefix: string;
    gcalTitle: string;
    gcalConnectedDesc: string;
    gcalDisconnectedDesc: string;
    signInGoogle: string;
    importToday: string;
    exportCalendar: string;
    confirmExportTitle: string;
    confirmExportDesc: string;
    confirmExportBtn: string;
    wakeTitle: string;
    wakeDesc: string;
    bedTime: string;
    firstActivity: string;
    cyclesLabel: string;
    hoursLabel: string;
    selectedWake: string;
    wakeEmptyAdvice: string;
    computeWakeBtn: string;
    energyTitle: string;
    energyDesc: string;
    morningSlot: string;
    middaySlot: string;
    afternoonSlot: string;
    energyNote: string;
    listTitle: string;
    listMeta: string;
    filterAll: string;
    filterTop: string;
    filterPending: string;
    filterDone: string;
    activityName: string;
    activityPlaceholder: string;
    startTime: string;
    endTime: string;
    level: string;
    energyLabel: string;
    addBtn: string;
    colStatus: string;
    colTime: string;
    colActivity: string;
    colPriority: string;
    colEnergy: string;
    colActions: string;
    emptySchedule: string;
    emptyFilter: string;
    voiceAddBtn: string;
    voiceStopBtn: string;
    voiceListening: string;
    voiceProcessing: string;
    voiceHint: string;
    voiceAddedBanner: string;
    voiceDeniedError: string;
    voiceUnsupportedError: string;
    aiAutoAnalyzing: string;
    aiAutoApplied: string;
    alertMasterOn: string;
    alertMasterOff: string;
    alertBeforeLabel: string;
    alertMinUnit: string;
    alertOnShort: string;
    alertOffShort: string;
    alertBannerTitle: string;
    alertBannerBody: string;
    alertDismiss: string;
    liveMapSyncLabel: string;
    liveMapSyncBtn: string;
    liveMapNoRouteHint: string;
  };

  // Prep Advisor & Map View
  prepView: {
    title: string;
    subtitle: string;
    departureTitle: string;
    departureSubtitle: string;
    recommendedDeparture: string;
    calcTrafficBtn: string;
    detectingLoc: string;
    orPickList: string;
    selectAreaPlaceholder: string;
    originLabel: string;
    originPlaceholder: string;
    destLabel: string;
    destPlaceholder: string;
    arriveLabel: string;
    bufferLabel: string;
    liveEstimate: string;
    delayLabel: string;
    alignTrafficBtn: string;
    routeSuggestion: string;
    trafficCondition: string;
    baseLabel: string;
    totalTravelBuffer: string;
    rainBufferIncluded: string;
    carryEmptyNote: string;
    carryAllReadyNote: string;
    carryMissingNote: string;
    outfitTitle: string;
    outfitBtn: string;
    outfitPickLabel: string;
    outfitSelectedStyle: string;
    outfitLoading: string;
    outfitTop: string;
    outfitBottom: string;
    outfitFootwear: string;
    outfitAccessories: string;
    outfitReason: string;
    outfitFabricTip: string;
    outfitEmpty: string;
    breakfastTitle: string;
    breakfastSubtitle: string;
    breakfastBtn: string;
    breakfastPickStyle: string;
    breakfastBudget: string;
    breakfastIngredients: string;
    breakfastIngPlaceholder: string;
    breakfastLoading: string;
    breakfastClickPreview: string;
    breakfastIngredientsUsed: string;
    breakfastEmpty: string;
    liveLocActiveBtn: string;
    liveLocEnableBtn: string;
    liveLocTrackingHint: string;
    liveLocError: string;
    nearbyShopStyle: string;
    nearbyShopsTitle: string;
    nearbyShopsLoading: string;
    nearbyShopsEmpty: string;
    nearbyShopsRefresh: string;
    nearbyOpenNow: string;
    nearbyClosedNow: string;
    nearbyPinOnMap: string;
    nearbyOpenMaps: string;
    photoTakeCamera: string;
    photoUpload: string;
    photoAnalyzing: string;
    photoDetectedTitle: string;
    photoClear: string;
    photoHint: string;
    mapTitle: string;
    mapPinActive: string;
    mapPinIdle: string;
    mapTrafficOn: string;
    mapTrafficOff: string;
    mapCenter: string;
    mapHintActive: string;
    mapHintIdle: string;
    mapCalculating: string;
    mapNoKey: string;
  };

  // Hygiene & Family View
  familyView: {
    title: string;
    subtitle: string;
    roomTitle: string;
    roomActiveDesc: string;
    roomIdleDesc: string;
    signInToShare: string;
    codePrefix: string;
    copied: string;
    copyCode: string;
    familyNamePlaceholder: string;
    createRoom: string;
    joinCodePlaceholder: string;
    joinBtn: string;
    hygieneTitle: string;
    hygieneMeta: string;
    colToday: string;
    colRoutine: string;
    colStreak: string;
    colRemove: string;
    hygieneEmpty: string;
    hygienePlaceholder: string;
    addRoutineBtn: string;
    coordTitle: string;
    coordSubtitle: string;
    resolveAiBtn: string;
    conflictBanner: string;
    noConflictBanner: string;
    aiResolvedPrefix: string;
    memberLabel: string;
    memberPlaceholder: string;
    taskLabel: string;
    taskPlaceholder: string;
    resourceLabel: string;
    colReady: string;
    colSlot: string;
    colMember: string;
    colTask: string;
    colResource: string;
    familyEmpty: string;
    conflictTag: string;
  };

  // Subscription & Settings View
  settingsView: {
    title: string;
    subtitle: string;
    signInGoogleFull: string;
    syncing: string;
    syncedCloud: string;
    connected: string;
    syncNow: string;
    plansTitle: string;
    plansSubtitle: string;
    quotaLabel: string;
    activePlanBtn: string;
    choosePlanPrefix: string;
    profileTitle: string;
    profileSubtitle: string;
    profileSaved: string;
    displayName: string;
    displayNamePlaceholder: string;
    languageLabel: string;
    originLabel: string;
    destLabel: string;
    arriveLabel: string;
    bedLabel: string;
    firstCommitLabel: string;
    budgetLabel: string;
    outfitActLabel: string;
    kitchenIngLabel: string;
    goalLabel: string;
    goalPlaceholder: string;
    saveProfileBtn: string;
    dataMgmtDesc: string;
    loadDemoBtn: string;
    clearAllBtn: string;
    demoLoadedNotice: string;
    clearedNotice: string;
  };

  // Research & Workflow
  researchView: {
    title: string;
    subtitle: string;
    liveSearchTab: string;
    deepResearchTab: string;
    reviewPlanFirst: string;
    promptPlaceholder: string;
    deepHint: string;
    searchHint: string;
    startBtn: string;
    quickTopics: string;
    emptyTitle: string;
    emptyDesc: string;
    historyTitle: string;
    recordsLabel: string;
    historyEmpty: string;
    sourcesTitle: string;
    statusDone: string;
    statusFailed: string;
    statusAwaiting: string;
    statusRunning: string;
  };

  workflowView: {
    title: string;
    subtitle: string;
    copyBtn: string;
    copiedBtn: string;
    printBtn: string;
    timelineTitle: string;
    matrixTitle: string;
    matrixSubtitle: string;
    colPhase: string;
    colModule: string;
    colProblem: string;
    colOutput: string;
    colAccess: string;
    openBtn: string;
    bonusTitle: string;
    bonusSubtitle: string;
  };
}

const MS_BUNDLE: TranslationBundle = {
  nav: {
    ringkasan: { label: 'Utama', breadcrumb: 'Paparan Pagi' },
    jadual: { label: 'Jadual & Kalendar', breadcrumb: 'Jadual Dinamik, Tenaga & Kalendar' },
    persediaan: { label: 'Trafik & Persediaan', breadcrumb: 'Trafik Live AI, Pakaian & Sarapan' },
    rutin_keluarga: { label: 'Diri & Keluarga', breadcrumb: 'Penjagaan Diri & Segerak Keluarga' },
    pelan_tetapan: { label: 'Pelan & Tetapan', breadcrumb: 'Pelan Langganan, Bahasa & Profil' },
    penyelidikan: { label: 'Penyelidikan AI', breadcrumb: 'Penyelidikan Mendalam' },
    rangka_kerja: { label: 'Pelan Kerja', breadcrumb: 'Carta Kerja 10 Modul' },
  },
  sidebar: {
    setName: 'Tetapkan Nama',
    hiName: 'Hai, {name}!',
    namePlaceholder: 'Nama anda...',
    extraTools: 'Alatan Tambahan',
    cloudActive: 'Simpanan Awan Aktif',
    planPrefix: 'Pelan',
    quotaToday: 'Kuota hari ini',
    managePlanProfile: 'Urus Pelan & Profil',
    aiScheduleBtn: 'Susun Jadual AI',
    globalLangLabel: 'Bahasa',
  },
  daysShort: ['Isn', 'Sel', 'Rab', 'Kha', 'Jum', 'Sab', 'Ahd'],
  energy: { rendah: 'Rendah', sederhana: 'Sederhana', tinggi: 'Tinggi' },
  priority: { utama: 'Utama', biasa: 'Biasa' },
  traffic: { lancar: 'Lancar', sederhana: 'Sederhana', sesak: 'Sesak' },
  resource: { bilik_air: 'Bilik Air', dapur: 'Dapur', kenderaan: 'Kenderaan', umum: 'Umum' },
  dynamic: {
    badgeOn: 'Auto-Dinamik: Aktif',
    badgeOff: 'Auto-Dinamik: Manual',
    toggleTooltip: 'Kemas kini & laras jadual secara automatik apabila aktiviti berubah',
    wokeUpLate15: 'Bangun Lewat +15m',
    wokeUpLate30: 'Lewat +30m',
    pullEarlier: 'Anjak Awal -15m',
    rebalanceNow: 'Laras Pertindihan',
    undo: 'Buat Asal',
    edit: 'Ubah',
    save: 'Simpan',
    cancel: 'Batal',
    delay15: '+15m',
    autoShiftedSummary: 'Jadual dikemas kini automatik: {count} aktiviti dilaras bagi mengelak pertindihan.',
    autoAddedClean: 'Aktiviti baharu ditambah & disusun mengikut urutan masa.',
    autoDeletedCompacted: 'Aktiviti dipadam & {count} tugasan berikutnya dirapatkan secara automatik.',
    autoDelayedAll: 'Semua aktiviti berbaki dianjak {mins} minit secara automatik.',
    autoDelayedSingle: 'Aktiviti dianjak {mins} minit & {count} tugasan terkesan dilaras automatik.',
    autoEditedReflow: 'Perubahan aktiviti disimpan & {count} slot masa dilaras automatik.',
    autoDepartureAligned: 'Slot perjalanan & jadual pagi diselaraskan automatik dengan waktu bertolak {time}.',
    autoEnergyAligned: 'Jadual dilaras automatik mengikut profil tenaga terkini ({count} aktiviti).',
    overlapWarning: '{count} pertindihan masa dikesan',
    noOverlaps: 'Tiada pertindihan masa',
    travelBlockPrefix: 'Bertolak ke',
    recentChangesTitle: 'Kemas Kini Jadual Dinamik Terkini',
    quickAddPlaceholder: 'Tambah aktiviti pantas (cth. Bersenam 30 min)...',
    quickAddBtn: 'Tambah',
  },
  overview: {
    goodMorning: 'Selamat Pagi!',
    goodMorningName: 'Selamat Pagi, {name}!',
    detectingLocation: 'Mengesan lokasi semasa...',
    heroSummaryWithTasks: '{top} perkara utama dan {total} aktiviti hari ini tersusun rapi — waktu bangun optimum {wake}.',
    heroSummaryEmpty: 'Ruang pagi anda masih kosong dan sedia diurus. Mula dengan menambah jadual harian atau menanda destinasi perjalanan anda.',
    listenBriefing: 'Dengar Ringkasan Suara Pagi',
    playBriefing: 'Mainkan Ringkasan Pagi',
    stopVoice: 'Hentikan Suara',
    regenerate: 'Jana Semula',
    useCurrentLocation: 'Guna Lokasi Sekarang',
    kpiWeather: 'Cuaca Semasa',
    kpiRain: 'Hujan',
    kpiHumidity: 'Lembap',
    kpiActivities: 'Aktiviti Hari Ini',
    kpiNoActivities: 'Belum ada aktiviti ditambah',
    kpiRemaining: '{count} aktiviti berbaki',
    kpiTopPriorities: 'Perkara Utama',
    kpiNoPriorities: 'Belum ada perkara utama',
    kpiAllDone: 'Semua keutamaan selesai',
    kpiDeparture: 'Waktu Bertolak',
    kpiArrive: 'Tiba',
    kpiOpenMap: 'Buka Peta →',
    kpiTo: 'Ke',
    kpiPinMapHint: 'Tanda destinasi di peta untuk kira masa',
    scheduleTitle: 'Jadual Pagi Dinamik',
    scheduleSubtitle: 'Sebarang perubahan aktiviti melaras garis masa secara automatik.',
    manageSchedule: 'Urus Jadual',
    scheduleEmptyTitle: 'Jadual pagi anda masih kosong.',
    scheduleEmptyDesc: 'Tambah tugasan pertama anda di tab Jadual & Kalendar, atau taip rancangan hari anda di bawah untuk disusun oleh AI.',
    addFirstActivity: 'Tambah Aktiviti Pertama',
    changePlaceholder: 'Ada perubahan? Cth. "Mesyuarat 09:00 tunda ke 10:30" atau "Tambah gym 30 min"',
    adjustAiBtn: 'Laras AI',
    aiAdjustmentPrefix: 'Pelarasan AI:',
    carryTitle: 'Barang Perlu Dibawa',
    carryReady: 'sedia',
    carryTrafficLink: 'Trafik →',
    carryEmpty: 'Belum ada barang ditambah. Taip barang penting anda di bawah.',
    carryPlaceholder: 'Tambah barang...',
    motivationTitle: 'Motivasi Pagi AI',
    motivationGenerate: 'Jana',
    motivationEmpty: 'Tetapkan matlamat harian anda di bawah dan klik Jana untuk mendapatkan pesanan motivasi pagi peribadi.',
    motivationGoalPlaceholder: 'Tulis matlamat anda hari ini...',
    motivationGoalUnset: 'Matlamat belum ditetapkan',
    motivationGoalPrefix: 'Matlamat:',
    motivationFocusPrefix: 'Fokus:',
    editBtn: 'Ubah',
    setBtn: 'Tetapkan',
    progress7Days: 'Kemajuan 7 Hari',
    streakDays: 'Streak {count} hari',
    outfitBreakfastTitle: 'Pakaian & Sarapan',
    openLink: 'Buka →',
    weatherOutfitLabel: 'Pakaian Cuaca',
    weatherOutfitEmpty: 'Klik untuk jana pakaian sesuai cuaca hari ini.',
    topBreakfastLabel: 'Sarapan Utama',
    topBreakfastEmpty: 'Tiada cadangan sarapan lagi.',
    selfFamilyTitle: 'Diri & Keluarga',
    manageLink: 'Urus →',
    personalCareLabel: 'Penjagaan Diri',
    doneLabel: 'selesai',
    familyScheduleLabel: 'Jadual Keluarga',
    notFilled: 'Belum diisi',
    conflictsLabel: 'konflik',
    organizedLabel: 'Teratur',
    familyEmptyDesc: 'Belum ada jadual ahli keluarga ditambah.',
    familyCountDesc: '{count} tugasan pagi ahli keluarga tersusun.',
  },
  scheduleView: {
    title: 'Jadual Dinamik, Tenaga & Kalendar',
    subtitle: 'Jadual berubah secara automatik apabila aktiviti ditambah, diubah suai atau dianjakkan.',
    optimizeEnergyBtn: 'Optimumkan Jadual Ikut Tenaga',
    aiSummaryPrefix: 'Ringkasan Penyelarasan AI:',
    gcalTitle: 'Segerak Google Calendar',
    gcalConnectedDesc: 'Google Calendar bersambung — import acara hari ini atau eksport jadual pagi anda.',
    gcalDisconnectedDesc: 'Log masuk dengan Google untuk mengimport acara hari ini dan mengeksport jadual anda.',
    signInGoogle: 'Log Masuk Google',
    importToday: 'Import Acara Hari Ini',
    exportCalendar: 'Eksport ke Calendar',
    confirmExportTitle: 'Sahkan Eksport ke Google Calendar',
    confirmExportDesc: 'Tindakan ini akan mencipta {count} acara baharu dalam Google Calendar utama anda untuk hari ini:',
    confirmExportBtn: 'Sahkan & Eksport',
    wakeTitle: 'Smart Wake-Up Planner',
    wakeDesc: 'Cadangan waktu bangun berdasarkan kitaran tidur 90 minit dan aktiviti pertama.',
    bedTime: 'Waktu Tidur',
    firstActivity: 'Aktiviti Pertama',
    cyclesLabel: 'kitaran',
    hoursLabel: 'jam',
    selectedWake: 'Cadangan Bangun Terpilih:',
    wakeEmptyAdvice: 'Tetapkan waktu tidur & aktiviti pertama, kemudian klik butang di bawah untuk cadangan waktu bangun AI.',
    computeWakeBtn: 'Kira Waktu Bangun Terbaik (AI)',
    energyTitle: 'Daily Energy Planner',
    energyDesc: 'Tetapkan tahap tenaga sepanjang hari supaya beban kerja seimbang dengan fokus anda.',
    morningSlot: 'Pagi',
    middaySlot: 'Tengah Hari',
    afternoonSlot: 'Petang',
    energyNote: 'Tugasan utama dan tenaga tinggi akan diletakkan secara automatik pada waktu tenaga puncak anda.',
    listTitle: 'Senarai Aktiviti Dinamik',
    listMeta: '{total} aktiviti · {top} perkara utama',
    filterAll: 'Semua',
    filterTop: 'Utama',
    filterPending: 'Belum Selesai',
    filterDone: 'Selesai',
    activityName: 'Nama Aktiviti',
    activityPlaceholder: 'Cth. Mesyuarat pasukan / Sediakan slaid',
    startTime: 'Mula',
    endTime: 'Tamat',
    level: 'Tahap',
    energyLabel: 'Tenaga',
    addBtn: 'Tambah',
    colStatus: 'Status',
    colTime: 'Masa',
    colActivity: 'Aktiviti',
    colPriority: 'Keutamaan',
    colEnergy: 'Tenaga',
    colActions: 'Tindakan',
    emptySchedule: 'Belum ada aktiviti ditambah. Isi borang di atas atau guna suara untuk mula menyusun jadual pagi anda.',
    emptyFilter: 'Tiada aktiviti sepadan dengan penapis ini.',
    voiceAddBtn: 'Sebut Aktiviti (Suara)',
    voiceStopBtn: 'Henti & Masuk Senarai',
    voiceListening: 'Sedang mendengar suara anda...',
    voiceProcessing: 'AI sedang menganalisis suara & memasukkan ke senarai...',
    voiceHint: 'Tekan dan sebut aktiviti tanpa menulis. Cth: "Mesyuarat klien jam 9 pagi sampai 10 pagi" — AI auto tetapkan masa, tahap & tenaga.',
    voiceAddedBanner: 'Suara dikesan: "{transcript}" · {count} aktiviti ditambah secara automatik.',
    voiceDeniedError: 'Akses mikrofon ditolak. Sila benarkan mikrofon pada pelayar anda dan cuba semula.',
    voiceUnsupportedError: 'Pelayar ini tidak menyokong rakaman suara.',
    aiAutoAnalyzing: 'AI sedang analisis Tahap & Tenaga...',
    aiAutoApplied: 'AI Auto: {priority} · Tenaga {energy}',
    alertMasterOn: 'Mesej Amaran: ON',
    alertMasterOff: 'Mesej Amaran: OFF',
    alertBeforeLabel: 'Amaran sebelum',
    alertMinUnit: 'min sebelum',
    alertOnShort: 'Amaran ON',
    alertOffShort: 'Amaran OFF',
    alertBannerTitle: 'Mesej Amaran Aktiviti Penting',
    alertBannerBody: '"{title}" bermula jam {time} ({mins} minit lagi). Sila bersedia sekarang.',
    alertDismiss: 'Tutup Amaran',
    liveMapSyncLabel: 'Peta Live: {mins} min ke {dest} · Bertolak {dep}',
    liveMapSyncBtn: 'Segerak Peta Live',
    liveMapNoRouteHint: 'Buka Peta Live untuk kira masa perjalanan automatik',
  },
  prepView: {
    title: 'Trafik Live, Pakaian & Sarapan AI',
    subtitle: 'Pilih lokasi semasa, tanda atau tulis destinasi di peta untuk kira masa perjalanan, dan jana pakaian serta sarapan.',
    departureTitle: 'Smart Departure & Trafik Live AI',
    departureSubtitle: 'Tekan "Guna Lokasi Sekarang" untuk lokasi mula, kemudian tulis destinasi atau klik terus pada peta.',
    recommendedDeparture: 'Waktu Bertolak Disyorkan',
    calcTrafficBtn: 'Kira Masa & Trafik',
    detectingLoc: 'Mengesan Lokasi...',
    orPickList: 'Atau pilih dari senarai:',
    selectAreaPlaceholder: '-- Pilih bandar / lokasi --',
    originLabel: 'Lokasi Mula (Semasa)',
    originPlaceholder: 'Cth. Taman Kota Permai, Bukit Mertajam',
    destLabel: 'Destinasi Tujuan (Tulis atau tanda di peta)',
    destPlaceholder: 'Taip alamat / tempat atau klik pada peta di bawah...',
    arriveLabel: 'Masa Tiba',
    bufferLabel: 'Penampan (min)',
    liveEstimate: 'Anggaran Perjalanan Live',
    delayLabel: 'kelewatan',
    alignTrafficBtn: 'Laras Jadual Ikut Trafik',
    routeSuggestion: 'Cadangan laluan:',
    trafficCondition: 'Keadaan Trafik:',
    baseLabel: 'Asas:',
    totalTravelBuffer: 'Jumlah perjalanan + penampan:',
    rainBufferIncluded: '(termasuk masa hujan)',
    carryEmptyNote: 'Tiada senarai barang dibawa lagi — anda boleh tambah barang di tab Utama.',
    carryAllReadyNote: 'Status Semakan Akhir: Semua barang keperluan dibawa telah disahkan sedia.',
    carryMissingNote: 'Peringatan Sebelum Keluar: {count} barang belum ditanda ({items}).',
    outfitTitle: 'Cadangan Pakaian Cuaca AI',
    outfitBtn: 'Jana Pakaian AI',
    outfitPickLabel: 'Pilih Jenis Aktiviti Hari Ini',
    outfitSelectedStyle: 'Gaya dipilih',
    outfitLoading: 'Menyediakan cadangan pakaian...',
    outfitTop: 'Baju / Atasan',
    outfitBottom: 'Seluar / Bawahan',
    outfitFootwear: 'Kasut',
    outfitAccessories: 'Aksesori & Persediaan Cuaca',
    outfitReason: 'Sebab:',
    outfitFabricTip: 'Tip fabrik:',
    outfitEmpty: 'Klik mana-mana jenis aktiviti di atas atau tekan Jana Pakaian AI untuk padanan mengikut cuaca semasa.',
    breakfastTitle: 'Perancang Sarapan AI',
    breakfastSubtitle: 'Masukkan bajet, bahan di dapur dan pilih gaya sarapan — gambar dan menu bertukar mengikut pilihan.',
    breakfastBtn: 'Cadangkan Sarapan AI',
    breakfastPickStyle: 'Pilih Gaya Sarapan',
    breakfastBudget: 'Bajet',
    breakfastIngredients: 'Bahan di Dapur (pilihan)',
    breakfastIngPlaceholder: 'Cth. Telur, roti, oat, buah',
    breakfastLoading: 'Menjana cadangan sarapan...',
    breakfastClickPreview: 'Klik mana-mana menu di bawah untuk pratonton visualnya:',
    breakfastIngredientsUsed: 'Bahan:',
    breakfastEmpty: 'Klik mana-mana gaya sarapan di atas, pilih kedai terdekat, atau muat naik gambar bahan di dapur.',
    liveLocActiveBtn: 'Lokasi Live: Aktif',
    liveLocEnableBtn: 'Aktifkan Lokasi Live',
    liveLocTrackingHint: 'Mengikuti lokasi sebenar anda secara langsung (GPS)',
    liveLocError: 'Sila benarkan akses lokasi GPS pelayar untuk penjejakan langsung.',
    nearbyShopStyle: 'Makan di Kedai Terdekat',
    nearbyShopsTitle: 'Kedai Sarapan & Makan Terdekat (Google Maps)',
    nearbyShopsLoading: 'Mencari kedai makan terdekat dari lokasi live anda...',
    nearbyShopsEmpty: 'Tiada kedai makan ditemui dalam radius ini. Cuba luaskan jarak carian atau segarkan lokasi live.',
    nearbyShopsRefresh: 'Cari Semula',
    nearbyOpenNow: 'Buka Sekarang',
    nearbyClosedNow: 'Tutup',
    nearbyPinOnMap: 'Kira Masa & Peta',
    nearbyOpenMaps: 'Buka Google Maps',
    photoTakeCamera: 'Ambil Gambar Bahan',
    photoUpload: 'Muat Naik Foto',
    photoAnalyzing: 'AI sedang menganalisis bahan dalam gambar anda...',
    photoDetectedTitle: '{count} bahan dikesan dari gambar:',
    photoClear: 'Padam Foto',
    photoHint: 'Ambil gambar bahan masakan anda (cth. 5 jenis bahan) — AI akan kenal pasti semuanya dan cadangkan menu sarapan yang boleh dimasak!',
    mapTitle: 'Peta Trafik Live',
    mapPinActive: 'Tanda Destinasi: Aktif',
    mapPinIdle: 'Tanda Destinasi',
    mapTrafficOn: 'Trafik: Aktif',
    mapTrafficOff: 'Trafik: Padam',
    mapCenter: 'Pusat',
    mapHintActive: 'Klik mana-mana tempat pada peta untuk tandakan Destinasi Tujuan — masa perjalanan dikira automatik.',
    mapHintIdle: 'Aktifkan butang "Tanda Destinasi" untuk menanda tujuan terus di atas peta.',
    mapCalculating: 'Mengira laluan & masa perjalanan...',
    mapNoKey: 'Peta trafik interaktif akan dipaparkan apabila kunci Google Maps Platform tersedia.',
  },
  familyView: {
    title: 'Penjagaan Diri & Koordinasi Keluarga',
    subtitle: 'Kekalkan tabiat pagi yang konsisten dan segerakkan jadual pagi seisi keluarga tanpa pertindihan.',
    roomTitle: 'Bilik Awan Keluarga Masa Nyata',
    roomActiveDesc: 'Aktif: {name} · {count} / 6 ahli bersambung secara langsung.',
    roomIdleDesc: 'Cipta bilik keluarga atau masukkan kod jemputan supaya seisi rumah melihat jadual pagi yang sama.',
    signInToShare: 'Log Masuk Google untuk Kongsi',
    codePrefix: 'Kod:',
    copied: 'Disalin!',
    copyCode: 'Salin Kod',
    familyNamePlaceholder: 'Nama keluarga',
    createRoom: 'Cipta Bilik',
    joinCodePlaceholder: 'Kod jemputan',
    joinBtn: 'Sertai',
    hygieneTitle: 'Personal Hygiene Tracker',
    hygieneMeta: '{done} daripada {total} rutin selesai hari ini ({pct}%)',
    colToday: 'Hari Ini',
    colRoutine: 'Rutin Penjagaan Diri',
    colStreak: 'Streak',
    colRemove: 'Buang',
    hygieneEmpty: 'Belum ada rutin penjagaan diri ditambah. Taip rutin pertama anda di bawah.',
    hygienePlaceholder: 'Tambah rutin penjagaan diri (cth. Floss gigi, Regangan 5 minit)',
    addRoutineBtn: 'Tambah Rutin',
    coordTitle: 'Morning Family Coordinator',
    coordSubtitle: 'Pantau penggunaan bilik air, dapur, dan kenderaan bagi mengelakkan kesesakan pagi.',
    resolveAiBtn: 'Selaraskan Jadual (AI)',
    conflictBanner: '{count} pertindihan sumber pagi dikesan',
    noConflictBanner: 'Tiada pertindihan sumber dikesan — aliran pagi keluarga teratur.',
    aiResolvedPrefix: 'Penyelarasan AI:',
    memberLabel: 'Ahli Keluarga',
    memberPlaceholder: 'Cth. Ibu / Adik',
    taskLabel: 'Urusan Pagi',
    taskPlaceholder: 'Cth. Hantar ke sekolah / Mandi',
    resourceLabel: 'Sumber Dikongsi',
    colReady: 'Sedia',
    colSlot: 'Slot Masa',
    colMember: 'Ahli',
    colTask: 'Urusan',
    colResource: 'Sumber',
    familyEmpty: 'Belum ada jadual ahli keluarga ditambah. Masukkan nama ahli dan slot masa di atas.',
    conflictTag: 'Konflik masa — perlukan penyelarasan',
  },
  settingsView: {
    title: 'Pelan Langganan, Bahasa & Profil',
    subtitle: 'Tukar bahasa global aplikasi, urus pelan langganan, sambungkan awan dan kemas kini data pagi anda.',
    signInGoogleFull: 'Log Masuk Google (Awan & Calendar)',
    syncing: 'Menyegerak ke awan...',
    syncedCloud: 'Disegerak ke Awan',
    connected: 'Akaun disambung',
    syncNow: 'Segerak',
    plansTitle: 'Pelan Langganan MorningGlow',
    plansSubtitle: 'Bantuan AI pintar berjalan secara automatik mengikut tahap keperluan tugasan anda.',
    quotaLabel: 'Kuota AI hari ini:',
    activePlanBtn: 'Pelan Sedang Aktif',
    choosePlanPrefix: 'Pilih Pelan',
    profileTitle: 'Lengkapkan Data Pagi Sebenar Anda',
    profileSubtitle: 'Tetapkan bahasa, nama, lokasi, destinasi, waktu tidur, matlamat dan bahan dapur anda.',
    profileSaved: 'Profil pagi anda berjaya disimpan!',
    displayName: 'Nama Paparan',
    displayNamePlaceholder: 'Masukkan nama anda...',
    languageLabel: 'Bahasa Aplikasi Global',
    originLabel: 'Lokasi Mula (Semasa)',
    destLabel: 'Destinasi Utama',
    arriveLabel: 'Masa Perlu Tiba',
    bedLabel: 'Waktu Tidur Lazim',
    firstCommitLabel: 'Komitmen Pertama Pagi',
    budgetLabel: 'Bajet Sarapan Harian',
    outfitActLabel: 'Aktiviti Pakaian Lazim',
    kitchenIngLabel: 'Bahan Ada di Dapur',
    goalLabel: 'Matlamat Harian / Mingguan Anda',
    goalPlaceholder: 'Tulis matlamat pagi anda...',
    saveProfileBtn: 'Simpan Profil Pagi',
    dataMgmtDesc: 'Pengurusan data ruang kerja anda: kosongkan semua data untuk mula semula atau cuba contoh ringkas.',
    loadDemoBtn: 'Muat Contoh Data',
    clearAllBtn: 'Kosongkan Semua Data',
    demoLoadedNotice: 'Contoh data ringkas telah dimuatkan.',
    clearedNotice: 'Semua data telah dikosongkan.',
  },
  researchView: {
    title: 'Penyelidikan Mendalam AI',
    subtitle: 'Jalankan penyelidikan web berasaskan sumber sahih untuk persediaan mesyuarat kerja, kesihatan tidur, atau nutrisi.',
    liveSearchTab: 'Carian Web Langsung',
    deepResearchTab: 'Penyelidikan Mendalam',
    reviewPlanFirst: 'Semak pelan dahulu sebelum laksanakan',
    promptPlaceholder: 'Masukkan topik penyelidikan anda...',
    deepHint: 'Mod penyelidikan berperingkat automatik dengan sintesis pelbagai sumber.',
    searchHint: 'Mod pantas menggunakan carian web masa nyata berserta pautan rujukan.',
    startBtn: 'Mulakan Penyelidikan',
    quickTopics: 'Cadangan Topik Pantas',
    emptyTitle: 'Belum ada penyelidikan dipilih',
    emptyDesc: 'Masukkan soalan di atas atau pilih topik pantas untuk melihat laporan lengkap berserta sumber.',
    historyTitle: 'Sejarah Penyelidikan',
    recordsLabel: 'rekod',
    historyEmpty: 'Semua laporan penyelidikan anda akan disimpan secara automatik di sini.',
    sourcesTitle: 'Sumber Rujukan',
    statusDone: 'Selesai',
    statusFailed: 'Gagal',
    statusAwaiting: 'Menunggu Kelulusan Pelan',
    statusRunning: 'Sedang Berjalan...',
  },
  workflowView: {
    title: 'Pelan & Carta Kerja Sistem',
    subtitle: 'Susunan lengkap 10 modul pembantu pagi dari bangun tidur hingga bertolak.',
    copyBtn: 'Salin Pelan',
    copiedBtn: 'Pelan Disalin',
    printBtn: 'Cetak',
    timelineTitle: 'Aliran Kronologi Pagi (Bangun hingga Bertolak)',
    matrixTitle: 'Matriks Modul & Penyelesaian Masalah',
    matrixSubtitle: 'Klik mana-mana modul untuk terus menggunakan fungsi sebenar dalam dashboard.',
    colPhase: 'Fasa',
    colModule: 'Modul',
    colProblem: 'Masalah Diselesaikan',
    colOutput: 'Mekanisme & Hasil',
    colAccess: 'Akses',
    openBtn: 'Buka',
    bonusTitle: 'Idea Tambahan yang Telah Disertakan',
    bonusSubtitle: 'Ciri nilai tambah pintar yang menjadikan aliran pagi benar-benar automatik.',
  },
};

const EN_BUNDLE: TranslationBundle = {
  nav: {
    ringkasan: { label: 'Home', breadcrumb: 'Morning Dashboard' },
    jadual: { label: 'Schedule & Calendar', breadcrumb: 'Dynamic Schedule, Energy & Calendar' },
    persediaan: { label: 'Traffic & Prep', breadcrumb: 'Live Traffic AI, Outfit & Breakfast' },
    rutin_keluarga: { label: 'Self & Family', breadcrumb: 'Personal Care & Family Sync' },
    pelan_tetapan: { label: 'Plans & Settings', breadcrumb: 'Plans, Language & Profile' },
    penyelidikan: { label: 'AI Research', breadcrumb: 'Deep Research Agent' },
    rangka_kerja: { label: 'Workflow Map', breadcrumb: '10-Module Blueprint' },
  },
  sidebar: {
    setName: 'Set Your Name',
    hiName: 'Hi, {name}!',
    namePlaceholder: 'Your name...',
    extraTools: 'Extra Tools',
    cloudActive: 'Cloud Sync Active',
    planPrefix: 'Plan',
    quotaToday: "Today's AI quota",
    managePlanProfile: 'Manage Plan & Profile',
    aiScheduleBtn: 'AI Re-Plan',
    globalLangLabel: 'Language',
  },
  daysShort: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
  energy: { rendah: 'Low', sederhana: 'Medium', tinggi: 'High' },
  priority: { utama: 'Top', biasa: 'Normal' },
  traffic: { lancar: 'Smooth', sederhana: 'Moderate', sesak: 'Heavy' },
  resource: { bilik_air: 'Bathroom', dapur: 'Kitchen', kenderaan: 'Vehicle', umum: 'General' },
  dynamic: {
    badgeOn: 'Auto-Dynamic: ON',
    badgeOff: 'Auto-Dynamic: Manual',
    toggleTooltip: 'Automatically recalculate & reflow your schedule whenever activities change',
    wokeUpLate15: 'Woke Late +15m',
    wokeUpLate30: 'Shift +30m',
    pullEarlier: 'Pull Earlier -15m',
    rebalanceNow: 'Fix Overlaps',
    undo: 'Undo',
    edit: 'Edit',
    save: 'Save',
    cancel: 'Cancel',
    delay15: '+15m',
    autoShiftedSummary: 'Schedule auto-updated: {count} activities reflowed to prevent overlap.',
    autoAddedClean: 'New activity added & automatically sorted into your timeline.',
    autoDeletedCompacted: 'Activity removed & {count} upcoming tasks pulled forward automatically.',
    autoDelayedAll: 'All remaining activities shifted by {mins} mins automatically.',
    autoDelayedSingle: 'Activity shifted {mins} mins & {count} affected tasks auto-adjusted.',
    autoEditedReflow: 'Activity updated & {count} time slots automatically reflowed.',
    autoDepartureAligned: 'Travel block & morning timeline auto-aligned to depart at {time}.',
    autoEnergyAligned: 'Schedule auto-realigned to your updated energy profile ({count} tasks).',
    overlapWarning: '{count} time overlap(s) detected',
    noOverlaps: 'Zero overlaps',
    travelBlockPrefix: 'Depart to',
    recentChangesTitle: 'Latest Dynamic Schedule Updates',
    quickAddPlaceholder: 'Quick add activity (e.g. Workout 30 min)...',
    quickAddBtn: 'Add',
  },
  overview: {
    goodMorning: 'Good Morning!',
    goodMorningName: 'Good Morning, {name}!',
    detectingLocation: 'Detecting current location...',
    heroSummaryWithTasks: '{top} top priorities and {total} activities lined up — optimal wake time {wake}.',
    heroSummaryEmpty: 'Your morning workspace is clean and ready. Start by adding your first activity or pinning your destination.',
    listenBriefing: 'Listen to Morning Voice Briefing',
    playBriefing: 'Play Morning Briefing',
    stopVoice: 'Stop Audio',
    regenerate: 'Regenerate',
    useCurrentLocation: 'Use Current Location',
    kpiWeather: 'Live Weather',
    kpiRain: 'Rain',
    kpiHumidity: 'Humidity',
    kpiActivities: "Today's Activities",
    kpiNoActivities: 'No activities added yet',
    kpiRemaining: '{count} remaining',
    kpiTopPriorities: 'Top Priorities',
    kpiNoPriorities: 'No top priorities yet',
    kpiAllDone: 'All top priorities done',
    kpiDeparture: 'Departure Time',
    kpiArrive: 'Arrive',
    kpiOpenMap: 'Open Map →',
    kpiTo: 'To',
    kpiPinMapHint: 'Pin destination on map to calculate time',
    scheduleTitle: 'Dynamic Morning Schedule',
    scheduleSubtitle: 'Any activity change automatically recalculates your timeline.',
    manageSchedule: 'Manage Schedule',
    scheduleEmptyTitle: 'Your morning schedule is empty.',
    scheduleEmptyDesc: 'Add your first task in Schedule & Calendar, or type your day plan below for AI to organize.',
    addFirstActivity: 'Add First Activity',
    changePlaceholder: 'Any change? e.g. "Move 09:00 meeting to 10:30" or "Add 30m gym"',
    adjustAiBtn: 'AI Adjust',
    aiAdjustmentPrefix: 'AI Adjustment:',
    carryTitle: 'Items to Carry',
    carryReady: 'ready',
    carryTrafficLink: 'Traffic →',
    carryEmpty: 'No items yet. Type your essential items below.',
    carryPlaceholder: 'Add item...',
    motivationTitle: 'Morning Motivation AI',
    motivationGenerate: 'Generate',
    motivationEmpty: 'Set your daily goal below and click Generate for a personalized morning boost.',
    motivationGoalPlaceholder: 'Write your goal for today...',
    motivationGoalUnset: 'Goal not set yet',
    motivationGoalPrefix: 'Goal:',
    motivationFocusPrefix: 'Focus:',
    editBtn: 'Edit',
    setBtn: 'Set Goal',
    progress7Days: '7-Day Progress',
    streakDays: '{count}-day streak',
    outfitBreakfastTitle: 'Outfit & Breakfast',
    openLink: 'Open →',
    weatherOutfitLabel: 'Weather Outfit',
    weatherOutfitEmpty: 'Click to generate an outfit matched to today’s weather.',
    topBreakfastLabel: 'Top Breakfast',
    topBreakfastEmpty: 'No breakfast suggestions yet.',
    selfFamilyTitle: 'Self & Family',
    manageLink: 'Manage →',
    personalCareLabel: 'Personal Care',
    doneLabel: 'done',
    familyScheduleLabel: 'Family Schedule',
    notFilled: 'Not set',
    conflictsLabel: 'conflicts',
    organizedLabel: 'Clear',
    familyEmptyDesc: 'No family morning tasks added yet.',
    familyCountDesc: '{count} family morning tasks coordinated.',
  },
  scheduleView: {
    title: 'Dynamic Schedule, Energy & Calendar',
    subtitle: 'Your schedule updates automatically whenever you add, edit, or delay an activity.',
    optimizeEnergyBtn: 'Optimize by Energy (AI)',
    aiSummaryPrefix: 'AI Re-Plan Summary:',
    gcalTitle: 'Google Calendar Sync',
    gcalConnectedDesc: "Google Calendar connected — import today's events or export your morning plan.",
    gcalDisconnectedDesc: "Sign in with Google to import today's events and export your schedule.",
    signInGoogle: 'Sign in with Google',
    importToday: "Import Today's Events",
    exportCalendar: 'Export to Calendar',
    confirmExportTitle: 'Confirm Google Calendar Export',
    confirmExportDesc: 'This will create {count} new events in your primary Google Calendar for today:',
    confirmExportBtn: 'Confirm & Export',
    wakeTitle: 'Smart Wake-Up Planner',
    wakeDesc: 'Recommended wake time based on 90-minute sleep cycles and your first commitment.',
    bedTime: 'Bedtime',
    firstActivity: 'First Commitment',
    cyclesLabel: 'cycles',
    hoursLabel: 'hrs',
    selectedWake: 'Selected Wake Time:',
    wakeEmptyAdvice: 'Set your bedtime & first commitment, then click below for AI sleep cycle advice.',
    computeWakeBtn: 'Compute Best Wake Time (AI)',
    energyTitle: 'Daily Energy Planner',
    energyDesc: 'Set your energy levels through the day so heavy work lands in peak focus windows.',
    morningSlot: 'Morning',
    middaySlot: 'Midday',
    afternoonSlot: 'Afternoon',
    energyNote: 'Top-priority and high-energy tasks are automatically placed in your peak energy blocks.',
    listTitle: 'Dynamic Activity Timeline',
    listMeta: '{total} activities · {top} top priorities',
    filterAll: 'All',
    filterTop: 'Top',
    filterPending: 'Pending',
    filterDone: 'Done',
    activityName: 'Activity Name',
    activityPlaceholder: 'e.g. Team standup / Prepare slides',
    startTime: 'Start',
    endTime: 'End',
    level: 'Priority',
    energyLabel: 'Energy',
    addBtn: 'Add',
    colStatus: 'Status',
    colTime: 'Time',
    colActivity: 'Activity',
    colPriority: 'Priority',
    colEnergy: 'Energy',
    colActions: 'Actions',
    emptySchedule: 'No activities yet. Fill out the form above or use voice to build your dynamic morning schedule.',
    emptyFilter: 'No activities match this filter.',
    voiceAddBtn: 'Speak Activity (Voice)',
    voiceStopBtn: 'Stop & Auto-Add',
    voiceListening: 'Listening to your voice...',
    voiceProcessing: 'AI is analyzing your voice & adding to your list...',
    voiceHint: 'Tap and speak without typing. E.g. "Client meeting 9 AM to 10 AM" — AI auto-fills time, priority & energy.',
    voiceAddedBanner: 'Voice recognized: "{transcript}" · {count} activity auto-added.',
    voiceDeniedError: 'Microphone access denied. Please allow microphone permission and try again.',
    voiceUnsupportedError: 'This browser does not support voice recording.',
    aiAutoAnalyzing: 'AI analyzing Priority & Energy...',
    aiAutoApplied: 'AI Auto: {priority} · {energy} Energy',
    alertMasterOn: 'Alert Messages: ON',
    alertMasterOff: 'Alert Messages: OFF',
    alertBeforeLabel: 'Alert before',
    alertMinUnit: 'min before',
    alertOnShort: 'Alert ON',
    alertOffShort: 'Alert OFF',
    alertBannerTitle: 'Important Activity Alert',
    alertBannerBody: '"{title}" starts at {time} ({mins} min left). Please get ready now.',
    alertDismiss: 'Dismiss',
    liveMapSyncLabel: 'Live Map: {mins} min to {dest} · Leave at {dep}',
    liveMapSyncBtn: 'Sync Live Map',
    liveMapNoRouteHint: 'Open Live Map to auto-calculate travel time',
  },
  prepView: {
    title: 'Live Traffic, Outfit & Breakfast AI',
    subtitle: 'Pick your starting location, pin or type your destination on the map for travel time, and get AI outfit & breakfast picks.',
    departureTitle: 'Smart Departure & Live Traffic AI',
    departureSubtitle: 'Click "Use Current Location", then type a destination or click directly on the map.',
    recommendedDeparture: 'Recommended Departure',
    calcTrafficBtn: 'Calculate Time & Traffic',
    detectingLoc: 'Detecting Location...',
    orPickList: 'Or choose from list:',
    selectAreaPlaceholder: '-- Select city / area --',
    originLabel: 'Start Location (Current)',
    originPlaceholder: 'e.g. Downtown / Current address',
    destLabel: 'Destination (Type or pin on map)',
    destPlaceholder: 'Type an address / place or click on the map below...',
    arriveLabel: 'Arrive By',
    bufferLabel: 'Buffer (min)',
    liveEstimate: 'Live Travel Estimate',
    delayLabel: 'delay',
    alignTrafficBtn: 'Sync Schedule to Traffic',
    routeSuggestion: 'Route notes:',
    trafficCondition: 'Traffic Level:',
    baseLabel: 'Base:',
    totalTravelBuffer: 'Total travel + buffer:',
    rainBufferIncluded: '(includes rain buffer)',
    carryEmptyNote: 'No carry checklist yet — add essentials on the Home tab.',
    carryAllReadyNote: 'Final Check: All carry essentials are packed and ready.',
    carryMissingNote: 'Before You Leave: {count} unchecked item(s) ({items}).',
    outfitTitle: 'Daily Weather Outfit AI',
    outfitBtn: 'Generate Outfit AI',
    outfitPickLabel: "Choose Today's Activity",
    outfitSelectedStyle: 'Selected style:',
    outfitLoading: 'Generating outfit recommendation...',
    outfitTop: 'Top',
    outfitBottom: 'Bottom',
    outfitFootwear: 'Footwear',
    outfitAccessories: 'Accessories & Weather Gear',
    outfitReason: 'Why it fits:',
    outfitFabricTip: 'Fabric tip:',
    outfitEmpty: 'Pick an activity above or click Generate Outfit AI for weather-matched clothing.',
    breakfastTitle: 'AI Breakfast Planner',
    breakfastSubtitle: 'Enter your budget, kitchen ingredients, and breakfast style — visuals and menus update dynamically.',
    breakfastBtn: 'Suggest Breakfast AI',
    breakfastPickStyle: 'Choose Breakfast Style',
    breakfastBudget: 'Budget',
    breakfastIngredients: 'Available Ingredients (optional)',
    breakfastIngPlaceholder: 'e.g. Eggs, bread, oats, fruit',
    breakfastLoading: 'Generating breakfast ideas...',
    breakfastClickPreview: 'Click any menu below to preview:',
    breakfastIngredientsUsed: 'Ingredients:',
    breakfastEmpty: 'Pick a breakfast style above, discover nearby eateries on the map, or snap a photo of your kitchen ingredients.',
    liveLocActiveBtn: 'Live Location: ON',
    liveLocEnableBtn: 'Enable Live Location',
    liveLocTrackingHint: 'Continuously following your real-time GPS location',
    liveLocError: 'Please allow browser GPS access to enable real-time live location tracking.',
    nearbyShopStyle: 'Eat Out · Nearby Shops',
    nearbyShopsTitle: 'Closest Breakfast & Dining Spots (Google Maps)',
    nearbyShopsLoading: 'Finding the closest breakfast eateries near your live location...',
    nearbyShopsEmpty: 'No eateries found within this radius. Try expanding the search radius or refreshing live location.',
    nearbyShopsRefresh: 'Refresh Nearby',
    nearbyOpenNow: 'Open Now',
    nearbyClosedNow: 'Closed',
    nearbyPinOnMap: 'Route & ETA on Map',
    nearbyOpenMaps: 'Open in Google Maps',
    photoTakeCamera: 'Take Ingredients Photo',
    photoUpload: 'Upload Photo',
    photoAnalyzing: 'AI is scanning your ingredients photo...',
    photoDetectedTitle: '{count} ingredients detected from photo:',
    photoClear: 'Remove Photo',
    photoHint: 'Snap or upload a photo of your kitchen ingredients (e.g. 5 items) — AI detects them and suggests what you can cook!',
    mapTitle: 'Live Traffic Map',
    mapPinActive: 'Pin Destination: ON',
    mapPinIdle: 'Pin Destination',
    mapTrafficOn: 'Traffic: ON',
    mapTrafficOff: 'Traffic: OFF',
    mapCenter: 'Center',
    mapHintActive: 'Click anywhere on the map to pin your destination — travel time & traffic calculate automatically.',
    mapHintIdle: 'Enable "Pin Destination" to drop a pin directly on the map.',
    mapCalculating: 'Calculating route & travel time...',
    mapNoKey: 'Interactive traffic map will appear when Google Maps Platform key is configured.',
  },
  familyView: {
    title: 'Personal Care & Family Coordinator',
    subtitle: 'Track daily morning habits and sync household schedules without resource collisions.',
    roomTitle: 'Real-Time Cloud Family Room',
    roomActiveDesc: 'Active: {name} · {count} / 6 members connected live.',
    roomIdleDesc: 'Create a family room or enter an invite code so everyone shares one live morning schedule.',
    signInToShare: 'Sign in with Google to Share',
    codePrefix: 'Code:',
    copied: 'Copied!',
    copyCode: 'Copy Code',
    familyNamePlaceholder: 'Family name',
    createRoom: 'Create Room',
    joinCodePlaceholder: 'Invite code',
    joinBtn: 'Join',
    hygieneTitle: 'Personal Hygiene Tracker',
    hygieneMeta: '{done} of {total} routines done today ({pct}%)',
    colToday: 'Today',
    colRoutine: 'Self-Care Routine',
    colStreak: 'Streak',
    colRemove: 'Delete',
    hygieneEmpty: 'No self-care routines added yet. Type your first habit below.',
    hygienePlaceholder: 'Add routine (e.g. Floss, 5-min stretch)',
    addRoutineBtn: 'Add Routine',
    coordTitle: 'Morning Family Coordinator',
    coordSubtitle: 'Track shared bathroom, kitchen, and vehicle slots to prevent morning rush jams.',
    resolveAiBtn: 'Auto-Resolve Conflicts (AI)',
    conflictBanner: '{count} morning resource conflict(s) detected',
    noConflictBanner: 'No resource conflicts detected — your household morning flows smoothly.',
    aiResolvedPrefix: 'AI Coordination:',
    memberLabel: 'Family Member',
    memberPlaceholder: 'e.g. Mom / Alex',
    taskLabel: 'Morning Task',
    taskPlaceholder: 'e.g. School drop-off / Shower',
    resourceLabel: 'Shared Resource',
    colReady: 'Done',
    colSlot: 'Time Slot',
    colMember: 'Member',
    colTask: 'Task',
    colResource: 'Resource',
    familyEmpty: 'No family tasks yet. Add a member, task, and time slot above.',
    conflictTag: 'Time conflict — needs adjustment',
  },
  settingsView: {
    title: 'Plans, Global Language & Profile',
    subtitle: 'Switch app language globally, manage plans, connect cloud sync, and customize your morning data.',
    signInGoogleFull: 'Sign in with Google (Cloud & Calendar)',
    syncing: 'Syncing to cloud...',
    syncedCloud: 'Synced to Cloud',
    connected: 'Account connected',
    syncNow: 'Sync',
    plansTitle: 'MorningGlow Subscription Plans',
    plansSubtitle: 'Smart AI automatically picks the fastest or deepest model for each task.',
    quotaLabel: "Today's AI quota:",
    activePlanBtn: 'Current Active Plan',
    choosePlanPrefix: 'Choose',
    profileTitle: 'Your Morning Profile',
    profileSubtitle: 'Set your global language, name, location, destination, sleep time, and goal.',
    profileSaved: 'Your morning profile has been saved!',
    displayName: 'Display Name',
    displayNamePlaceholder: 'Enter your name...',
    languageLabel: 'Global App Language',
    originLabel: 'Start Location (Current)',
    destLabel: 'Primary Destination',
    arriveLabel: 'Target Arrival Time',
    bedLabel: 'Usual Bedtime',
    firstCommitLabel: 'First Morning Commitment',
    budgetLabel: 'Daily Breakfast Budget',
    outfitActLabel: 'Usual Outfit Activity',
    kitchenIngLabel: 'Kitchen Ingredients',
    goalLabel: 'Daily / Weekly Goal',
    goalPlaceholder: 'Write your morning goal...',
    saveProfileBtn: 'Save Morning Profile',
    dataMgmtDesc: 'Workspace data controls: reset everything to start fresh or load a quick demo sample.',
    loadDemoBtn: 'Load Sample Data',
    clearAllBtn: 'Clear All Data',
    demoLoadedNotice: 'Sample data loaded.',
    clearedNotice: 'All workspace data cleared.',
  },
  researchView: {
    title: 'AI Deep Research',
    subtitle: 'Run live web-grounded research with citations for meetings, sleep science, or nutrition.',
    liveSearchTab: 'Live Web Search',
    deepResearchTab: 'Deep Research',
    reviewPlanFirst: 'Review research plan before running',
    promptPlaceholder: 'Enter your research topic...',
    deepHint: 'Autonomous multi-step web research with structured synthesis.',
    searchHint: 'Fast real-time web search with source citations.',
    startBtn: 'Start Research',
    quickTopics: 'Quick Topic Ideas',
    emptyTitle: 'No research selected yet',
    emptyDesc: 'Enter a topic above or click a quick suggestion to view live steps and cited reports.',
    historyTitle: 'Research History',
    recordsLabel: 'records',
    historyEmpty: 'All your research reports are automatically saved here.',
    sourcesTitle: 'Cited Sources',
    statusDone: 'Completed',
    statusFailed: 'Failed',
    statusAwaiting: 'Awaiting Plan Approval',
    statusRunning: 'In Progress...',
  },
  workflowView: {
    title: 'System Workflow & Architecture',
    subtitle: 'Complete 10-module morning flow from wake-up to departure.',
    copyBtn: 'Copy Plan',
    copiedBtn: 'Plan Copied',
    printBtn: 'Print',
    timelineTitle: 'Morning Chronology (Wake-Up to Departure)',
    matrixTitle: 'Module Matrix & Problem Solving',
    matrixSubtitle: 'Click any module to jump straight to its live tool.',
    colPhase: 'Phase',
    colModule: 'Module',
    colProblem: 'Problem Solved',
    colOutput: 'Mechanism & Output',
    colAccess: 'Open',
    openBtn: 'Open',
    bonusTitle: 'Built-In Smart Automations',
    bonusSubtitle: 'Intelligent features that keep your morning dynamic and stress-free.',
  },
};

function mergeBundle(
  base: TranslationBundle,
  overrides: {
    [K in keyof TranslationBundle]?: TranslationBundle[K] extends object
      ? Partial<TranslationBundle[K]>
      : TranslationBundle[K];
  }
): TranslationBundle {
  return {
    ...base,
    ...overrides,
    nav: { ...base.nav, ...(overrides.nav || {}) },
    sidebar: { ...base.sidebar, ...(overrides.sidebar || {}) },
    daysShort: (overrides.daysShort as TranslationBundle['daysShort']) || base.daysShort,
    energy: { ...base.energy, ...(overrides.energy || {}) },
    priority: { ...base.priority, ...(overrides.priority || {}) },
    traffic: { ...base.traffic, ...(overrides.traffic || {}) },
    resource: { ...base.resource, ...(overrides.resource || {}) },
    dynamic: { ...base.dynamic, ...(overrides.dynamic || {}) },
    overview: { ...base.overview, ...(overrides.overview || {}) },
    scheduleView: { ...base.scheduleView, ...(overrides.scheduleView || {}) },
    prepView: { ...base.prepView, ...(overrides.prepView || {}) },
    familyView: { ...base.familyView, ...(overrides.familyView || {}) },
    settingsView: { ...base.settingsView, ...(overrides.settingsView || {}) },
    researchView: { ...base.researchView, ...(overrides.researchView || {}) },
    workflowView: { ...base.workflowView, ...(overrides.workflowView || {}) },
  };
}

const ZH_BUNDLE: TranslationBundle = mergeBundle(EN_BUNDLE, {
  nav: {
    ringkasan: { label: '首页', breadcrumb: '晨间总览' },
    jadual: { label: '日程与日历', breadcrumb: '动态日程、精力与日历' },
    persediaan: { label: '路况与准备', breadcrumb: '实时交通、穿搭与早餐' },
    rutin_keluarga: { label: '个人与家庭', breadcrumb: '个人护理与家庭同步' },
    pelan_tetapan: { label: '方案与设置', breadcrumb: '订阅方案、语言与资料' },
    penyelidikan: { label: 'AI 深度研究', breadcrumb: '智能研究助手' },
    rangka_kerja: { label: '系统蓝图', breadcrumb: '10 模块流程' },
  },
  sidebar: {
    setName: '设置姓名',
    hiName: '你好，{name}！',
    namePlaceholder: '输入姓名...',
    extraTools: '更多工具',
    cloudActive: '云端同步已开启',
    planPrefix: '方案',
    quotaToday: '今日 AI 额度',
    managePlanProfile: '管理方案与资料',
    aiScheduleBtn: 'AI 智能排程',
    globalLangLabel: '语言',
  },
  daysShort: ['周一', '周二', '周三', '周四', '周五', '周六', '周日'],
  energy: { rendah: '低', sederhana: '中', tinggi: '高' },
  priority: { utama: '重要', biasa: '普通' },
  traffic: { lancar: '畅通', sederhana: '缓行', sesak: '拥堵' },
  resource: { bilik_air: '浴室', dapur: '厨房', kenderaan: '车辆', umum: '通用' },
  dynamic: {
    badgeOn: '动态自动更新：开',
    badgeOff: '动态自动更新：手动',
    wokeUpLate15: '晚起 +15分',
    wokeUpLate30: '顺延 +30分',
    pullEarlier: '提前 -15分',
    rebalanceNow: '自动消冲突',
    undo: '撤销',
    edit: '编辑',
    save: '保存',
    cancel: '取消',
    delay15: '+15分',
    autoShiftedSummary: '日程已自动更新：调整了 {count} 项活动以避免时间冲突。',
    autoAddedClean: '已添加新活动并自动按时间排序。',
    autoDeletedCompacted: '已删除活动，并自动将后续 {count} 项任务前移。',
    autoDelayedAll: '所有未完成活动已自动顺延 {mins} 分钟。',
    autoDelayedSingle: '活动已调整 {mins} 分钟，{count} 项关联任务同步更新。',
    autoEditedReflow: '活动修改已保存，{count} 个时间段已自动重排。',
    autoDepartureAligned: '出行与晨间日程已自动对齐出发时间 {time}。',
    autoEnergyAligned: '已根据最新精力曲线自动优化 {count} 项日程。',
    overlapWarning: '检测到 {count} 处时间冲突',
    noOverlaps: '无时间冲突',
    travelBlockPrefix: '出发前往',
    recentChangesTitle: '最新动态日程更新',
    quickAddPlaceholder: '快速添加活动（如 晨跑 30 分钟）...',
    quickAddBtn: '添加',
  },
  overview: {
    goodMorning: '早上好！',
    goodMorningName: '早上好，{name}！',
    detectingLocation: '正在定位当前位置...',
    heroSummaryWithTasks: '今日共有 {top} 项重点和 {total} 项活动 — 最佳起床时间 {wake}。',
    heroSummaryEmpty: '您的晨间空间已就绪。先添加第一项日程或在地图上标记目的地吧。',
    listenBriefing: '收听 AI 晨间语音简报',
    playBriefing: '播放晨间简报',
    stopVoice: '停止播放',
    regenerate: '重新生成',
    useCurrentLocation: '使用当前位置',
    kpiWeather: '实时天气',
    kpiRain: '降雨',
    kpiHumidity: '湿度',
    kpiActivities: '今日活动',
    kpiNoActivities: '尚未添加活动',
    kpiRemaining: '剩余 {count} 项',
    kpiTopPriorities: '重点事项',
    kpiNoPriorities: '暂无重点事项',
    kpiAllDone: '重点事项已全部完成',
    kpiDeparture: '建议出发',
    kpiArrive: '到达',
    kpiOpenMap: '打开地图 →',
    kpiTo: '前往',
    kpiPinMapHint: '在地图标记目的地以计算时间',
    scheduleTitle: '动态晨间日程',
    scheduleSubtitle: '任何活动变动都会自动重排您的时间线。',
    manageSchedule: '管理日程',
    scheduleEmptyTitle: '您的晨间日程还是空的。',
    scheduleEmptyDesc: '前往日程页添加任务，或在下方输入安排让 AI 自动排程。',
    addFirstActivity: '添加第一项活动',
    changePlaceholder: '有变化？例如 “9点会议推迟到10:30” 或 “增加30分钟健身”',
    adjustAiBtn: 'AI 调整',
    aiAdjustmentPrefix: 'AI 调整摘要：',
    carryTitle: '随身物品清单',
    carryReady: '已准备',
    carryTrafficLink: '路况 →',
    carryEmpty: '暂无物品，请在下方添加。',
    carryPlaceholder: '添加物品...',
    motivationTitle: 'AI 晨间激励',
    motivationGenerate: '生成',
    motivationGoalPlaceholder: '写下今天的目标...',
    motivationGoalUnset: '尚未设定目标',
    motivationGoalPrefix: '目标：',
    motivationFocusPrefix: '行动焦点：',
    editBtn: '修改',
    setBtn: '设定',
    progress7Days: '7 天进度',
    streakDays: '连续 {count} 天',
    outfitBreakfastTitle: '穿搭与早餐',
    openLink: '打开 →',
    weatherOutfitLabel: '天气穿搭',
    topBreakfastLabel: '推荐早餐',
    selfFamilyTitle: '个人与家庭',
    manageLink: '管理 →',
    personalCareLabel: '个人护理',
    doneLabel: '已完成',
    familyScheduleLabel: '家庭日程',
    notFilled: '未填写',
    conflictsLabel: '冲突',
    organizedLabel: '井然有序',
  },
  scheduleView: {
    title: '动态日程、精力与日历',
    subtitle: '添加、修改或顺延活动时，日程表会自动重新平衡。',
    optimizeEnergyBtn: '按精力 AI 优化日程',
    gcalTitle: '同步 Google 日历',
    signInGoogle: '登录 Google',
    importToday: '导入今日日程',
    exportCalendar: '导出至日历',
    wakeTitle: '智能起床规划',
    bedTime: '就寝时间',
    firstActivity: '首项安排',
    computeWakeBtn: '计算最佳起床时间 (AI)',
    energyTitle: '每日精力规划',
    morningSlot: '上午',
    middaySlot: '中午',
    afternoonSlot: '下午',
    listTitle: '动态活动时间线',
    filterAll: '全部',
    filterTop: '重要',
    filterPending: '未完成',
    filterDone: '已完成',
    activityName: '活动名称',
    startTime: '开始',
    endTime: '结束',
    level: '优先级',
    energyLabel: '精力',
    addBtn: '添加',
    colStatus: '状态',
    colTime: '时间',
    colActivity: '活动',
    colPriority: '优先级',
    colEnergy: '精力',
    colActions: '操作',
  },
  prepView: {
    title: '实时路况、穿搭与早餐 AI',
    departureTitle: '智能出发与实时路况 AI',
    recommendedDeparture: '建议出发时间',
    calcTrafficBtn: '计算时间与路况',
    originLabel: '出发地（当前位置）',
    destLabel: '目的地（输入或在地图点击标记）',
    arriveLabel: '到达时间',
    bufferLabel: '缓冲（分钟）',
    alignTrafficBtn: '按路况同步日程',
    outfitTitle: '每日天气穿搭 AI',
    outfitBtn: '生成 AI 穿搭',
    breakfastTitle: 'AI 早餐规划',
    breakfastBtn: '推荐 AI 早餐',
    mapTitle: '实时路况地图',
    mapPinActive: '标记目的地：开',
    mapPinIdle: '标记目的地',
    mapTrafficOn: '路况：开',
    mapTrafficOff: '路况：关',
    mapCenter: '居中',
  },
  familyView: {
    title: '个人护理与家庭协调',
    roomTitle: '实时家庭云端房间',
    hygieneTitle: '个人卫生习惯追踪',
    coordTitle: '家庭晨间协调助手',
    resolveAiBtn: 'AI 自动消冲突',
  },
  settingsView: {
    title: '方案、全球语言与个人资料',
    languageLabel: '全局应用语言',
    saveProfileBtn: '保存晨间资料',
    loadDemoBtn: '加载示例数据',
    clearAllBtn: '清空所有数据',
  },
  researchView: {
    title: 'AI 深度研究',
    liveSearchTab: '实时联网搜索',
    deepResearchTab: '深度研究',
    startBtn: '开始研究',
    historyTitle: '研究记录',
  },
  workflowView: {
    title: '系统工作流与架构',
    copyBtn: '复制方案',
    copiedBtn: '已复制',
    printBtn: '打印',
  },
});

const AR_BUNDLE: TranslationBundle = mergeBundle(EN_BUNDLE, {
  nav: {
    ringkasan: { label: 'الرئيسية', breadcrumb: 'لوحة الصباح' },
    jadual: { label: 'الجدول والتقويم', breadcrumb: 'الجدول الديناميكي والطاقة' },
    persediaan: { label: 'المرور والاستعداد', breadcrumb: 'المرور المباشر، الملابس والإفطار' },
    rutin_keluarga: { label: 'العناية والعائلة', breadcrumb: 'العناية الشخصية وتنسيق العائلة' },
    pelan_tetapan: { label: 'الخطط والإعدادات', breadcrumb: 'الاشتراك، اللغة والملف الشخصي' },
    penyelidikan: { label: 'البحث الذكي', breadcrumb: 'وكيل البحث العميق' },
    rangka_kerja: { label: 'مخطط العمل', breadcrumb: 'خريطة 10 وحدات' },
  },
  sidebar: {
    setName: 'أضف اسمك',
    hiName: 'مرحباً، {name}!',
    namePlaceholder: 'اسمك...',
    extraTools: 'أدوات إضافية',
    cloudActive: 'المزامنة السحابية نشطة',
    planPrefix: 'خطة',
    quotaToday: 'رصيد الذكاء اليوم',
    managePlanProfile: 'إدارة الخطة والملف',
    aiScheduleBtn: 'إعادة الترتيب بالذكاء',
    globalLangLabel: 'اللغة',
  },
  daysShort: ['إثن', 'ثلا', 'أرب', 'خمي', 'جمع', 'سبت', 'أحد'],
  energy: { rendah: 'منخفضة', sederhana: 'متوسطة', tinggi: 'عالية' },
  priority: { utama: 'أولوية', biasa: 'عادي' },
  traffic: { lancar: 'سلس', sederhana: 'متوسط', sesak: 'مزدحم' },
  resource: { bilik_air: 'الحمام', dapur: 'المطبخ', kenderaan: 'السيارة', umum: 'عام' },
  dynamic: {
    badgeOn: 'تحديث تلقائي: نشط',
    badgeOff: 'تحديث تلقائي: يدوي',
    wokeUpLate15: 'تأخر الاستيقاظ +15د',
    wokeUpLate30: 'إزاحة +30د',
    pullEarlier: 'تقديم -15د',
    rebalanceNow: 'حل التعارضات',
    undo: 'تراجع',
    edit: 'تعديل',
    save: 'حفظ',
    cancel: 'إلغاء',
    delay15: '+15د',
    autoShiftedSummary: 'تم تحديث الجدول تلقائياً: تم تعديل {count} أنشطة لمنع التداخل.',
    autoAddedClean: 'تمت إضافة النشاط وترتيبه زمنياً تلقائياً.',
    autoDeletedCompacted: 'تم حذف النشاط وتقديم {count} مهام تالية تلقائياً.',
    autoDelayedAll: 'تمت إزاحة جميع الأنشطة المتبقية بمقدار {mins} دقيقة تلقائياً.',
    autoDelayedSingle: 'تمت إزاحة النشاط {mins} دقيقة وتحديث {count} مهام مرتبطة.',
    autoEditedReflow: 'تم حفظ التعديل وإعادة ترتيب {count} فترات زمنية تلقائياً.',
    autoDepartureAligned: 'تمت مواءمة جدول الصباح مع وقت المغادرة {time} تلقائياً.',
    autoEnergyAligned: 'تم ضبط الجدول وفق مستوى طاقتك ({count} أنشطة).',
    overlapWarning: 'تم رصد {count} تداخلات زمنية',
    noOverlaps: 'لا يوجد تداخل',
    travelBlockPrefix: 'المغادرة إلى',
    recentChangesTitle: 'أحدث التحديثات الديناميكية للجدول',
    quickAddPlaceholder: 'أضف نشاطاً سريعاً...',
    quickAddBtn: 'إضافة',
  },
  overview: {
    goodMorning: 'صباح الخير!',
    goodMorningName: 'صباح الخير، {name}!',
    detectingLocation: 'جاري تحديد موقعك الحالي...',
    listenBriefing: 'استمع إلى الملخص الصباحي الصوتي',
    playBriefing: 'تشغيل الملخص الصوتي',
    stopVoice: 'إيقاف الصوت',
    regenerate: 'إعادة التوليد',
    useCurrentLocation: 'استخدم موقعي الحالي',
    kpiWeather: 'الطقس المباشر',
    kpiActivities: 'أنشطة اليوم',
    kpiTopPriorities: 'الأولويات القصوى',
    kpiDeparture: 'وقت المغادرة',
    scheduleTitle: 'جدول الصباح الديناميكي',
    scheduleSubtitle: 'أي تغيير في الأنشطة يعيد ترتيب جدولك تلقائياً.',
    manageSchedule: 'إدارة الجدول',
    changePlaceholder: 'أي تغيير؟ مثلاً "أجّل اجتماع 09:00 إلى 10:30"',
    adjustAiBtn: 'ضبط ذكي',
    carryTitle: 'أغراض يجب حملها',
    motivationTitle: 'تحفيز الصباح الذكي',
    motivationGenerate: 'توليد',
    progress7Days: 'تقدم 7 أيام',
    outfitBreakfastTitle: 'الملابس والإفطار',
    selfFamilyTitle: 'العناية والعائلة',
  },
  scheduleView: {
    title: 'الجدول الديناميكي والطاقة والتقويم',
    optimizeEnergyBtn: 'تحسين الجدول حسب الطاقة',
    listTitle: 'الجدول الزمني الديناميكي',
    addBtn: 'إضافة',
  },
  prepView: {
    title: 'المرور المباشر، الملابس والإفطار الذكي',
    departureTitle: 'المغادرة الذكية والمرور المباشر',
    recommendedDeparture: 'وقت المغادرة المقترح',
    calcTrafficBtn: 'احسب الوقت والمرور',
    alignTrafficBtn: 'مزامنة الجدول مع المرور',
    outfitTitle: 'مساعد الملابس حسب الطقس',
    outfitBtn: 'اقتراح ملابس ذكي',
    breakfastTitle: 'مخطط الإفطار الذكي',
    breakfastBtn: 'اقتراح إفطار ذكي',
    mapTitle: 'خريطة المرور المباشرة',
    mapPinActive: 'تحديد الوجهة: نشط',
    mapPinIdle: 'تحديد الوجهة',
    mapTrafficOn: 'المرور: نشط',
    mapTrafficOff: 'المرور: مغلق',
    mapCenter: 'توسيط',
  },
  settingsView: {
    title: 'الخطط، اللغة العالمية والملف الشخصي',
    languageLabel: 'لغة التطبيق العالمية',
    saveProfileBtn: 'حفظ الملف الصباحي',
    loadDemoBtn: 'تحميل بيانات تجريبية',
    clearAllBtn: 'مسح جميع البيانات',
  },
});

const ID_BUNDLE: TranslationBundle = mergeBundle(MS_BUNDLE, {
  nav: {
    ringkasan: { label: 'Beranda', breadcrumb: 'Ringkasan Pagi' },
    jadual: { label: 'Jadwal & Kalender', breadcrumb: 'Jadwal Dinamis, Energi & Kalender' },
    persediaan: { label: 'Lalu Lintas & Persiapan', breadcrumb: 'Lalu Lintas Live, Pakaian & Sarapan' },
    rutin_keluarga: { label: 'Diri & Keluarga', breadcrumb: 'Perawatan Diri & Keluarga' },
    pelan_tetapan: { label: 'Paket & Pengaturan', breadcrumb: 'Paket, Bahasa & Profil' },
    penyelidikan: { label: 'Riset AI', breadcrumb: 'Riset Mendalam AI' },
    rangka_kerja: { label: 'Alur Kerja', breadcrumb: 'Cetak Biru 10 Modul' },
  },
  sidebar: {
    setName: 'Atur Nama',
    hiName: 'Halo, {name}!',
    aiScheduleBtn: 'Atur Jadwal AI',
    managePlanProfile: 'Kelola Paket & Profil',
    globalLangLabel: 'Bahasa',
  },
  daysShort: ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'],
  dynamic: {
    badgeOn: 'Auto-Dinamis: Aktif',
    badgeOff: 'Auto-Dinamis: Manual',
    wokeUpLate15: 'Bangun Telat +15m',
    wokeUpLate30: 'Geser +30m',
    pullEarlier: 'Majukan -15m',
    rebalanceNow: 'Rapikan Bentrok',
    undo: 'Urungkan',
    autoShiftedSummary: 'Jadwal diperbarui otomatis: {count} aktivitas disesuaikan agar tidak bentrok.',
  },
  overview: {
    goodMorning: 'Selamat Pagi!',
    goodMorningName: 'Selamat Pagi, {name}!',
    useCurrentLocation: 'Gunakan Lokasi Saat Ini',
    scheduleTitle: 'Jadwal Pagi Dinamis',
    scheduleSubtitle: 'Setiap perubahan aktivitas langsung menyesuaikan linimasa Anda secara otomatis.',
    manageSchedule: 'Kelola Jadwal',
  },
  settingsView: {
    title: 'Paket, Bahasa Global & Profil',
    languageLabel: 'Bahasa Aplikasi Global',
    saveProfileBtn: 'Simpan Profil Pagi',
  },
});

const ES_BUNDLE: TranslationBundle = mergeBundle(EN_BUNDLE, {
  nav: {
    ringkasan: { label: 'Inicio', breadcrumb: 'Panel de Mañana' },
    jadual: { label: 'Horario y Calendario', breadcrumb: 'Horario Dinámico y Energía' },
    persediaan: { label: 'Tráfico y Preparación', breadcrumb: 'Tráfico en Vivo, Ropa y Desayuno' },
    rutin_keluarga: { label: 'Cuidado y Familia', breadcrumb: 'Rutina Personal y Familia' },
    pelan_tetapan: { label: 'Planes y Ajustes', breadcrumb: 'Planes, Idioma y Perfil' },
    penyelidikan: { label: 'Investigación IA', breadcrumb: 'Investigación Profunda' },
    rangka_kerja: { label: 'Flujo de Trabajo', breadcrumb: 'Mapa de 10 Módulos' },
  },
  sidebar: {
    setName: 'Tu Nombre',
    hiName: '¡Hola, {name}!',
    extraTools: 'Herramientas Extra',
    managePlanProfile: 'Gestionar Plan y Perfil',
    aiScheduleBtn: 'Reordenar IA',
    globalLangLabel: 'Idioma',
  },
  daysShort: ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'],
  energy: { rendah: 'Baja', sederhana: 'Media', tinggi: 'Alta' },
  priority: { utama: 'Alta', biasa: 'Normal' },
  traffic: { lancar: 'Fluido', sederhana: 'Moderado', sesak: 'Congestionado' },
  dynamic: {
    badgeOn: 'Auto-Dinámico: SÍ',
    badgeOff: 'Auto-Dinámico: Manual',
    wokeUpLate15: 'Desperté Tarde +15m',
    wokeUpLate30: 'Mover +30m',
    pullEarlier: 'Adelantar -15m',
    rebalanceNow: 'Resolver Choques',
    undo: 'Deshacer',
    edit: 'Editar',
    save: 'Guardar',
    cancel: 'Cancelar',
    autoShiftedSummary: 'Horario actualizado automáticamente: {count} actividades reajustadas sin choques.',
    travelBlockPrefix: 'Salir hacia',
  },
  overview: {
    goodMorning: '¡Buenos Días!',
    goodMorningName: '¡Buenos Días, {name}!',
    useCurrentLocation: 'Usar Ubicación Actual',
    listenBriefing: 'Escuchar Resumen Matutino',
    kpiWeather: 'Clima Actual',
    kpiActivities: 'Actividades de Hoy',
    kpiTopPriorities: 'Prioridades Clave',
    kpiDeparture: 'Hora de Salida',
    scheduleTitle: 'Horario Matutino Dinámico',
    scheduleSubtitle: 'Cualquier cambio ajusta tu línea de tiempo automáticamente.',
    manageSchedule: 'Gestionar Horario',
    adjustAiBtn: 'Ajustar IA',
    carryTitle: 'Qué Llevar',
    motivationTitle: 'Motivación IA',
    outfitBreakfastTitle: 'Ropa y Desayuno',
    selfFamilyTitle: 'Cuidado y Familia',
  },
  settingsView: {
    title: 'Planes, Idioma Global y Perfil',
    languageLabel: 'Idioma Global de la App',
    saveProfileBtn: 'Guardar Perfil',
  },
});

const FR_BUNDLE: TranslationBundle = mergeBundle(EN_BUNDLE, {
  nav: {
    ringkasan: { label: 'Accueil', breadcrumb: 'Tableau Matinal' },
    jadual: { label: 'Planning & Agenda', breadcrumb: 'Planning Dynamique & Énergie' },
    persediaan: { label: 'Trafic & Préparation', breadcrumb: 'Trafic Direct, Tenue & Petit-Déj' },
    rutin_keluarga: { label: 'Soin & Famille', breadcrumb: 'Routine & Coordination Familiale' },
    pelan_tetapan: { label: 'Forfaits & Réglages', breadcrumb: 'Forfaits, Langue & Profil' },
    penyelidikan: { label: 'Recherche IA', breadcrumb: 'Recherche Approfondie' },
    rangka_kerja: { label: 'Plan Système', breadcrumb: '10 Modules Matinaux' },
  },
  sidebar: {
    setName: 'Votre Nom',
    hiName: 'Bonjour, {name} !',
    managePlanProfile: 'Gérer Forfait & Profil',
    aiScheduleBtn: 'Réorganiser IA',
    globalLangLabel: 'Langue',
  },
  daysShort: ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'],
  energy: { rendah: 'Basse', sederhana: 'Moyenne', tinggi: 'Haute' },
  priority: { utama: 'Prioritaire', biasa: 'Normal' },
  traffic: { lancar: 'Fluide', sederhana: 'Modéré', sesak: 'Dense' },
  dynamic: {
    badgeOn: 'Auto-Dynamique : ON',
    badgeOff: 'Auto-Dynamique : Manuel',
    wokeUpLate15: 'Réveil Tardif +15m',
    wokeUpLate30: 'Décaler +30m',
    pullEarlier: 'Avancer -15m',
    rebalanceNow: 'Corriger Conflits',
    undo: 'Annuler',
    edit: 'Modifier',
    save: 'Enregistrer',
    cancel: 'Annuler',
    autoShiftedSummary: 'Planning mis à jour automatiquement : {count} activités réajustées sans chevauchement.',
    travelBlockPrefix: 'Départ vers',
  },
  overview: {
    goodMorning: 'Bonjour !',
    goodMorningName: 'Bonjour, {name} !',
    useCurrentLocation: 'Position Actuelle',
    listenBriefing: 'Écouter le Briefing Matinal',
    kpiWeather: 'Météo Actuelle',
    kpiActivities: "Activités d'Aujourd'hui",
    kpiTopPriorities: 'Priorités Clés',
    kpiDeparture: 'Heure de Départ',
    scheduleTitle: 'Planning Matinal Dynamique',
    scheduleSubtitle: 'Chaque modification recalcule automatiquement votre journée.',
    manageSchedule: 'Gérer Planning',
    adjustAiBtn: 'Ajuster IA',
    carryTitle: 'À Emporter',
    motivationTitle: 'Motivation IA',
  },
  settingsView: {
    title: 'Forfaits, Langue Globale & Profil',
    languageLabel: "Langue Globale de l'App",
    saveProfileBtn: 'Enregistrer le Profil',
  },
});

const JA_BUNDLE: TranslationBundle = mergeBundle(EN_BUNDLE, {
  nav: {
    ringkasan: { label: 'ホーム', breadcrumb: 'モーニングダッシュボード' },
    jadual: { label: '予定＆カレンダー', breadcrumb: '動的スケジュール＆エネルギー' },
    persediaan: { label: '交通＆準備', breadcrumb: 'ライブ交通・服装・朝食 AI' },
    rutin_keluarga: { label: 'ケア＆家族', breadcrumb: 'セルフケア＆家族連携' },
    pelan_tetapan: { label: 'プラン＆設定', breadcrumb: 'プラン・言語・プロフィール' },
    penyelidikan: { label: 'AI リサーチ', breadcrumb: 'ディープリサーチ' },
    rangka_kerja: { label: 'ワークフロー', breadcrumb: '10モジュール構成' },
  },
  sidebar: {
    setName: '名前を設定',
    hiName: 'こんにちは、{name}さん！',
    managePlanProfile: 'プラン＆設定を管理',
    aiScheduleBtn: 'AI 再調整',
    globalLangLabel: '言語',
  },
  daysShort: ['月', '火', '水', '木', '金', '土', '日'],
  energy: { rendah: '低', sederhana: '中', tinggi: '高' },
  priority: { utama: '重要', biasa: '通常' },
  traffic: { lancar: '順調', sederhana: 'やや混雑', sesak: '渋滞' },
  dynamic: {
    badgeOn: '動的自動更新：ON',
    badgeOff: '動的自動更新：手動',
    wokeUpLate15: '寝坊 +15分',
    wokeUpLate30: '後ろ倒し +30分',
    pullEarlier: '前倒し -15分',
    rebalanceNow: '重複を自動解消',
    undo: '元に戻す',
    edit: '編集',
    save: '保存',
    cancel: 'キャンセル',
    delay15: '+15分',
    autoShiftedSummary: 'スケジュールを自動更新：{count}件の予定を調整し重複を解消しました。',
    travelBlockPrefix: '出発：',
  },
  overview: {
    goodMorning: 'おはようございます！',
    goodMorningName: 'おはようございます、{name}さん！',
    useCurrentLocation: '現在地を使用',
    listenBriefing: 'AI モーニング音声ブリーフィング',
    kpiWeather: '現在の天気',
    kpiActivities: '今日の予定',
    kpiTopPriorities: '最優先タスク',
    kpiDeparture: '出発推奨時刻',
    scheduleTitle: '動的モーニングスケジュール',
    scheduleSubtitle: '予定を変更するとタイムラインが自動で再計算されます。',
    manageSchedule: '予定を管理',
    adjustAiBtn: 'AI 調整',
    carryTitle: '持ち物リスト',
    motivationTitle: 'AI モーニングモチベーション',
  },
  settingsView: {
    title: 'プラン・グローバル言語・設定',
    languageLabel: 'アプリ言語設定',
    saveProfileBtn: 'プロフィールを保存',
  },
});

const KO_BUNDLE: TranslationBundle = mergeBundle(EN_BUNDLE, {
  nav: {
    ringkasan: { label: '홈', breadcrumb: '모닝 대시보드' },
    jadual: { label: '일정 및 캘린더', breadcrumb: '동적 일정, 에너지 & 캘린더' },
    persediaan: { label: '교통 및 준비', breadcrumb: '실시간 교통, 복장 & 아침 식사' },
    rutin_keluarga: { label: '자기관리 & 가족', breadcrumb: '루틴 & 가족 동기화' },
    pelan_tetapan: { label: '요금제 및 설정', breadcrumb: '요금제, 언어 & 프로필' },
    penyelidikan: { label: 'AI 심층 리서치', breadcrumb: '리서치 에이전트' },
    rangka_kerja: { label: '워크플로', breadcrumb: '10개 모듈 청사진' },
  },
  sidebar: {
    setName: '이름 설정',
    hiName: '안녕하세요, {name}님!',
    managePlanProfile: '요금제 및 프로필 관리',
    aiScheduleBtn: 'AI 일정 재정렬',
    globalLangLabel: '언어',
  },
  daysShort: ['월', '화', '수', '목', '금', '토', '일'],
  energy: { rendah: '낮음', sederhana: '보통', tinggi: '높음' },
  priority: { utama: '핵심', biasa: '일반' },
  traffic: { lancar: '원활', sederhana: '서행', sesak: '정체' },
  dynamic: {
    badgeOn: '동적 자동 업데이트: 켜짐',
    badgeOff: '동적 자동 업데이트: 수동',
    wokeUpLate15: '늦잠 +15분',
    wokeUpLate30: '미루기 +30분',
    pullEarlier: '당기기 -15분',
    rebalanceNow: '충돌 자동 해결',
    undo: '되돌리기',
    edit: '수정',
    save: '저장',
    cancel: '취소',
    delay15: '+15분',
    autoShiftedSummary: '일정이 자동 업데이트됨: 중복 방지를 위해 {count}개 활동이 재조정되었습니다.',
    travelBlockPrefix: '출발:',
  },
  overview: {
    goodMorning: '좋은 아침입니다!',
    goodMorningName: '좋은 아침입니다, {name}님!',
    useCurrentLocation: '현재 위치 사용',
    listenBriefing: 'AI 아침 음성 브리핑 듣기',
    kpiWeather: '실시간 날씨',
    kpiActivities: '오늘의 활동',
    kpiTopPriorities: '핵심 우선순위',
    kpiDeparture: '권장 출발 시각',
    scheduleTitle: '동적 아침 일정',
    scheduleSubtitle: '활동을 변경하면 타임라인이 자동으로 재조정됩니다.',
    manageSchedule: '일정 관리',
    adjustAiBtn: 'AI 조정',
    carryTitle: '챙길 물건',
    motivationTitle: 'AI 아침 동기부여',
  },
  settingsView: {
    title: '요금제, 글로벌 언어 및 프로필',
    languageLabel: '앱 글로벌 언어',
    saveProfileBtn: '프로필 저장',
  },
});

const HI_BUNDLE: TranslationBundle = mergeBundle(EN_BUNDLE, {
  nav: {
    ringkasan: { label: 'होम', breadcrumb: 'सुबह का डैशबोर्ड' },
    jadual: { label: 'शेड्यूल और कैलेंडर', breadcrumb: 'डायनामिक शेड्यूल और ऊर्जा' },
    persediaan: { label: 'ट्रैफिक और तैयारी', breadcrumb: 'लाइव ट्रैफिक, पहनावा और नाश्ता' },
    rutin_keluarga: { label: 'स्वयं और परिवार', breadcrumb: 'दिनचर्या और परिवार समन्वय' },
    pelan_tetapan: { label: 'प्लान और सेटिंग्स', breadcrumb: 'प्लान, भाषा और प्रोफ़ाइल' },
    penyelidikan: { label: 'AI रिसर्च', breadcrumb: 'डीप रिसर्च एजेंट' },
    rangka_kerja: { label: 'वर्कफ़्लो', breadcrumb: '10-मॉड्यूल योजना' },
  },
  sidebar: {
    setName: 'अपना नाम जोड़ें',
    hiName: 'नमस्ते, {name}!',
    managePlanProfile: 'प्लान और प्रोफ़ाइल',
    aiScheduleBtn: 'AI शेड्यूल सेट करें',
    globalLangLabel: 'भाषा',
  },
  daysShort: ['सोम', 'मंगल', 'बुध', 'गुरु', 'शुक्र', 'शनि', 'रवि'],
  energy: { rendah: 'कम', sederhana: 'मध्यम', tinggi: 'उच्च' },
  priority: { utama: 'मुख्य', biasa: 'सामान्य' },
  traffic: { lancar: 'सुगम', sederhana: 'मध्यम', sesak: 'भारी जाम' },
  dynamic: {
    badgeOn: 'ऑटो-डायनामिक: चालू',
    badgeOff: 'ऑटो-डायनामिक: मैनुअल',
    wokeUpLate15: 'देर से उठे +15मि',
    wokeUpLate30: '+30मि आगे बढ़ाएं',
    pullEarlier: '-15मि पहले लाएं',
    rebalanceNow: 'टकराव सुलझाएं',
    undo: 'पूर्ववत करें',
    edit: 'संपादित करें',
    save: 'सहेजें',
    cancel: 'रद्द करें',
    delay15: '+15मि',
    autoShiftedSummary: 'शेड्यूल स्वतः अपडेट हुआ: टकराव से बचने के लिए {count} गतिविधियाँ समायोजित की गईं।',
    travelBlockPrefix: 'प्रस्थान:',
  },
  overview: {
    goodMorning: 'सुप्रभात!',
    goodMorningName: 'सुप्रभात, {name}!',
    useCurrentLocation: 'वर्तमान स्थान उपयोग करें',
    listenBriefing: 'सुबह की AI ऑडियो ब्रीफिंग सुनें',
    kpiWeather: 'लाइव मौसम',
    kpiActivities: 'आज की गतिविधियाँ',
    kpiTopPriorities: 'मुख्य प्राथमिकताएँ',
    kpiDeparture: 'प्रस्थान समय',
    scheduleTitle: 'डायनामिक सुबह का शेड्यूल',
    scheduleSubtitle: 'कोई भी बदलाव होने पर आपका शेड्यूल स्वतः अपडेट हो जाता है।',
    manageSchedule: 'शेड्यूल प्रबंधित करें',
    adjustAiBtn: 'AI समायोजन',
    carryTitle: 'साथ ले जाने का सामान',
    motivationTitle: 'AI सुबह की प्रेरणा',
  },
  settingsView: {
    title: 'प्लान, वैश्विक भाषा और प्रोफ़ाइल',
    languageLabel: 'वैश्विक ऐप भाषा',
    saveProfileBtn: 'प्रोफ़ाइल सहेजें',
  },
});

const ZHTW_BUNDLE: TranslationBundle = mergeBundle(ZH_BUNDLE, {
  nav: {
    ringkasan: { label: '首頁', breadcrumb: '早晨儀表板' },
    jadual: { label: '動態行程與行事曆', breadcrumb: '動態排程、精力與行事曆' },
    persediaan: { label: '路況與準備', breadcrumb: '即時路況、穿搭與早餐' },
    rutin_keluarga: { label: '個人與家庭', breadcrumb: '個人護理與家庭同步' },
    pelan_tetapan: { label: '方案與設定', breadcrumb: '方案、語言與個人檔案' },
    penyelidikan: { label: 'AI 研究', breadcrumb: '深度研究代理' },
    rangka_kerja: { label: '工作流程', breadcrumb: '10 模組架構' },
  },
  overview: { goodMorning: '早安！', goodMorningName: '早安，{name}！' },
});

const TA_BUNDLE: TranslationBundle = mergeBundle(EN_BUNDLE, {
  nav: {
    ringkasan: { label: 'முகப்பு', breadcrumb: 'காலை டாஷ்போர்டு' },
    jadual: { label: 'அட்டவணை & நாட்காட்டி', breadcrumb: 'தானியங்கி அட்டவணை & ஆற்றல்' },
    persediaan: { label: 'போக்குவரத்து & தயாரிப்பு', breadcrumb: 'நேரடி போக்குவரத்து, உடை & காலை உணவு' },
    rutin_keluarga: { label: 'சுய & குடும்பம்', breadcrumb: 'வழக்கம் & குடும்ப ஒருங்கிணைப்பு' },
    pelan_tetapan: { label: 'திட்டம் & அமைப்புகள்', breadcrumb: 'திட்டம், மொழி & சுயவிவரம்' },
    penyelidikan: { label: 'AI ஆராய்ச்சி', breadcrumb: 'ஆழமான ஆராய்ச்சி' },
    rangka_kerja: { label: 'செயல்முறை', breadcrumb: '10-தொகுதி திட்டம்' },
  },
  overview: { goodMorning: 'காலை வணக்கம்!', goodMorningName: 'காலை வணக்கம், {name}!' },
});

const TH_BUNDLE: TranslationBundle = mergeBundle(EN_BUNDLE, {
  nav: {
    ringkasan: { label: 'หน้าหลัก', breadcrumb: 'แดชบอร์ดยามเช้า' },
    jadual: { label: 'ตารางและปฏิทิน', breadcrumb: 'ตารางอัตโนมัติและพลังงาน' },
    persediaan: { label: 'จราจรและเตรียมตัว', breadcrumb: 'จราจรสด การแต่งกาย และอาหารเช้า' },
    rutin_keluarga: { label: 'ส่วนตัวและครอบครัว', breadcrumb: 'กิจวัตรและการประสานครอบครัว' },
    pelan_tetapan: { label: 'แผนและการตั้งค่า', breadcrumb: 'แผน ภาษา และโปรไฟล์' },
    penyelidikan: { label: 'AI วิจัย', breadcrumb: 'การวิจัยเชิงลึก' },
    rangka_kerja: { label: 'ผังงาน', breadcrumb: 'แผนงาน 10 โมดูล' },
  },
  overview: { goodMorning: 'อรุณสวัสดิ์!', goodMorningName: 'อรุณสวัสดิ์ {name}!' },
});

const VI_BUNDLE: TranslationBundle = mergeBundle(EN_BUNDLE, {
  nav: {
    ringkasan: { label: 'Trang chủ', breadcrumb: 'Bảng điều khiển buổi sáng' },
    jadual: { label: 'Lịch trình & Lịch', breadcrumb: 'Lịch tự động & Năng lượng' },
    persediaan: { label: 'Giao thông & Chuẩn bị', breadcrumb: 'Giao thông, Trang phục & Bữa sáng' },
    rutin_keluarga: { label: 'Cá nhân & Gia đình', breadcrumb: 'Thói quen & Đồng bộ gia đình' },
    pelan_tetapan: { label: 'Gói & Cài đặt', breadcrumb: 'Gói, Ngôn ngữ & Hồ sơ' },
    penyelidikan: { label: 'Nghiên cứu AI', breadcrumb: 'Nghiên cứu chuyên sâu' },
    rangka_kerja: { label: 'Quy trình', breadcrumb: 'Kế hoạch 10 mô-đun' },
  },
  overview: { goodMorning: 'Chào buổi sáng!', goodMorningName: 'Chào buổi sáng, {name}!' },
});

const TL_BUNDLE: TranslationBundle = mergeBundle(EN_BUNDLE, {
  nav: {
    ringkasan: { label: 'Home', breadcrumb: 'Dashboard ng Umaga' },
    jadual: { label: 'Iskedyul at Kalendaryo', breadcrumb: 'Dinamikong Iskedyul at Enerhiya' },
    persediaan: { label: 'Trapiko at Paghahanda', breadcrumb: 'Live na Trapiko, Damit at Almusal' },
    rutin_keluarga: { label: 'Sarili at Pamilya', breadcrumb: 'Rutin at Koordinasyon ng Pamilya' },
    pelan_tetapan: { label: 'Plano at Settings', breadcrumb: 'Plano, Wika at Profile' },
    penyelidikan: { label: 'AI Pananaliksik', breadcrumb: 'Malalimang Pananaliksik' },
    rangka_kerja: { label: 'Workflow', breadcrumb: '10-Module Blueprint' },
  },
  overview: { goodMorning: 'Magandang umaga!', goodMorningName: 'Magandang umaga, {name}!' },
});

const DE_BUNDLE: TranslationBundle = mergeBundle(EN_BUNDLE, {
  nav: {
    ringkasan: { label: 'Startseite', breadcrumb: 'Morgen-Dashboard' },
    jadual: { label: 'Zeitplan & Kalender', breadcrumb: 'Dynamischer Plan & Energie' },
    persediaan: { label: 'Verkehr & Vorbereitung', breadcrumb: 'Live-Verkehr, Outfit & Frühstück' },
    rutin_keluarga: { label: 'Ich & Familie', breadcrumb: 'Routine & Familien-Sync' },
    pelan_tetapan: { label: 'Abo & Einstellungen', breadcrumb: 'Plan, Sprache & Profil' },
    penyelidikan: { label: 'KI-Recherche', breadcrumb: 'Tiefenrecherche' },
    rangka_kerja: { label: 'Ablaufplan', breadcrumb: '10-Module-Blueprint' },
  },
  overview: { goodMorning: 'Guten Morgen!', goodMorningName: 'Guten Morgen, {name}!' },
});

const PT_BUNDLE: TranslationBundle = mergeBundle(EN_BUNDLE, {
  nav: {
    ringkasan: { label: 'Início', breadcrumb: 'Painel da Manhã' },
    jadual: { label: 'Agenda e Calendário', breadcrumb: 'Agenda Dinâmica e Energia' },
    persediaan: { label: 'Trânsito e Preparo', breadcrumb: 'Trânsito, Roupa e Café da Manhã' },
    rutin_keluarga: { label: 'Pessoal e Família', breadcrumb: 'Rotina e Coordenação Familiar' },
    pelan_tetapan: { label: 'Planos e Ajustes', breadcrumb: 'Planos, Idioma e Perfil' },
    penyelidikan: { label: 'Pesquisa IA', breadcrumb: 'Pesquisa Profunda' },
    rangka_kerja: { label: 'Fluxo', breadcrumb: 'Plano de 10 Módulos' },
  },
  overview: { goodMorning: 'Bom dia!', goodMorningName: 'Bom dia, {name}!' },
});

const IT_BUNDLE: TranslationBundle = mergeBundle(EN_BUNDLE, {
  nav: {
    ringkasan: { label: 'Home', breadcrumb: 'Dashboard Mattutina' },
    jadual: { label: 'Agenda e Calendario', breadcrumb: 'Programma Dinamico ed Energia' },
    persediaan: { label: 'Traffico e Preparazione', breadcrumb: 'Traffico, Outfit e Colazione' },
    rutin_keluarga: { label: 'Cura e Famiglia', breadcrumb: 'Routine e Famiglia' },
    pelan_tetapan: { label: 'Piani e Impostazioni', breadcrumb: 'Piani, Lingua e Profilo' },
    penyelidikan: { label: 'Ricerca IA', breadcrumb: 'Ricerca Approfondita' },
    rangka_kerja: { label: 'Flusso', breadcrumb: 'Piano 10 Moduli' },
  },
  overview: { goodMorning: 'Buongiorno!', goodMorningName: 'Buongiorno, {name}!' },
});

const NL_BUNDLE: TranslationBundle = mergeBundle(EN_BUNDLE, {
  nav: {
    ringkasan: { label: 'Start', breadcrumb: 'Ochtenddashboard' },
    jadual: { label: 'Planning & Agenda', breadcrumb: 'Dynamische Planning & Energie' },
    persediaan: { label: 'Verkeer & Voorbereiding', breadcrumb: 'Verkeer, Outfit & Ontbijt' },
    rutin_keluarga: { label: 'Zelfzorg & Gezin', breadcrumb: 'Routine & Gezinssync' },
    pelan_tetapan: { label: 'Plan & Instellingen', breadcrumb: 'Plan, Taal & Profiel' },
    penyelidikan: { label: 'AI-Onderzoek', breadcrumb: 'Diepgaand Onderzoek' },
    rangka_kerja: { label: 'Werkstroom', breadcrumb: '10-Modules Blauwdruk' },
  },
  overview: { goodMorning: 'Goedemorgen!', goodMorningName: 'Goedemorgen, {name}!' },
});

const RU_BUNDLE: TranslationBundle = mergeBundle(EN_BUNDLE, {
  nav: {
    ringkasan: { label: 'Главная', breadcrumb: 'Утренняя панель' },
    jadual: { label: 'Расписание и календарь', breadcrumb: 'Динамическое расписание' },
    persediaan: { label: 'Трафик и сборы', breadcrumb: 'Пробки, одежда и завтрак' },
    rutin_keluarga: { label: 'Уход и семья', breadcrumb: 'Привычки и семья' },
    pelan_tetapan: { label: 'Тариф и настройки', breadcrumb: 'Тариф, язык и профиль' },
    penyelidikan: { label: 'ИИ-исследование', breadcrumb: 'Глубокий поиск' },
    rangka_kerja: { label: 'План работы', breadcrumb: '10 модулей' },
  },
  overview: { goodMorning: 'Доброе утро!', goodMorningName: 'Доброе утро, {name}!' },
});

const TR_BUNDLE: TranslationBundle = mergeBundle(EN_BUNDLE, {
  nav: {
    ringkasan: { label: 'Ana Sayfa', breadcrumb: 'Sabah Paneli' },
    jadual: { label: 'Program ve Takvim', breadcrumb: 'Dinamik Program ve Enerji' },
    persediaan: { label: 'Trafik ve Hazırlık', breadcrumb: 'Canlı Trafik, Kıyafet ve Kahvaltı' },
    rutin_keluarga: { label: 'Kişisel ve Aile', breadcrumb: 'Rutin ve Aile Senkronizasyonu' },
    pelan_tetapan: { label: 'Plan ve Ayarlar', breadcrumb: 'Plan, Dil ve Profil' },
    penyelidikan: { label: 'YZ Araştırma', breadcrumb: 'Derin Araştırma' },
    rangka_kerja: { label: 'İş Akışı', breadcrumb: '10 Modül Planı' },
  },
  overview: { goodMorning: 'Günaydın!', goodMorningName: 'Günaydın, {name}!' },
});

const PL_BUNDLE: TranslationBundle = mergeBundle(EN_BUNDLE, {
  overview: { goodMorning: 'Dzień dobry!', goodMorningName: 'Dzień dobry, {name}!' },
});

const SV_BUNDLE: TranslationBundle = mergeBundle(EN_BUNDLE, {
  overview: { goodMorning: 'God morgon!', goodMorningName: 'God morgon, {name}!' },
});

const UK_BUNDLE: TranslationBundle = mergeBundle(EN_BUNDLE, {
  overview: { goodMorning: 'Доброго ранку!', goodMorningName: 'Доброго ранку, {name}!' },
});

const BN_BUNDLE: TranslationBundle = mergeBundle(EN_BUNDLE, {
  overview: { goodMorning: 'সুপ্রভাত!', goodMorningName: 'সুপ্রভাত, {name}!' },
});

const UR_BUNDLE: TranslationBundle = mergeBundle(EN_BUNDLE, {
  overview: { goodMorning: 'صبح بخیر!', goodMorningName: 'صبح بخیر، {name}!' },
});

const FA_BUNDLE: TranslationBundle = mergeBundle(EN_BUNDLE, {
  overview: { goodMorning: 'صبح بخیر!', goodMorningName: 'صبح بخیر، {name}!' },
});

const SW_BUNDLE: TranslationBundle = mergeBundle(EN_BUNDLE, {
  overview: { goodMorning: 'Habari za asubuhi!', goodMorningName: 'Habari za asubuhi, {name}!' },
});

export const TRANSLATIONS: Record<AppLanguage, TranslationBundle> = {
  ms: MS_BUNDLE,
  en: EN_BUNDLE,
  zh: ZH_BUNDLE,
  'zh-TW': ZHTW_BUNDLE,
  ar: AR_BUNDLE,
  id: ID_BUNDLE,
  ta: TA_BUNDLE,
  hi: HI_BUNDLE,
  th: TH_BUNDLE,
  vi: VI_BUNDLE,
  tl: TL_BUNDLE,
  ja: JA_BUNDLE,
  ko: KO_BUNDLE,
  es: ES_BUNDLE,
  fr: FR_BUNDLE,
  de: DE_BUNDLE,
  pt: PT_BUNDLE,
  it: IT_BUNDLE,
  nl: NL_BUNDLE,
  ru: RU_BUNDLE,
  tr: TR_BUNDLE,
  pl: PL_BUNDLE,
  sv: SV_BUNDLE,
  uk: UK_BUNDLE,
  bn: BN_BUNDLE,
  ur: UR_BUNDLE,
  fa: FA_BUNDLE,
  sw: SW_BUNDLE,
};

export function interpolate(
  template: string,
  vars: Record<string, string | number>
): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) =>
    vars[key] !== undefined ? String(vars[key]) : `{${key}}`
  );
}
