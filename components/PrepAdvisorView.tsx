'use client';

import React, { useMemo, useRef, useState } from 'react';
import Image, { type StaticImageData } from 'next/image';
import {
  Camera,
  Car,
  Compass,
  ExternalLink,
  ImagePlus,
  Loader2,
  Navigation,
  RefreshCw,
  Shirt,
  Sparkles,
  Star,
  Store,
  Trash2,
  Utensils,
} from 'lucide-react';
import outfitSmartCasualImg from '@/src/assets/images/outfit_malaysia_editorial_1797608909047.jpg';
import outfitKorporatImg from '@/src/assets/images/outfit_korporat_malaysia_1797650802455.jpg';
import outfitSantaiImg from '@/src/assets/images/outfit_santai_wfh_1797650801563.jpg';
import outfitLuarImg from '@/src/assets/images/outfit_luar_tapak_1797650803016.jpg';
import outfitPerjalananImg from '@/src/assets/images/outfit_perjalanan_harian_1797650803724.jpg';
import breakfastProteinImg from '@/src/assets/images/breakfast_malaysia_editorial_1797608910751.jpg';
import breakfastJimatImg from '@/src/assets/images/breakfast_jimat_rm10_1797650804644.jpg';
import breakfastTradisionalImg from '@/src/assets/images/breakfast_tradisional_my_1797650806813.jpg';
import breakfastSihatImg from '@/src/assets/images/breakfast_sihat_lowcarb_1797650803838.jpg';
import { useI18n } from '@/lib/i18nContext';
import LiveTrafficMap from './LiveTrafficMap';
import PlaceAutocompleteInput from './PlaceAutocompleteInput';
import SectionErrorBoundary from './SectionErrorBoundary';
import type {
  BreakfastOption,
  CarryItem,
  DepartureConfig,
  IngredientPhotoAnalysis,
  NearbyEatery,
  OutfitSuggestion,
  TrafficLevel,
  WeatherData,
} from '@/lib/types';

export const NEARBY_SHOP_STYLE = 'Makan di Kedai Terdekat';

interface PrepAdvisorViewProps {
  weather: WeatherData | null;
  locationDetecting: boolean;
  liveLocationActive: boolean;
  liveLocationUpdatedAt: string | null;
  liveLocationError: string | null;
  onToggleLiveLocation: () => void;
  originCoords: { lat: number; lon: number } | null;
  pinnedDestCoords: { lat: number; lng: number } | null;
  pinningDestination: boolean;
  onSelectDestinationOnMap: (coords: { lat: number; lng: number }) => Promise<void>;
  outfitActivity: string;
  onChangeOutfitActivity: (val: string) => void;
  outfitSuggestion: OutfitSuggestion | null;
  onGenerateOutfit: (activityOverride?: string) => Promise<void>;
  outfitLoading: boolean;
  breakfastBudgetRM: number;
  onChangeBudget: (val: number) => void;
  breakfastIngredients: string;
  onChangeIngredients: (val: string) => void;
  breakfastStyle: string;
  onChangeStyle: (val: string) => void;
  breakfastOptions: BreakfastOption[];
  onGenerateBreakfast: (styleOverride?: string) => Promise<void>;
  breakfastLoading: boolean;
  nearbyEateries: NearbyEatery[];
  nearbyEateriesLoading: boolean;
  nearbyEateriesError: string | null;
  nearbyRadiusMeters: number;
  onFetchNearbyEateries: (radiusOverride?: number) => Promise<void>;
  onSelectEateryAsDestination: (eatery: NearbyEatery) => Promise<void>;
  ingredientPhotoAnalysis: IngredientPhotoAnalysis | null;
  ingredientPhotoLoading: boolean;
  ingredientPhotoError: string | null;
  onAnalyzeIngredientsPhoto: (imageBase64: string, mimeType: string) => Promise<void>;
  onClearIngredientPhoto: () => void;
  language?: string;
  departure: DepartureConfig;
  onUpdateDeparture: (partial: Partial<DepartureConfig>) => void;
  onCheckLiveTraffic: (override?: {
    origin?: string;
    destination?: string;
    originLat?: number | null;
    originLon?: number | null;
    useOriginCoords?: boolean;
    destLat?: number | null;
    destLon?: number | null;
    useDestCoords?: boolean;
  }) => Promise<void>;
  trafficLoading: boolean;
  onApplyTrafficToSchedule: () => Promise<void>;
  replanning: boolean;
  recommendedDeparture: string;
  effectiveTravelMinutes: number;
  rainDelayAdded: boolean;
  carryItems: CarryItem[];
  aiError: string | null;
}

const ACTIVITY_PRESETS = [
  'Pejabat / Smart Casual',
  'Mesyuarat Rasmi / Korporat',
  'Kerja dari Rumah / Santai',
  'Aktiviti Luar / Tapak',
  'Perjalanan & Urusan Harian',
];

const BREAKFAST_STYLES = [
  NEARBY_SHOP_STYLE,
  'Cepat & Tinggi Protein (<15 min)',
  'Jimat Bajet Bawah RM10',
  'Tradisional Malaysia Ringan',
  'Sihat / Rendah Karbohidrat',
];

const RADIUS_OPTIONS = [
  { meters: 1500, label: '1.5 km' },
  { meters: 3000, label: '3 km' },
  { meters: 5000, label: '5 km' },
];

const OUTFIT_IMAGES: Record<string, { img: StaticImageData; alt: string }> = {
  'Pejabat / Smart Casual': {
    img: outfitSmartCasualImg,
    alt: 'Office / Smart Casual weather outfit',
  },
  'Mesyuarat Rasmi / Korporat': {
    img: outfitKorporatImg,
    alt: 'Formal / Corporate meeting outfit',
  },
  'Kerja dari Rumah / Santai': {
    img: outfitSantaiImg,
    alt: 'Work from home / Casual outfit',
  },
  'Aktiviti Luar / Tapak': {
    img: outfitLuarImg,
    alt: 'Outdoor / Field activity outfit',
  },
  'Perjalanan & Urusan Harian': {
    img: outfitPerjalananImg,
    alt: 'Daily travel & errands outfit',
  },
};

const BREAKFAST_IMAGES: Record<string, { img: StaticImageData; alt: string }> = {
  [NEARBY_SHOP_STYLE]: {
    img: breakfastTradisionalImg,
    alt: 'Nearby local breakfast eateries',
  },
  'Cepat & Tinggi Protein (<15 min)': {
    img: breakfastProteinImg,
    alt: 'Quick & High Protein breakfast',
  },
  'Jimat Bajet Bawah RM10': {
    img: breakfastJimatImg,
    alt: 'Budget-friendly breakfast',
  },
  'Tradisional Malaysia Ringan': {
    img: breakfastTradisionalImg,
    alt: 'Light traditional breakfast',
  },
  'Sihat / Rendah Karbohidrat': {
    img: breakfastSihatImg,
    alt: 'Healthy low-carb breakfast',
  },
};

function resolveBreakfastOptionVisual(
  option: BreakfastOption | undefined,
  activeStyle: string
): { img: StaticImageData; alt: string } {
  const styleFallback = BREAKFAST_IMAGES[activeStyle] || BREAKFAST_IMAGES[BREAKFAST_STYLES[1]];
  if (!option) return styleFallback;
  const hay = `${option.name} ${option.ingredientsUsed.join(' ')}`.toLowerCase();

  if (
    hay.includes('avokado') ||
    hay.includes('avocado') ||
    hay.includes('salad') ||
    hay.includes('bayam') ||
    hay.includes('spinach') ||
    hay.includes('omelet') ||
    hay.includes('ayam panggang') ||
    hay.includes('grilled chicken') ||
    hay.includes('low-carb') ||
    hay.includes('rendah karbo')
  ) {
    return { img: breakfastSihatImg, alt: option.name };
  }
  if (
    hay.includes('roti canai') ||
    hay.includes('kuih') ||
    hay.includes('teh tarik') ||
    hay.includes('bihun') ||
    hay.includes('mee') ||
    hay.includes('lempeng')
  ) {
    return { img: breakfastTradisionalImg, alt: option.name };
  }
  if (
    hay.includes('nasi lemak') ||
    hay.includes('kaya') ||
    hay.includes('sambal') ||
    hay.includes('teh o') ||
    option.estimatedCostRM <= 6
  ) {
    return { img: breakfastJimatImg, alt: option.name };
  }
  return { img: styleFallback.img, alt: option.name };
}

function formatDistanceLabel(km: number): string {
  if (!Number.isFinite(km) || km < 0) return '—';
  if (km < 1) {
    return `${Math.max(20, Math.round(km * 1000))} m`;
  }
  return `${km.toFixed(1)} km`;
}

function resizeImageFileToJpeg(file: File): Promise<{ base64: string; dataUrl: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca fail gambar.'));
    reader.onload = () => {
      const img = new window.Image();
      img.onerror = () => reject(new Error('Format gambar tidak disokong.'));
      img.onload = () => {
        const maxDim = 1024;
        let width = img.width;
        let height = img.height;
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, width);
        canvas.height = Math.max(1, height);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas tidak tersedia.'));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
        const base64 = dataUrl.split(',')[1] || '';
        if (!base64) {
          reject(new Error('Gagal memproses gambar.'));
          return;
        }
        resolve({ base64, dataUrl, mimeType: 'image/jpeg' });
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

export default function PrepAdvisorView({
  weather,
  locationDetecting,
  liveLocationActive,
  liveLocationUpdatedAt,
  liveLocationError,
  onToggleLiveLocation,
  originCoords,
  pinnedDestCoords,
  pinningDestination,
  onSelectDestinationOnMap,
  outfitActivity,
  onChangeOutfitActivity,
  outfitSuggestion,
  onGenerateOutfit,
  outfitLoading,
  breakfastBudgetRM,
  onChangeBudget,
  breakfastIngredients,
  onChangeIngredients,
  breakfastStyle,
  onChangeStyle,
  breakfastOptions,
  onGenerateBreakfast,
  breakfastLoading,
  nearbyEateries,
  nearbyEateriesLoading,
  nearbyEateriesError,
  nearbyRadiusMeters,
  onFetchNearbyEateries,
  onSelectEateryAsDestination,
  ingredientPhotoAnalysis,
  ingredientPhotoLoading,
  ingredientPhotoError,
  onAnalyzeIngredientsPhoto,
  onClearIngredientPhoto,
  language: propsLanguage = 'ms',
  departure,
  onUpdateDeparture,
  onCheckLiveTraffic,
  trafficLoading,
  onApplyTrafficToSchedule,
  replanning,
  recommendedDeparture,
  effectiveTravelMinutes,
  rainDelayAdded,
  carryItems,
  aiError,
}: PrepAdvisorViewProps) {
  const { t, fmt } = useI18n();
  const uncheckedCarry = carryItems.filter((c) => !c.checked);
  const live = departure.liveTraffic;

  // Draft-or-prop numeric inputs so inputs stay synced with external updates AND can be cleared completely
  const [budgetDraft, setBudgetDraft] = useState<string | null>(null);
  const [bufferDraft, setBufferDraft] = useState<string | null>(null);
  const [travelMinsDraft, setTravelMinsDraft] = useState<string | null>(null);
  const [selectedBreakfastIdx, setSelectedBreakfastIdx] = useState<number | null>(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);
  const [photoReadError, setPhotoReadError] = useState<string | null>(null);

  const mapSectionRef = useRef<HTMLDivElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const uploadInputRef = useRef<HTMLInputElement | null>(null);

  const budgetValue =
    budgetDraft !== null ? budgetDraft : breakfastBudgetRM > 0 ? String(breakfastBudgetRM) : '';
  const bufferValue = bufferDraft !== null ? bufferDraft : String(departure.prepBufferMinutes);
  const travelMinsValue =
    travelMinsDraft !== null ? travelMinsDraft : String(departure.travelMinutes);

  const activeOutfitVisual =
    OUTFIT_IMAGES[outfitActivity] || OUTFIT_IMAGES[ACTIVITY_PRESETS[0]];

  const activeBreakfastVisual = useMemo(() => {
    if (selectedBreakfastIdx !== null && breakfastOptions[selectedBreakfastIdx]) {
      return resolveBreakfastOptionVisual(breakfastOptions[selectedBreakfastIdx], breakfastStyle);
    }
    return BREAKFAST_IMAGES[breakfastStyle] || BREAKFAST_IMAGES[BREAKFAST_STYLES[1]];
  }, [selectedBreakfastIdx, breakfastOptions, breakfastStyle]);

  const handleBudgetInputChange = (raw: string) => {
    const cleaned = raw.replace(/[^0-9]/g, '').replace(/^0+(?=\d)/, '');
    setBudgetDraft(cleaned);
    if (cleaned === '') {
      onChangeBudget(0);
    } else {
      const parsed = Math.min(200, Number(cleaned));
      onChangeBudget(parsed);
    }
  };

  const handleBufferInputChange = (raw: string) => {
    const cleaned = raw.replace(/[^0-9]/g, '').replace(/^0+(?=\d)/, '');
    setBufferDraft(cleaned);
    if (cleaned === '') {
      onUpdateDeparture({ prepBufferMinutes: 0 });
    } else {
      onUpdateDeparture({ prepBufferMinutes: Math.min(120, Number(cleaned)) });
    }
  };

  const handleTravelMinsInputChange = (raw: string) => {
    const cleaned = raw.replace(/[^0-9]/g, '').replace(/^0+(?=\d)/, '');
    setTravelMinsDraft(cleaned);
    if (cleaned === '') {
      onUpdateDeparture({ travelMinutes: 0 });
    } else {
      onUpdateDeparture({ travelMinutes: Math.min(300, Number(cleaned)) });
    }
  };

  const handlePickOutfitActivity = (act: string) => {
    onChangeOutfitActivity(act);
    void onGenerateOutfit(act);
  };

  const handlePickBreakfastStyle = (style: string) => {
    setSelectedBreakfastIdx(null);
    onChangeStyle(style);
    if (style === NEARBY_SHOP_STYLE) {
      void onFetchNearbyEateries();
    } else {
      void onGenerateBreakfast(style);
    }
  };

  const handleSelectEatery = (shop: NearbyEatery) => {
    void onSelectEateryAsDestination(shop);
    mapSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const handleIngredientFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setPhotoReadError('Sila pilih fail gambar (JPEG, PNG atau WebP).');
      return;
    }
    setPhotoReadError(null);
    try {
      const { base64, dataUrl, mimeType } = await resizeImageFileToJpeg(file);
      setPhotoPreviewUrl(dataUrl);
      setSelectedBreakfastIdx(null);
      await onAnalyzeIngredientsPhoto(base64, mimeType);
    } catch (err) {
      setPhotoReadError(err instanceof Error ? err.message : 'Gagal memproses foto bahan.');
    }
  };

  const handleClearPhoto = () => {
    setPhotoPreviewUrl(null);
    setPhotoReadError(null);
    onClearIngredientPhoto();
  };

  const mapOriginLat = live?.originCoords?.lat ?? originCoords?.lat ?? weather?.lat ?? 5.363;
  const mapOriginLng = live?.originCoords?.lng ?? originCoords?.lon ?? weather?.lon ?? 100.4667;
  const mapDestLat = live?.destinationCoords?.lat ?? pinnedDestCoords?.lat ?? null;
  const mapDestLng = live?.destinationCoords?.lng ?? pinnedDestCoords?.lng ?? null;

  const isNearbyStyle = breakfastStyle === NEARBY_SHOP_STYLE;

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const loadTrafficData = async () => {
    setLoading(true);
    setError(null);
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);
    try {
      await new Promise((resolve) => setTimeout(resolve, 600));
    } catch (err: any) {
      throw new Error(err?.name === 'AbortError' ? 'Permintaan tamat masa. Sila cuba lagi.' : 'Gagal memuatkan data trafik.');
    } finally {
      clearTimeout(timeoutId);
      setLoading(false);
    }
  };

  React.useEffect(() => {
    let isMounted = true;
    loadTrafficData()
      .catch(err => { if (isMounted) setError(err); });
    return () => { isMounted = false; };
  }, []);

  if (loading) return <div className="p-8 text-center text-[#7A6A5E]">Memuatkan paparan...</div>;
  if (error) return (
    <div className="p-6 text-center space-y-4">
      <p className="text-sm text-[#9E3F34]">{error.message}</p>
      <button onClick={() => void loadTrafficData()} className="px-4 py-2 bg-[#3B2E26] text-white rounded-xl text-sm font-medium">Cuba Semula</button>
    </div>
  );

  return (
    <div className="space-y-8">
      <div className="space-y-1">
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#3B2E26] tracking-tight">
          {t.prepView.title}
        </h1>
        <p className="text-sm sm:text-[15px] text-[#7A6A5E] leading-relaxed">
          {t.prepView.subtitle}
        </p>
      </div>

      {aiError && (
        <div className="p-4 rounded-2xl border border-[#F0C2BA] bg-[#FDF1EE] text-sm text-[#9E3F34]">
          {aiError}
        </div>
      )}

      {/* 1. Smart Departure & Live Traffic AI */}
      <section className="bg-[#FFF9F1] border border-[#EFE3D1] rounded-3xl p-6 sm:p-7 shadow-[0_4px_16px_rgba(92,70,50,0.04)] space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-[#F2E7D8]">
          <div className="space-y-1">
            <h2 className="font-display text-lg font-bold text-[#3B2E26] flex items-center gap-2">
              <Car className="w-5 h-5 text-[#6A8FA9]" />
              <span>{t.prepView.departureTitle}</span>
            </h2>
            <p className="text-sm text-[#7A6A5E]">{t.prepView.departureSubtitle}</p>
          </div>
          <div className="flex flex-wrap items-center gap-4 shrink-0">
            <div className="text-start md:text-end">
              <p className="text-xs text-[#8C7B6E]">{t.prepView.recommendedDeparture}</p>
              <p className="font-mono tabular-nums text-2xl sm:text-3xl font-bold text-[#EE855E]">
                {recommendedDeparture}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void onCheckLiveTraffic()}
              disabled={trafficLoading || (!departure.destination.trim() && !pinnedDestCoords)}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#EE855E] hover:bg-[#DF724A] rounded-2xl shadow-[0_4px_12px_rgba(238,133,94,0.28)] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              {trafficLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Navigation className="w-4 h-4" />
              )}
              <span>{t.prepView.calcTrafficBtn}</span>
            </button>
          </div>
        </div>

        {/* Single Continuous Live GPS Location Button Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-[#FDF7EE] border border-[#EFE3D1]">
          <div className="flex flex-wrap items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onToggleLiveLocation}
              disabled={locationDetecting}
              className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 ${
                liveLocationActive
                  ? 'bg-[#4E8577] hover:bg-[#3F7164]'
                  : 'bg-[#EE855E] hover:bg-[#DF724A]'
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

            <div className="min-w-0 space-y-0.5">
              <p className="text-xs sm:text-sm font-semibold text-[#3B2E26] truncate">
                {departure.origin || weather?.city || t.overview.detectingLocation}
                {liveLocationActive && liveLocationUpdatedAt ? (
                  <span className="ms-2 font-mono text-xs text-[#4E8577]">
                    ({liveLocationUpdatedAt})
                  </span>
                ) : null}
              </p>
              <p className="text-xs text-[#7A6A5E]">{t.prepView.liveLocTrackingHint}</p>
            </div>
          </div>

          {liveLocationError && (
            <p className="text-xs font-medium text-[#9E3F34] shrink-0">{liveLocationError}</p>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
          <div className="lg:col-span-2">
            <label htmlFor="dep-origin" className="block text-sm font-semibold text-[#5A4B40] mb-1.5">
              {t.prepView.originLabel}
            </label>
            <PlaceAutocompleteInput
              id="dep-origin"
              value={departure.origin}
              language={propsLanguage}
              placeholder={t.prepView.originPlaceholder}
              iconColorClass="text-[#6FA69A]"
              onChangeText={(text) => onUpdateDeparture({ origin: text })}
              onSelectPlace={(place) => {
                onUpdateDeparture({ origin: place.label });
                if (
                  departure.destination.trim() &&
                  typeof place.lat === 'number' &&
                  typeof place.lon === 'number'
                ) {
                  void onCheckLiveTraffic({
                    origin: place.label,
                    originLat: place.lat,
                    originLon: place.lon,
                    useOriginCoords: true,
                  });
                }
              }}
              onEnterSubmit={() => {
                if (departure.destination.trim()) {
                  void onCheckLiveTraffic();
                }
              }}
            />
          </div>

          <div className="lg:col-span-2">
            <label htmlFor="dep-dest" className="block text-sm font-semibold text-[#5A4B40] mb-1.5">
              {t.prepView.destLabel}
            </label>
            <PlaceAutocompleteInput
              id="dep-dest"
              value={departure.destination}
              language={propsLanguage}
              placeholder={t.prepView.destPlaceholder}
              iconColorClass="text-[#EE855E]"
              onChangeText={(text) => onUpdateDeparture({ destination: text })}
              onSelectPlace={(place) => {
                onUpdateDeparture({ destination: place.label });
                void onCheckLiveTraffic({
                  destination: place.label,
                  destLat: typeof place.lat === 'number' ? place.lat : null,
                  destLon: typeof place.lon === 'number' ? place.lon : null,
                  useDestCoords: typeof place.lat === 'number' && typeof place.lon === 'number',
                });
              }}
              onEnterSubmit={() => {
                if (departure.destination.trim()) {
                  void onCheckLiveTraffic();
                }
              }}
            />
          </div>

          <div>
            <label htmlFor="dep-arrive" className="block text-sm font-semibold text-[#5A4B40] mb-1.5">
              {t.prepView.arriveLabel}
            </label>
            <input
              id="dep-arrive"
              type="time"
              value={departure.arrivalTime}
              onChange={(e) => onUpdateDeparture({ arrivalTime: e.target.value })}
              className="w-full px-3.5 py-2.5 font-mono tabular-nums text-sm text-[#3B2E26] bg-[#FDF7EE] border border-[#EBDCCB] rounded-xl focus:outline-none focus:bg-white focus:border-[#EE855E]"
            />
          </div>

          <div>
            <label htmlFor="dep-buffer" className="block text-sm font-semibold text-[#5A4B40] mb-1.5">
              {t.prepView.bufferLabel}
            </label>
            <input
              id="dep-buffer"
              type="text"
              inputMode="numeric"
              value={bufferValue}
              onChange={(e) => handleBufferInputChange(e.target.value)}
              onBlur={() => setBufferDraft(null)}
              placeholder="0"
              className="w-full px-3.5 py-2.5 font-mono tabular-nums text-sm text-[#3B2E26] bg-[#FDF7EE] border border-[#EBDCCB] rounded-xl focus:outline-none focus:bg-white focus:border-[#EE855E]"
            />
          </div>
        </div>

        {/* Live AI Traffic Result */}
        {live && (
          <div className="rounded-2xl border border-[#C1D4E0] bg-[#D6E3EB]/50 p-5 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm">
                <span className="font-bold text-[#273542]">
                  {t.prepView.liveEstimate} ({live.checkedAt})
                </span>
                <span aria-hidden="true" className="text-[#7E99B0]">
                  ·
                </span>
                <span className="font-mono tabular-nums font-bold text-[#C85A34]">
                  {live.distanceKm ? `${live.distanceKm} km · ` : ''}
                  {live.liveDurationMin} min
                </span>
                <span className="font-mono tabular-nums text-[#344B61]">
                  ({t.prepView.delayLabel} +{live.delayMinutes} min)
                </span>
              </div>
              <button
                type="button"
                onClick={onApplyTrafficToSchedule}
                disabled={replanning}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#6FA69A] hover:bg-[#5B9185] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
              >
                {replanning ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Sparkles className="w-4 h-4" />
                )}
                <span>{t.prepView.alignTrafficBtn}</span>
              </button>
            </div>

            <div className="rounded-xl bg-white/75 border border-[#C1D4E0]/80 px-3.5 py-2.5 space-y-1">
              <p className="text-xs font-medium text-[#3B5975]">
                <strong className="text-[#273542]">Alamat disahkan:</strong>{' '}
                {live.originLabel} → {live.destinationLabel}
              </p>
              <p className="text-xs font-mono tabular-nums text-[#273542]">
                Memandu {live.liveDurationMin} min + Hujan {rainDelayAdded ? '+5 min' : '0 min'} + Penampan {departure.prepBufferMinutes} min = Bertolak{' '}
                <strong className="text-[#C85A34]">{live.recommendedDeparture}</strong> → Tiba{' '}
                <strong>{departure.arrivalTime}</strong>
              </p>
            </div>

            <p className="text-sm sm:text-[15px] text-[#2E3F50] leading-relaxed">{live.trafficSummary}</p>
            <p className="text-sm text-[#4C667E]">
              <strong className="text-[#273542]">{t.prepView.routeSuggestion}:</strong>{' '}
              {live.routeNotes}
            </p>

            {live.sources.length > 0 && (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1 text-xs text-[#3B5975]">
                {live.sources.map((src) => (
                  <a
                    key={src.url}
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-medium hover:underline"
                  >
                    <span className="truncate max-w-[200px]">{src.title}</span>
                    <ExternalLink className="w-3 h-3 shrink-0" />
                  </a>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Interactive Google Maps Live Traffic, Click-to-Pin Destination & Nearby Eateries View */}
        <div ref={mapSectionRef}>
          <SectionErrorBoundary sectionName="Peta Trafik Live" compact>
            <LiveTrafficMap
              originLat={mapOriginLat}
              originLng={mapOriginLng}
              originLabel={departure.origin || weather?.city || t.prepView.originLabel}
              destinationLat={mapDestLat}
              destinationLng={mapDestLng}
              destinationLabel={live?.destinationLabel || departure.destination || t.prepView.destLabel}
              encodedPolyline={live?.encodedPolyline ?? null}
              routeDescription={live?.routeDescription ?? null}
              pinningDestination={pinningDestination || trafficLoading}
              onSelectDestinationOnMap={(coords) => void onSelectDestinationOnMap(coords)}
              nearbyEateries={nearbyEateries}
              onSelectEateryOnMap={handleSelectEatery}
            />
          </SectionErrorBoundary>
        </div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pt-4 border-t border-[#F2E7D8]">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-sm font-semibold text-[#5A4B40]">
              {t.prepView.trafficCondition}:
            </span>
            <div className="inline-flex items-center gap-1 p-1 bg-[#F3E9DB] rounded-xl">
              {(['lancar', 'sederhana', 'sesak'] as TrafficLevel[]).map((level) => (
                <button
                  key={level}
                  type="button"
                  onClick={() => onUpdateDeparture({ traffic: level })}
                  className={`px-3.5 py-1.5 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    departure.traffic === level
                      ? 'bg-[#6FA69A] text-white'
                      : 'text-[#6B5A4E] hover:text-[#3B2E26]'
                  }`}
                >
                  {t.traffic[level]}
                </button>
              ))}
            </div>
            <label
              htmlFor="dep-mins"
              className="text-sm text-[#7A6A5E] inline-flex items-center gap-1.5"
            >
              <span>{t.prepView.baseLabel}:</span>
              <input
                id="dep-mins"
                type="text"
                inputMode="numeric"
                value={travelMinsValue}
                onChange={(e) => handleTravelMinsInputChange(e.target.value)}
                onBlur={() => setTravelMinsDraft(null)}
                placeholder="25"
                className="w-16 px-2.5 py-1.5 font-mono tabular-nums text-sm text-[#3B2E26] bg-[#FDF7EE] border border-[#EBDCCB] rounded-xl focus:outline-none focus:border-[#EE855E]"
              />
              <span>min</span>
            </label>
          </div>

          <div className="text-sm text-[#5A4B40] font-mono tabular-nums">
            {t.prepView.totalTravelBuffer}:{' '}
            <strong className="text-[#3B2E26]">{effectiveTravelMinutes} min</strong>
            {rainDelayAdded && (
              <span className="text-[#C87628]"> ({t.prepView.rainBufferIncluded})</span>
            )}
          </div>
        </div>

        <div className="text-sm pt-3 border-t border-[#F2E7D8]">
          {carryItems.length === 0 ? (
            <span className="text-[#7A6A5E]">{t.prepView.carryEmptyNote}</span>
          ) : uncheckedCarry.length === 0 ? (
            <span className="text-[#4B8275] font-semibold">{t.prepView.carryAllReadyNote}</span>
          ) : (
            <span className="text-[#B86A1E] font-semibold">
              {fmt(t.prepView.carryMissingNote, {
                count: uncheckedCarry.length,
                items: uncheckedCarry.map((c) => c.label).join(', '),
              })}
            </span>
          )}
        </div>
      </section>

      {/* 2. Daily Weather Outfit AI */}
      <section className="bg-[#FFF9F1] border border-[#EFE3D1] rounded-3xl p-6 sm:p-7 shadow-[0_4px_16px_rgba(92,70,50,0.04)] flex flex-col lg:flex-row gap-6 items-start">
        <div className="w-full lg:w-80 shrink-0 space-y-2.5">
          <div className="w-full aspect-[4/3] rounded-2xl overflow-hidden bg-[#EDE3D4] border border-[#EFE3D1] relative">
            <Image
              key={outfitActivity}
              src={activeOutfitVisual.img}
              alt={activeOutfitVisual.alt}
              width={600}
              height={448}
              sizes="(max-width: 1024px) 100vw, 320px"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <p className="text-xs font-semibold text-[#5A4B40] dark:text-[#D4C5B9]">
            {t.prepView.outfitSelectedStyle.replace(/:+$/, '')}: {outfitActivity}
          </p>
          <p className="text-xs sm:text-[13px] text-[#5A4B40] dark:text-[#D4C5B9] font-mono tabular-nums">
            {weather
              ? `${weather.city} · ${weather.tempC}°C · ${t.overview.kpiRain} ${weather.rainChance}%`
              : t.overview.detectingLocation}
          </p>
        </div>

        <div className="flex-1 min-w-0 space-y-5 w-full">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
            <div className="space-y-1">
              <h2 className="font-display text-lg font-bold text-[#3B2E26] flex items-center gap-2">
                <Shirt className="w-5 h-5 text-[#6FA69A]" />
                <span>{t.prepView.outfitTitle}</span>
              </h2>
              <p className="text-sm text-[#7A6A5E]">
                {weather
                  ? `${weather.conditionLabel} (${weather.tempC}°C) · ${t.overview.kpiHumidity} ${weather.humidity}%`
                  : t.prepView.outfitEmpty}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void onGenerateOutfit(outfitActivity)}
              disabled={outfitLoading}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#EE855E] hover:bg-[#DF724A] rounded-2xl shadow-[0_4px_10px_rgba(238,133,94,0.28)] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              {outfitLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <RefreshCw className="w-4 h-4" />
              )}
              <span>{t.prepView.outfitBtn}</span>
            </button>
          </div>

          <div className="space-y-2">
            <p className="text-sm font-semibold text-[#5A4B40]">{t.prepView.outfitPickLabel}</p>
            <div className="flex flex-wrap gap-2">
              {ACTIVITY_PRESETS.map((act) => {
                const isSelected = outfitActivity === act;
                return (
                  <button
                    key={act}
                    type="button"
                    onClick={() => handlePickOutfitActivity(act)}
                    disabled={outfitLoading}
                    className={`px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-xl border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#6FA69A] text-white border-[#6FA69A]'
                        : 'bg-[#FDF7EE] text-[#5A4B40] border-[#EBDCCB] hover:border-[#6FA69A]'
                    }`}
                  >
                    {act}
                  </button>
                );
              })}
            </div>
          </div>

          {outfitLoading ? (
            <div className="pt-4 border-t border-[#F2E7D8] flex items-center gap-2.5 text-sm text-[#6B5A4E]">
              <Loader2 className="w-4 h-4 animate-spin text-[#EE855E]" />
              <span>{fmt(t.prepView.outfitLoading, { activity: outfitActivity })}</span>
            </div>
          ) : outfitSuggestion ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 pt-4 border-t border-[#F2E7D8]">
              <div>
                <p className="text-xs font-medium text-[#8C7B6E]">{t.prepView.outfitTop}</p>
                <p className="text-sm sm:text-[15px] font-semibold text-[#3B2E26] mt-0.5 leading-snug">
                  {outfitSuggestion.top}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-[#8C7B6E]">{t.prepView.outfitBottom}</p>
                <p className="text-sm sm:text-[15px] font-semibold text-[#3B2E26] mt-0.5 leading-snug">
                  {outfitSuggestion.bottom}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-[#8C7B6E]">{t.prepView.outfitFootwear}</p>
                <p className="text-sm sm:text-[15px] font-semibold text-[#3B2E26] mt-0.5 leading-snug">
                  {outfitSuggestion.footwear}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-[#8C7B6E]">
                  {t.prepView.outfitAccessories}
                </p>
                <p className="text-sm sm:text-[15px] font-semibold text-[#3B2E26] mt-0.5 leading-snug">
                  {outfitSuggestion.accessories.join(' · ')}
                </p>
              </div>
              <div className="sm:col-span-2 pt-3 border-t border-[#F2E7D8]">
                <p className="text-sm text-[#5A4B40] leading-relaxed">
                  <strong className="text-[#3B2E26]">{t.prepView.outfitReason}:</strong>{' '}
                  {outfitSuggestion.reason} <span className="text-[#C8B8A6]">·</span>{' '}
                  <strong className="text-[#3B2E26]">{t.prepView.outfitFabricTip}:</strong>{' '}
                  {outfitSuggestion.fabricTip}
                </p>
              </div>
            </div>
          ) : (
            <div className="pt-4 border-t border-[#F2E7D8] text-sm text-[#7A6A5E]">
              {t.prepView.outfitEmpty}
            </div>
          )}
        </div>
      </section>

      {/* 3. AI Breakfast Planner (with Nearby Google Maps Eateries + Kitchen Ingredients Photo AI) */}
      <section className="bg-[#FFF9F1] border border-[#EFE3D1] rounded-3xl p-6 sm:p-7 shadow-[0_4px_16px_rgba(92,70,50,0.04)] flex flex-col lg:flex-row gap-6 items-start">
        <div className="w-full lg:w-80 shrink-0 space-y-2.5">
          <div className="w-full aspect-[4/3] rounded-2xl overflow-hidden bg-[#F5E6CA] border border-[#EFE3D1] relative">
            {photoPreviewUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={photoPreviewUrl}
                alt="Foto bahan masakan di dapur"
                className="w-full h-full object-cover"
              />
            ) : (
              <Image
                key={`${breakfastStyle}-${selectedBreakfastIdx ?? 'default'}`}
                src={activeBreakfastVisual.img}
                alt={activeBreakfastVisual.alt}
                width={600}
                height={448}
                sizes="(max-width: 1024px) 100vw, 320px"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            )}
          </div>
          <p className="text-xs font-semibold text-[#5A4B40] dark:text-[#D4C5B9] truncate">
            {photoPreviewUrl && ingredientPhotoAnalysis
              ? fmt(t.prepView.photoDetectedTitle, {
                  count: ingredientPhotoAnalysis.ingredientCount,
                })
              : selectedBreakfastIdx !== null && breakfastOptions[selectedBreakfastIdx]
                ? breakfastOptions[selectedBreakfastIdx].name
                : `${t.prepView.outfitSelectedStyle.replace(/:+$/, '')}: ${isNearbyStyle ? t.prepView.nearbyShopStyle : breakfastStyle}`}
          </p>
          {(breakfastBudgetRM > 0 || (isNearbyStyle ? nearbyEateries.length : breakfastOptions.length) > 0) ? (
            <p className="text-xs sm:text-[13px] text-[#5A4B40] dark:text-[#D4C5B9] font-mono tabular-nums">
              {breakfastBudgetRM > 0 ? `${t.prepView.breakfastBudget}: RM ${breakfastBudgetRM} · ` : ''}
              {isNearbyStyle ? `${nearbyEateries.length} kedai` : `${breakfastOptions.length} cadangan`}
            </p>
          ) : (
            <p className="text-xs text-[#6B5A4E] dark:text-[#B8A89A]">
              Tekan butang di sebelah untuk cadangan menu &amp; anggaran bajet AI.
            </p>
          )}
        </div>

        <div className="flex-1 min-w-0 space-y-5 w-full">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
            <div className="space-y-1">
              <h2 className="font-display text-lg font-bold text-[#3B2E26] flex items-center gap-2">
                <Utensils className="w-5 h-5 text-[#D69B3A]" />
                <span>{t.prepView.breakfastTitle}</span>
              </h2>
              <p className="text-sm text-[#7A6A5E]">{t.prepView.breakfastSubtitle}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setSelectedBreakfastIdx(null);
                if (isNearbyStyle) {
                  void onFetchNearbyEateries();
                } else {
                  void onGenerateBreakfast(breakfastStyle);
                }
              }}
              disabled={breakfastLoading || nearbyEateriesLoading}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#6FA69A] hover:bg-[#5B9185] rounded-2xl shadow-[0_4px_10px_rgba(111,166,154,0.28)] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              {breakfastLoading || nearbyEateriesLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <RefreshCw className="w-4 h-4" />
              )}
              <span>{isNearbyStyle ? t.prepView.nearbyShopsRefresh : t.prepView.breakfastBtn}</span>
            </button>
          </div>

          <div className="space-y-2">
            <p className="text-sm font-semibold text-[#5A4B40]">{t.prepView.breakfastPickStyle}</p>
            <div className="flex flex-wrap gap-2">
              {BREAKFAST_STYLES.map((st) => {
                const isSelected = breakfastStyle === st;
                const isShop = st === NEARBY_SHOP_STYLE;
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => handlePickBreakfastStyle(st)}
                    disabled={breakfastLoading || nearbyEateriesLoading}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-xl border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#EE855E] text-white border-[#EE855E]'
                        : 'bg-[#FDF7EE] text-[#5A4B40] border-[#EBDCCB] hover:border-[#EE855E]'
                    }`}
                  >
                    {isShop && <Store className="w-3.5 h-3.5 shrink-0" />}
                    <span>{isShop ? t.prepView.nearbyShopStyle : st}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Nearby Breakfast Eateries Panel (Google Maps Places API New) */}
          {isNearbyStyle && (
            <div className="rounded-2xl border border-[#E5D3BA] bg-[#FDF7EE] p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Store className="w-4 h-4 text-[#D69B3A] shrink-0" />
                  <h3 className="font-display text-sm sm:text-base font-bold text-[#3B2E26] truncate">
                    {t.prepView.nearbyShopsTitle}
                  </h3>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {RADIUS_OPTIONS.map((opt) => (
                    <button
                      key={opt.meters}
                      type="button"
                      onClick={() => void onFetchNearbyEateries(opt.meters)}
                      disabled={nearbyEateriesLoading}
                      className={`px-2.5 py-1 text-xs font-mono font-semibold rounded-lg border transition-colors cursor-pointer ${
                        nearbyRadiusMeters === opt.meters
                          ? 'bg-[#3B2E26] text-white border-[#3B2E26]'
                          : 'bg-white text-[#5A4B40] border-[#E5D6C3] hover:border-[#3B2E26]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => void onFetchNearbyEateries()}
                    disabled={nearbyEateriesLoading}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-[#4E8577] bg-white hover:bg-[#EFF6F3] border border-[#CFE0D9] rounded-lg cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`w-3 h-3 ${nearbyEateriesLoading ? 'animate-spin' : ''}`}
                    />
                    <span>{t.prepView.nearbyShopsRefresh}</span>
                  </button>
                </div>
              </div>

              {nearbyEateriesError && (
                <p className="text-xs sm:text-sm text-[#9E3F34] bg-[#FDF1EE] border border-[#F0C2BA] rounded-xl px-3.5 py-2.5">
                  {nearbyEateriesError}
                </p>
              )}

              {nearbyEateriesLoading ? (
                <div className="py-5 flex items-center gap-2.5 text-sm text-[#6B5A4E]">
                  <Loader2 className="w-4 h-4 animate-spin text-[#EE855E]" />
                  <span>{t.prepView.nearbyShopsLoading}</span>
                </div>
              ) : nearbyEateries.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {nearbyEateries.map((shop) => {
                    const safeMapUrl =
                      shop.googleMapsUri && shop.googleMapsUri.startsWith('https://')
                        ? shop.googleMapsUri
                        : null;
                    return (
                      <div
                        key={shop.id}
                        className="p-3.5 rounded-2xl bg-white border border-[#EFE3D1] flex flex-col justify-between gap-3 hover:border-[#DFC4A6] transition-colors"
                      >
                        <div className="space-y-1">
                          <div className="flex items-start justify-between gap-2">
                            <h4 className="text-sm font-bold text-[#3B2E26] leading-snug">
                              {shop.name}
                            </h4>
                            <span className="font-mono tabular-nums text-xs font-semibold text-[#C85A34] bg-[#FAD7C7]/60 px-2 py-0.5 rounded-lg shrink-0">
                              {formatDistanceLabel(shop.distanceKm)}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#6B5A4E]">
                            <span>{shop.primaryType}</span>
                            {shop.rating !== null && (
                              <span className="inline-flex items-center gap-0.5 font-mono font-semibold text-[#B47A1E]">
                                <Star className="w-3 h-3 fill-[#F0BA54] text-[#D69B3A]" />
                                {shop.rating.toFixed(1)}
                                {shop.userRatingCount ? ` (${shop.userRatingCount})` : ''}
                              </span>
                            )}
                            {shop.openNow !== null && (
                              <span
                                className={`font-semibold ${
                                  shop.openNow ? 'text-[#3F7E6C]' : 'text-[#A65345]'
                                }`}
                              >
                                · {shop.openNow ? t.prepView.nearbyOpenNow : t.prepView.nearbyClosedNow}
                              </span>
                            )}
                          </div>
                          {shop.address && (
                            <p className="text-xs text-[#8C7B6E] line-clamp-2">{shop.address}</p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => handleSelectEatery(shop)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#EE855E] hover:bg-[#DF724A] rounded-xl transition-colors cursor-pointer"
                          >
                            <Navigation className="w-3.5 h-3.5" />
                            <span>{t.prepView.nearbyPinOnMap}</span>
                          </button>
                          {safeMapUrl && (
                            <a
                              href={safeMapUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#5A4B40] bg-[#FDF7EE] hover:bg-[#F3E9DB] border border-[#E6D8C6] rounded-xl transition-colors"
                            >
                              <span>{t.prepView.nearbyOpenMaps}</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-sm text-[#7A6A5E]">{t.prepView.nearbyShopsEmpty}</p>
              )}
            </div>
          )}

          {/* Budget & Kitchen Ingredients (with Camera Photo Capture + Multimodal AI Analysis) */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-4">
              <label htmlFor="bf-budget" className="block text-sm font-semibold text-[#5A4B40] mb-1.5">
                {t.prepView.breakfastBudget}
              </label>
              <input
                id="bf-budget"
                type="text"
                inputMode="numeric"
                value={budgetValue}
                onChange={(e) => handleBudgetInputChange(e.target.value)}
                onBlur={() => setBudgetDraft(null)}
                placeholder="10"
                className="w-full px-3.5 py-2.5 font-mono tabular-nums text-sm text-[#3B2E26] bg-[#FDF7EE] border border-[#EBDCCB] rounded-xl focus:outline-none focus:bg-white focus:border-[#EE855E]"
              />
            </div>
            <div className="sm:col-span-8 space-y-2">
              <label htmlFor="bf-ing" className="block text-sm font-semibold text-[#5A4B40]">
                {t.prepView.breakfastIngredients}
              </label>
              <input
                id="bf-ing"
                type="text"
                value={breakfastIngredients}
                onChange={(e) => onChangeIngredients(e.target.value)}
                placeholder={t.prepView.breakfastIngPlaceholder}
                className="w-full px-3.5 py-2.5 text-sm text-[#3B2E26] bg-[#FDF7EE] border border-[#EBDCCB] rounded-xl focus:outline-none focus:bg-white focus:border-[#EE855E]"
              />

              {/* Photo Capture & Upload Controls for Kitchen Ingredients */}
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                <input
                  ref={cameraInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={(e) => void handleIngredientFileSelected(e)}
                  className="hidden"
                />
                <input
                  ref={uploadInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/*"
                  onChange={(e) => void handleIngredientFileSelected(e)}
                  className="hidden"
                />

                <button
                  type="button"
                  onClick={() => cameraInputRef.current?.click()}
                  disabled={ingredientPhotoLoading}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#4E8577] hover:bg-[#3F7164] rounded-xl transition-colors cursor-pointer disabled:opacity-50"
                >
                  {ingredientPhotoLoading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Camera className="w-3.5 h-3.5" />
                  )}
                  <span>{t.prepView.photoTakeCamera}</span>
                </button>

                <button
                  type="button"
                  onClick={() => uploadInputRef.current?.click()}
                  disabled={ingredientPhotoLoading}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#5A4B40] bg-[#FDF7EE] hover:bg-[#F3E9DB] border border-[#E6D8C6] rounded-xl transition-colors cursor-pointer disabled:opacity-50"
                >
                  <ImagePlus className="w-3.5 h-3.5 text-[#EE855E]" />
                  <span>{t.prepView.photoUpload}</span>
                </button>

                {(photoPreviewUrl || ingredientPhotoAnalysis) && (
                  <button
                    type="button"
                    onClick={handleClearPhoto}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#A6483B] hover:bg-[#FDF1EE] rounded-xl transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{t.prepView.photoClear}</span>
                  </button>
                )}
              </div>
              <p className="text-xs text-[#8C7B6E]">{t.prepView.photoHint}</p>
            </div>
          </div>

          {/* Ingredient Photo Analysis Feedback */}
          {(photoReadError || ingredientPhotoError) && (
            <div className="p-3.5 rounded-2xl border border-[#F0C2BA] bg-[#FDF1EE] text-xs sm:text-sm text-[#9E3F34]">
              {photoReadError || ingredientPhotoError}
            </div>
          )}

          {ingredientPhotoLoading && (
            <div className="p-4 rounded-2xl border border-[#CEE0C6] bg-[#EFF6EC] flex items-center gap-2.5 text-sm text-[#35553A]">
              <Loader2 className="w-4 h-4 animate-spin text-[#4E8577]" />
              <span>{t.prepView.photoAnalyzing}</span>
            </div>
          )}

          {ingredientPhotoAnalysis && !ingredientPhotoLoading && (
            <div className="p-4 rounded-2xl border border-[#CEE0C6] bg-[#EFF6EC] space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-bold text-[#2F4E35] flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-[#4E8577]" />
                  <span>
                    {fmt(t.prepView.photoDetectedTitle, {
                      count: ingredientPhotoAnalysis.ingredientCount,
                    })}
                  </span>
                </p>
                <span className="font-mono text-xs text-[#597A5F]">
                  {ingredientPhotoAnalysis.analyzedAt}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {ingredientPhotoAnalysis.detectedIngredients.map((ing) => (
                  <span
                    key={ing}
                    className="px-2.5 py-1 text-xs font-semibold text-[#2E4B35] bg-white border border-[#C6DDC0] rounded-lg"
                  >
                    {ing}
                  </span>
                ))}
              </div>
              {ingredientPhotoAnalysis.analysisSummary && (
                <p className="text-xs sm:text-sm text-[#3D5C43] leading-relaxed">
                  {ingredientPhotoAnalysis.analysisSummary}
                </p>
              )}
            </div>
          )}

          {breakfastLoading ? (
            <div className="pt-4 border-t border-[#F2E7D8] flex items-center gap-2.5 text-sm text-[#6B5A4E]">
              <Loader2 className="w-4 h-4 animate-spin text-[#6FA69A]" />
              <span>{fmt(t.prepView.breakfastLoading, { style: breakfastStyle })}</span>
            </div>
          ) : breakfastOptions.length > 0 ? (
            <div className="space-y-2.5 pt-3 border-t border-[#F2E7D8]">
              <p className="text-xs text-[#8C7B6E]">{t.prepView.breakfastClickPreview}</p>
              {breakfastOptions.map((opt, idx) => {
                const isPicked = selectedBreakfastIdx === idx;
                return (
                  <button
                    key={`${opt.name}-${idx}`}
                    type="button"
                    onClick={() => setSelectedBreakfastIdx(idx)}
                    className={`w-full text-start p-4 rounded-2xl border transition-colors space-y-1.5 cursor-pointer ${
                      isPicked
                        ? 'bg-[#FAD7C7]/45 border-[#EE855E]'
                        : 'bg-[#FDF7EE]/70 border-[#EFE3D1] hover:border-[#DFCBB5]'
                    }`}
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="text-[15px] font-bold text-[#3B2E26]">
                        {idx + 1}. {opt.name}
                      </h3>
                      <div className="text-xs sm:text-sm font-mono tabular-nums font-semibold text-[#D96B43]">
                        RM {opt.estimatedCostRM.toFixed(2)} · {opt.prepMinutes} min ·{' '}
                        {opt.caloriesApprox}
                      </div>
                    </div>
                    <p className="text-sm text-[#5A4B40] leading-relaxed">{opt.quickSteps}</p>
                    <p className="text-xs text-[#8C7B6E]">
                      {t.prepView.breakfastIngredientsUsed}: {opt.ingredientsUsed.join(', ')}
                    </p>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="pt-4 border-t border-[#F2E7D8] text-sm text-[#7A6A5E]">
              {t.prepView.breakfastEmpty}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
