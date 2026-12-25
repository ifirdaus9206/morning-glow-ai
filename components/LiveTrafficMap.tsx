'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  Map as GoogleMap,
  type MapMouseEvent,
  Pin,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  AlertTriangle,
  Bike,
  Car,
  Crosshair,
  Layers,
  Loader2,
  MapPin,
  Maximize2,
  Minimize2,
  MousePointerClick,
  RefreshCw,
} from 'lucide-react';
import { useI18n } from '@/lib/i18nContext';
import type { NearbyEatery } from '@/lib/types';

interface LiveTrafficMapProps {
  originLat: number;
  originLng: number;
  originLabel: string;
  destinationLat?: number | null;
  destinationLng?: number | null;
  destinationLabel?: string;
  encodedPolyline?: string | null;
  routeDescription?: string | null;
  pinningDestination?: boolean;
  onSelectDestinationOnMap?: (coords: { lat: number; lng: number }) => void;
  nearbyEateries?: NearbyEatery[];
  onSelectEateryOnMap?: (eatery: NearbyEatery) => void;
}

const MAPS_API_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || '';
const GMP_ATTRIBUTION_IDS = ['gmp_mcp_codeassist_v1_aistudio'];
const MAPS_LIBRARIES: ('geometry')[] = ['geometry'];

function TrafficAndRouteOverlay({
  showTraffic,
  originLat,
  originLng,
  destinationLat,
  destinationLng,
  encodedPolyline,
  recenterSignal,
  onRouteMidpoint,
}: {
  showTraffic: boolean;
  originLat: number;
  originLng: number;
  destinationLat: number | null;
  destinationLng: number | null;
  encodedPolyline: string;
  recenterSignal: number;
  onRouteMidpoint: (pt: { lat: number; lng: number } | null) => void;
}) {
  const map = useMap();
  const mapsLib = useMapsLibrary('maps');
  const geometryLib = useMapsLibrary('geometry');
  const coreLib = useMapsLibrary('core');

  const trafficLayerRef = useRef<google.maps.TrafficLayer | null>(null);
  const polylineRef = useRef<google.maps.Polyline | null>(null);

  useEffect(() => {
    if (!map || !mapsLib) return;
    if (!trafficLayerRef.current) {
      trafficLayerRef.current = new mapsLib.TrafficLayer();
    }
    trafficLayerRef.current.setMap(showTraffic ? map : null);
  }, [map, mapsLib, showTraffic]);

  useEffect(() => {
    return () => {
      if (trafficLayerRef.current) {
        trafficLayerRef.current.setMap(null);
        trafficLayerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!map || !mapsLib || !coreLib) return;

    if (polylineRef.current) {
      polylineRef.current.setMap(null);
      polylineRef.current = null;
    }

    if (encodedPolyline && geometryLib) {
      try {
        const path = geometryLib.encoding.decodePath(encodedPolyline);
        if (path.length > 0) {
          const line = new mapsLib.Polyline({
            path,
            strokeColor: '#EE855E',
            strokeOpacity: 0.95,
            strokeWeight: 5,
            map,
          });
          polylineRef.current = line;

          const bounds = new coreLib.LatLngBounds();
          path.forEach((pt) => bounds.extend(pt));
          map.fitBounds(bounds, 48);

          const mid = path[Math.floor(path.length / 2)];
          if (mid) {
            onRouteMidpoint({ lat: mid.lat(), lng: mid.lng() });
          } else {
            onRouteMidpoint(null);
          }
          return;
        }
      } catch {
        // Ignore malformed polyline strings cleanly
      }
    }

    onRouteMidpoint(null);

    if (
      destinationLat !== null &&
      destinationLng !== null &&
      Number.isFinite(destinationLat) &&
      Number.isFinite(destinationLng)
    ) {
      const bounds = new coreLib.LatLngBounds();
      bounds.extend({ lat: originLat, lng: originLng });
      bounds.extend({ lat: destinationLat, lng: destinationLng });
      map.fitBounds(bounds, 56);
    } else if (Number.isFinite(originLat) && Number.isFinite(originLng)) {
      map.panTo({ lat: originLat, lng: originLng });
      map.setZoom(13);
    }
  }, [
    map,
    mapsLib,
    geometryLib,
    coreLib,
    originLat,
    originLng,
    destinationLat,
    destinationLng,
    encodedPolyline,
    recenterSignal,
    onRouteMidpoint,
  ]);

  useEffect(() => {
    return () => {
      if (polylineRef.current) {
        polylineRef.current.setMap(null);
        polylineRef.current = null;
      }
    };
  }, []);

  return null;
}

export default function LiveTrafficMap({
  originLat,
  originLng,
  originLabel,
  destinationLat = null,
  destinationLng = null,
  destinationLabel,
  encodedPolyline = null,
  routeDescription = null,
  pinningDestination = false,
  onSelectDestinationOnMap,
  nearbyEateries = [],
  onSelectEateryOnMap,
}: LiveTrafficMapProps) {
  const { t, meta } = useI18n();
  const [showTraffic, setShowTraffic] = useState(true);
  const [pinMode, setPinMode] = useState(true);
  const [expanded, setExpanded] = useState(false);
  const [vehicleMode, setVehicleMode] = useState<'kereta' | 'motosikal'>('kereta');
  const [routeMidpoint, setRouteMidpoint] = useState<{ lat: number; lng: number } | null>(null);
  const [recenterSignal, setRecenterSignal] = useState(0);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [mapRetryKey, setMapRetryKey] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  const handleRetry = () => {
    setIsLoading(true);
    setLoadError(null);
    setMapRetryKey((k) => k + 1);
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 1000);
    return () => clearTimeout(timer);
  }, [mapRetryKey]);

  if (isLoading) {
    return (
      <div className="p-6 space-y-4 animate-pulse bg-[#FDF7EE] rounded-2xl border border-[#E8DAC6]">
        <div className="h-6 bg-gray-200 rounded w-1/3"></div>
        <div className="h-32 bg-gray-100 rounded"></div>
        <button onClick={handleRetry} className="px-4 py-2 bg-[#EE855E] text-white rounded text-sm cursor-pointer">
          Cuba Semula
        </button>
      </div>
    );
  }

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const w = window as unknown as { gm_authFailure?: () => void };
    const prevAuthFailure = w.gm_authFailure;
    w.gm_authFailure = () => {
      setLoadError(
        'Peta Google tidak dapat disahkan buat masa ini. Semak sambungan rangkaian atau tetapan kunci Google Maps dan klik Cuba Semula Peta.'
      );
      prevAuthFailure?.();
    };
    return () => {
      w.gm_authFailure = prevAuthFailure;
    };
  }, []);

  useEffect(() => {
    if (!expanded) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setExpanded(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [expanded]);

  const safeOriginLat = Number.isFinite(originLat) ? originLat : 5.363;
  const safeOriginLng = Number.isFinite(originLng) ? originLng : 100.4667;

  const handleMapClick = (ev: MapMouseEvent) => {
    if (!pinMode || !onSelectDestinationOnMap) return;
    const ll = ev.detail?.latLng;
    if (ll && typeof ll.lat === 'number' && typeof ll.lng === 'number') {
      onSelectDestinationOnMap({ lat: ll.lat, lng: ll.lng });
    }
  };

  if (!MAPS_API_KEY) {
    return (
      <div className="rounded-2xl border border-[#EBDCCB] bg-[#FDF7EE] p-5 text-sm text-[#7A6A5E] flex items-center gap-3">
        <MapPin className="w-5 h-5 text-[#EE855E] shrink-0" />
        <span>{t.prepView.mapNoKey}</span>
      </div>
    );
  }

  return (
    <div
      className={
        expanded
          ? 'fixed inset-0 z-50 bg-[#FDF7EE] flex flex-col'
          : 'rounded-2xl overflow-hidden border border-[#E8DAC6] bg-[#FDF7EE]'
      }
    >
      <div className="px-4 py-3 bg-[#FAF2E6] border-b border-[#EFE3D1] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <MapPin className="w-4 h-4 text-[#EE855E] shrink-0" />
          <p className="text-sm font-semibold text-[#3B2E26] truncate">
            {t.prepView.mapTitle}
            {routeDescription ? ` · ${routeDescription}` : ` · ${originLabel}`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div
            role="group"
            aria-label="Mod kenderaan"
            className="inline-flex items-center rounded-full bg-white border border-[#E6D8C6] p-0.5"
          >
            <button
              type="button"
              onClick={() => setVehicleMode('kereta')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-full transition-colors cursor-pointer ${
                vehicleMode === 'kereta'
                  ? 'bg-[#3B2E26] text-white'
                  : 'text-[#6B5A4E] hover:text-[#3B2E26]'
              }`}
            >
              <Car className="w-3.5 h-3.5" />
              <span>Kereta</span>
            </button>
            <button
              type="button"
              onClick={() => setVehicleMode('motosikal')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-full transition-colors cursor-pointer ${
                vehicleMode === 'motosikal'
                  ? 'bg-[#3B2E26] text-white'
                  : 'text-[#6B5A4E] hover:text-[#3B2E26]'
              }`}
            >
              <Bike className="w-3.5 h-3.5" />
              <span>Moto</span>
            </button>
          </div>

          {onSelectDestinationOnMap && (
            <button
              type="button"
              onClick={() => setPinMode((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-full transition-colors cursor-pointer ${
                pinMode
                  ? 'bg-[#EE855E] text-white'
                  : 'bg-white text-[#6B5A4E] border border-[#E6D8C6] hover:text-[#3B2E26]'
              }`}
            >
              <MousePointerClick className="w-3.5 h-3.5" />
              <span>{pinMode ? t.prepView.mapPinActive : t.prepView.mapPinIdle}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowTraffic((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-full transition-colors cursor-pointer ${
              showTraffic
                ? 'bg-[#6FA69A] text-white'
                : 'bg-white text-[#6B5A4E] border border-[#E6D8C6] hover:text-[#3B2E26]'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>{showTraffic ? t.prepView.mapTrafficOn : t.prepView.mapTrafficOff}</span>
          </button>

          <button
            type="button"
            onClick={() => setRecenterSignal((n) => n + 1)}
            aria-label={t.prepView.mapCenter}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#5A4B40] bg-white border border-[#E6D8C6] hover:bg-[#FDF7EE] rounded-full transition-colors cursor-pointer"
          >
            <Crosshair className="w-3.5 h-3.5" />
            <span>{t.prepView.mapCenter}</span>
          </button>

          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            aria-label={expanded ? 'Kecilkan peta' : 'Besarkan peta'}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#5A4B40] bg-white border border-[#E6D8C6] hover:bg-[#FDF7EE] rounded-full transition-colors cursor-pointer"
          >
            {expanded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            <span>{expanded ? 'Kecilkan' : 'Skrin Penuh'}</span>
          </button>
        </div>
      </div>

      {onSelectDestinationOnMap && (
        <div className="px-4 py-2 bg-[#FFF8EE] border-b border-[#EFE3D1] flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B5A4E]">
          <span>
            {pinMode ? t.prepView.mapHintActive : t.prepView.mapHintIdle} · Ikon {vehicleMode === 'motosikal' ? 'motosikal' : 'kereta'} menunjukkan mod laluan anda.
          </span>
          {pinningDestination && (
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#EE855E]">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>{t.prepView.mapCalculating}</span>
            </span>
          )}
        </div>
      )}

      {loadError ? (
        <div
          role="alert"
          className="p-6 bg-[#FFF9F1] dark:bg-[#231D19] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="flex items-start gap-3 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-[#FCE7DF] dark:bg-[#3A241E] flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5 text-[#C25D3A] dark:text-[#F09A7A]" />
            </span>
            <div className="space-y-1">
              <p className="text-sm font-bold text-[#3B2E26] dark:text-[#F6EEE4]">
                Peta trafik gagal dimuatkan
              </p>
              <p className="text-xs sm:text-sm text-[#6B5A4E] dark:text-[#CFC2B6] leading-relaxed">
                {loadError}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setLoadError(null);
              setMapRetryKey((k) => k + 1);
            }}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl bg-[#EE855E] hover:bg-[#DF724A] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Cuba Semula Peta</span>
          </button>
        </div>
      ) : (
        <div className={expanded ? 'w-full flex-1 min-h-0' : 'w-full h-[340px] sm:h-[380px]'}>
          <APIProvider
            key={mapRetryKey}
            apiKey={MAPS_API_KEY}
            libraries={MAPS_LIBRARIES}
            language={meta.mapsLang || 'ms'}
            region="MY"
            onError={() =>
              setLoadError(
                'Peta Google gagal dimuatkan. Sila semak sambungan internet anda dan klik Cuba Semula Peta.'
              )
            }
          >
            <GoogleMap
              mapId="DEMO_MAP_ID"
              defaultCenter={{ lat: safeOriginLat, lng: safeOriginLng }}
              defaultZoom={13}
              gestureHandling="greedy"
              fullscreenControl={false}
              streetViewControl={false}
              mapTypeControl={false}
              onClick={handleMapClick}
              internalUsageAttributionIds={GMP_ATTRIBUTION_IDS}
              className="w-full h-full"
            >
              <AdvancedMarker
                position={{ lat: safeOriginLat, lng: safeOriginLng }}
                title={`${t.prepView.originLabel}: ${originLabel}`}
              >
                <div className="flex items-center justify-center w-9 h-9 rounded-full bg-[#4E8577] border-2 border-white shadow-[0_4px_12px_rgba(39,53,66,0.35)] text-white">
                  {vehicleMode === 'motosikal' ? (
                    <Bike className="w-4 h-4" />
                  ) : (
                    <Car className="w-4 h-4" />
                  )}
                </div>
              </AdvancedMarker>

              {routeMidpoint && (
                <AdvancedMarker
                  position={routeMidpoint}
                  title={`Mod laluan: ${vehicleMode === 'motosikal' ? 'Motosikal' : 'Kereta'}`}
                >
                  <div className="flex items-center justify-center w-8 h-8 rounded-full bg-[#3B2E26] border-2 border-[#EE855E] shadow-[0_3px_10px_rgba(39,53,66,0.35)] text-white">
                    {vehicleMode === 'motosikal' ? (
                      <Bike className="w-4 h-4" />
                    ) : (
                      <Car className="w-4 h-4" />
                    )}
                  </div>
                </AdvancedMarker>
              )}

              {destinationLat !== null &&
                destinationLng !== null &&
                Number.isFinite(destinationLat) &&
                Number.isFinite(destinationLng) && (
                  <AdvancedMarker
                    position={{ lat: destinationLat, lng: destinationLng }}
                    title={`${t.prepView.destLabel}: ${destinationLabel || ''}`}
                  >
                    <Pin background="#EE855E" borderColor="#C7603B" glyphColor="#FFFFFF" />
                  </AdvancedMarker>
                )}

              {nearbyEateries.map((shop) => (
                <AdvancedMarker
                  key={shop.id}
                  position={{ lat: shop.lat, lng: shop.lng }}
                  title={`${shop.name} (${shop.distanceKm} km)`}
                  onClick={() => onSelectEateryOnMap?.(shop)}
                >
                  <Pin background="#D69B3A" borderColor="#9E6E20" glyphColor="#FFFFFF" />
                </AdvancedMarker>
              ))}

              <TrafficAndRouteOverlay
                showTraffic={showTraffic}
                originLat={safeOriginLat}
                originLng={safeOriginLng}
                destinationLat={destinationLat}
                destinationLng={destinationLng}
                encodedPolyline={encodedPolyline || ''}
                recenterSignal={recenterSignal}
                onRouteMidpoint={setRouteMidpoint}
              />
            </GoogleMap>
          </APIProvider>
        </div>
      )}
    </div>
  );
}
