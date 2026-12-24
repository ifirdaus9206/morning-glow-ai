import { NextRequest, NextResponse } from 'next/server';
import {
  extractInteractionSteps,
  formatGeminiError,
  getGeminiClient,
  selectAutoModel,
} from '@/lib/gemini';
import type { LiveTrafficResult, TrafficLevel } from '@/lib/types';
import { getLanguageMeta } from '@/lib/i18n';

const GMP_SOLUTION_ID = 'gmp_mcp_codeassist_v1_aistudio';

interface GeoPoint {
  lat: number;
  lon: number;
  displayName: string;
}

interface GoogleRoutesResponse {
  routes?: {
    duration?: string;
    staticDuration?: string;
    distanceMeters?: number;
    description?: string;
    polyline?: {
      encodedPolyline?: string;
    };
    legs?: {
      startLocation?: { latLng?: { latitude?: number; longitude?: number } };
      endLocation?: { latLng?: { latitude?: number; longitude?: number } };
    }[];
  }[];
  error?: {
    code?: number;
    status?: string;
    message?: string;
  };
}

function getMapsApiKey(): string {
  return (
    process.env.VITE_GOOGLE_MAPS_API_KEY ||
    process.env.GOOGLE_MAPS_API_KEY ||
    process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ||
    ''
  ).trim();
}

function subtractMinutes(hhmm: string, mins: number): string {
  const [h, m] = hhmm.split(':').map(Number);
  const total = (((h || 0) * 60 + (m || 0) - mins) % 1440 + 1440) % 1440;
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

function parseSecondsDuration(val?: string): number | null {
  if (!val || typeof val !== 'string') return null;
  const match = val.match(/^(\d+(?:\.\d+)?)s$/);
  if (!match) return null;
  const secs = Number(match[1]);
  return Number.isFinite(secs) ? secs : null;
}

/**
 * Computes real-time traffic-aware route using Google Maps Platform Routes API v2
 * (server-side proxy avoids browser CORS).
 * Docs: https://developers.google.com/maps/documentation/routes/compute_route_directions?utm_campaign=gmp_mcp_codeassist_v1_aistudio
 */
async function resolveGoogleAddress(
  apiKey: string,
  address: string,
  languageCode: string
): Promise<{ lat: number; lon: number; formattedAddress: string } | null> {
  if (!address.trim()) return null;
  try {
    const url = new URL('https://maps.googleapis.com/maps/api/geocode/json');
    url.searchParams.set('address', address.trim());
    url.searchParams.set('region', 'my');
    url.searchParams.set('language', languageCode || 'ms');
    url.searchParams.set('key', apiKey);
    const res = await fetch(url.toString(), {
      headers: { 'X-Goog-Maps-Solution-ID': GMP_SOLUTION_ID },
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      status?: string;
      results?: Array<{
        formatted_address?: string;
        geometry?: { location?: { lat?: number; lng?: number } };
      }>;
    };
    const first = data?.status === 'OK' ? data.results?.[0] : null;
    const lat = first?.geometry?.location?.lat;
    const lon = first?.geometry?.location?.lng;
    if (typeof lat !== 'number' || typeof lon !== 'number') return null;
    return {
      lat,
      lon,
      formattedAddress: (first?.formatted_address || address)
        .replace(/,\s*Malaysia$/i, '')
        .trim(),
    };
  } catch {
    return null;
  }
}

async function computeGoogleLiveRoute(params: {
  apiKey: string;
  originText: string;
  destinationText: string;
  originLat: number | null;
  originLon: number | null;
  useOriginCoords: boolean;
  destLat: number | null;
  destLon: number | null;
  useDestCoords: boolean;
  languageCode: string;
}): Promise<{
  distanceKm: number;
  baseDurationMin: number;
  liveDurationMin: number;
  delayMinutes: number;
  encodedPolyline: string | null;
  routeDescription: string | null;
  originCoords: { lat: number; lng: number } | null;
  destinationCoords: { lat: number; lng: number } | null;
  resolvedOriginLabel: string;
  resolvedDestLabel: string;
} | null> {
  const {
    apiKey,
    originText,
    destinationText,
    originLat,
    originLon,
    useOriginCoords,
    destLat,
    destLon,
    useDestCoords,
    languageCode,
  } = params;

  const resolvedOrigin =
    !useOriginCoords && originText
      ? await resolveGoogleAddress(apiKey, originText, languageCode)
      : null;
  const resolvedDest =
    !useDestCoords && destinationText
      ? await resolveGoogleAddress(apiKey, destinationText, languageCode)
      : null;

  const finalOriginLat = useOriginCoords ? originLat : resolvedOrigin?.lat ?? originLat;
  const finalOriginLon = useOriginCoords ? originLon : resolvedOrigin?.lon ?? originLon;
  const finalDestLat = useDestCoords ? destLat : resolvedDest?.lat ?? destLat;
  const finalDestLon = useDestCoords ? destLon : resolvedDest?.lon ?? destLon;

  const originWaypoint =
    (useOriginCoords || resolvedOrigin) && finalOriginLat !== null && finalOriginLon !== null
      ? {
          location: {
            latLng: { latitude: finalOriginLat, longitude: finalOriginLon },
          },
        }
      : {
          address: originText,
        };

  const destinationWaypoint =
    (useDestCoords || resolvedDest) && finalDestLat !== null && finalDestLon !== null
      ? {
          location: {
            latLng: { latitude: finalDestLat, longitude: finalDestLon },
          },
        }
      : {
          address: destinationText,
        };

  try {
    const res = await fetch('https://routes.googleapis.com/directions/v2:computeRoutes', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': apiKey,
        'X-Goog-FieldMask':
          'routes.duration,routes.staticDuration,routes.distanceMeters,routes.description,routes.polyline.encodedPolyline,routes.legs.startLocation,routes.legs.endLocation',
        'X-Goog-Maps-Solution-ID': GMP_SOLUTION_ID,
      },
      body: JSON.stringify({
        origin: originWaypoint,
        destination: destinationWaypoint,
        travelMode: 'DRIVE',
        routingPreference: 'TRAFFIC_AWARE_OPTIMAL',
        computeAlternativeRoutes: false,
        languageCode,
        units: 'METRIC',
      }),
      cache: 'no-store',
      signal: AbortSignal.timeout(10000),
    });

    // Halt without auto-retry on 400 / 403 / 429 per Routes API guardrails
    if (!res.ok) {
      return null;
    }

    const data = (await res.json()) as GoogleRoutesResponse;
    const route = data?.routes?.[0];
    if (!route) return null;

    const liveSecs = parseSecondsDuration(route.duration);
    const staticSecs = parseSecondsDuration(route.staticDuration);
    if (liveSecs === null) return null;

    const liveDurationMin = Math.max(1, Math.round(liveSecs / 60));
    const baseDurationMin =
      staticSecs !== null ? Math.max(1, Math.round(staticSecs / 60)) : liveDurationMin;
    const delayMinutes = Math.max(0, liveDurationMin - baseDurationMin);
    const distanceKm =
      typeof route.distanceMeters === 'number'
        ? Math.round((route.distanceMeters / 1000) * 10) / 10
        : 0;

    const leg = route.legs?.[0];
    const startLat = leg?.startLocation?.latLng?.latitude;
    const startLng = leg?.startLocation?.latLng?.longitude;
    const endLat = leg?.endLocation?.latLng?.latitude;
    const endLng = leg?.endLocation?.latLng?.longitude;

    return {
      distanceKm,
      baseDurationMin,
      liveDurationMin,
      delayMinutes,
      encodedPolyline: route.polyline?.encodedPolyline || null,
      routeDescription: route.description || null,
      originCoords:
        typeof startLat === 'number' && typeof startLng === 'number'
          ? { lat: startLat, lng: startLng }
          : finalOriginLat !== null && finalOriginLon !== null
            ? { lat: finalOriginLat, lng: finalOriginLon }
            : null,
      destinationCoords:
        typeof endLat === 'number' && typeof endLng === 'number'
          ? { lat: endLat, lng: endLng }
          : finalDestLat !== null && finalDestLon !== null
            ? { lat: finalDestLat, lng: finalDestLon }
            : null,
      resolvedOriginLabel: resolvedOrigin?.formattedAddress || originText,
      resolvedDestLabel: resolvedDest?.formattedAddress || destinationText,
    };
  } catch {
    return null;
  }
}

async function geocodeGlobalBackup(place: string, acceptLang: string): Promise<GeoPoint | null> {
  try {
    const queryUrl = `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=my&q=${encodeURIComponent(place)}`;
    const res = await fetch(queryUrl, {
      headers: {
        'User-Agent': 'MorningGlow-MorningAssistant/1.0',
        'Accept-Language': acceptLang,
      },
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    let rows = (await res.json()) as { lat?: string; lon?: string; display_name?: string }[];
    if (!Array.isArray(rows) || rows.length === 0) {
      // Retry without country filter for overseas addresses
      const globalRes = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(place)}`,
        {
          headers: {
            'User-Agent': 'MorningGlow-MorningAssistant/1.0',
            'Accept-Language': acceptLang,
          },
          cache: 'no-store',
          signal: AbortSignal.timeout(8000),
        }
      );
      if (!globalRes.ok) return null;
      rows = (await globalRes.json()) as { lat?: string; lon?: string; display_name?: string }[];
    }
    if (!Array.isArray(rows) || rows.length === 0) return null;
    const lat = Number(rows[0].lat);
    const lon = Number(rows[0].lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
    return {
      lat,
      lon,
      displayName:
        rows[0].display_name
          ?.split(',')
          .map((s) => s.trim())
          .filter((s) => s.toLowerCase() !== 'malaysia')
          .slice(0, 4)
          .join(', ') || place,
    };
  } catch {
    return null;
  }
}

async function computeOsrmRouteBackup(
  origin: GeoPoint,
  destination: GeoPoint
): Promise<{ distanceKm: number; baseDurationMin: number } | null> {
  try {
    const url = `https://router.project-osrm.org/route/v1/driving/${origin.lon},${origin.lat};${destination.lon},${destination.lat}?overview=false`;
    const res = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(8000) });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      routes?: { distance?: number; duration?: number }[];
    };
    const route = data?.routes?.[0];
    if (!route || typeof route.distance !== 'number' || typeof route.duration !== 'number') {
      return null;
    }
    return {
      distanceKm: Math.round((route.distance / 1000) * 10) / 10,
      baseDurationMin: Math.max(5, Math.round(route.duration / 60)),
    };
  } catch {
    return null;
  }
}

function deriveTrafficLevel(delayMinutes: number, baseDurationMin: number): TrafficLevel {
  const ratio = baseDurationMin > 0 ? delayMinutes / baseDurationMin : 0;
  if (delayMinutes >= 15 || ratio >= 0.35) return 'sesak';
  if (delayMinutes >= 5 || ratio >= 0.15) return 'sederhana';
  return 'lancar';
}

export async function POST(req: NextRequest) {
  try {
    let body: Record<string, unknown>;
    try {
      const parsed = (await req.json()) as unknown;
      if (!parsed || typeof parsed !== 'object') {
        return NextResponse.json({ error: 'Format data laluan tidak sah.' }, { status: 400 });
      }
      body = parsed as Record<string, unknown>;
    } catch {
      return NextResponse.json({ error: 'Format data laluan tidak sah.' }, { status: 400 });
    }
    const originText = typeof body?.origin === 'string' ? body.origin.trim() : '';
    const destinationText = typeof body?.destination === 'string' ? body.destination.trim() : '';
    const arrivalTime = typeof body?.arrivalTime === 'string' ? body.arrivalTime : '09:00';
    const prepBufferMinutes =
      typeof body?.prepBufferMinutes === 'number' && Number.isFinite(body.prepBufferMinutes)
        ? Math.max(0, Math.min(60, body.prepBufferMinutes))
        : 15;
    const fallbackMinutes =
      typeof body?.fallbackMinutes === 'number' && Number.isFinite(body.fallbackMinutes)
        ? Math.max(5, Math.min(180, body.fallbackMinutes))
        : 30;
    const rainChance =
      typeof body?.rainChance === 'number' && Number.isFinite(body.rainChance)
        ? body.rainChance
        : 0;
    const originLat = typeof body?.originLat === 'number' ? body.originLat : null;
    const originLon = typeof body?.originLon === 'number' ? body.originLon : null;
    const useOriginCoords = Boolean(body?.useOriginCoords);
    const destLat = typeof body?.destLat === 'number' ? body.destLat : null;
    const destLon = typeof body?.destLon === 'number' ? body.destLon : null;
    const useDestCoords = Boolean(body?.useDestCoords) && destLat !== null && destLon !== null;
    const langMeta = getLanguageMeta(typeof body?.language === 'string' ? body.language : 'ms');
    const model = selectAutoModel('complex');

    if (!destinationText && !useDestCoords) {
      return NextResponse.json(
        { error: 'Please type a destination or click on the map to pin one.' },
        { status: 400 }
      );
    }

    const originLabel = originText || 'Current Location';
    const destinationLabel =
      destinationText ||
      (destLat !== null && destLon !== null
        ? `${destLat.toFixed(4)}, ${destLon.toFixed(4)}`
        : 'Selected Destination');
    const checkedAt = new Date().toLocaleTimeString(langMeta.bcp47, {
      hour: '2-digit',
      minute: '2-digit',
    });

    // Primary Path: Google Maps Platform Routes API v2 (TRAFFIC_AWARE_OPTIMAL)
    const mapsKey = getMapsApiKey();
    if (mapsKey) {
      const googleRoute = await computeGoogleLiveRoute({
        apiKey: mapsKey,
        originText: originLabel,
        destinationText: destinationLabel,
        originLat,
        originLon,
        useOriginCoords,
        destLat,
        destLon,
        useDestCoords,
        languageCode: langMeta.mapsLang,
      });

      if (googleRoute) {
        const trafficLevel = deriveTrafficLevel(
          googleRoute.delayMinutes,
          googleRoute.baseDurationMin
        );
        const rainExtra = rainChance >= 50 ? 5 : 0;
        const totalNeeded = googleRoute.liveDurationMin + rainExtra + prepBufferMinutes;
        const recommendedDeparture = subtractMinutes(arrivalTime, totalNeeded);

        const isMalay = langMeta.code === 'ms' || langMeta.code === 'id';
        const levelPhrase = isMalay
          ? trafficLevel === 'sesak'
            ? 'trafik sesak'
            : trafficLevel === 'sederhana'
              ? 'trafik bergerak sederhana'
              : 'trafik lancar'
          : trafficLevel === 'sesak'
            ? 'heavy traffic'
            : trafficLevel === 'sederhana'
              ? 'moderate traffic'
              : 'smooth traffic';

        const viaText = googleRoute.routeDescription
          ? isMalay
            ? ` melalui ${googleRoute.routeDescription}`
            : ` via ${googleRoute.routeDescription}`
          : '';

        const trafficSummary = isMalay
          ? `Laluan terbaik${viaText} ialah ${googleRoute.distanceKm} km dengan masa pemanduan live ${googleRoute.liveDurationMin} minit (${levelPhrase}${
              googleRoute.delayMinutes > 0
                ? `, kelewatan trafik +${googleRoute.delayMinutes} minit`
                : ', tiada kelewatan ketara'
            }).`
          : `Best route${viaText}: ${googleRoute.distanceKm} km, ${googleRoute.liveDurationMin} min live drive (${levelPhrase}${
              googleRoute.delayMinutes > 0
                ? `, +${googleRoute.delayMinutes} min delay`
                : ', no major delay'
            }).`;

        const routeNotes = isMalay
          ? rainChance >= 50
            ? `Peluang hujan ${rainChance}% dikesan — ditambah penampan hujan +5 minit dan disyorkan bertolak pada jam ${recommendedDeparture}.`
            : `Dengan penampan persediaan ${prepBufferMinutes} minit, bertolak pada jam ${recommendedDeparture} membolehkan anda tiba tepat jam ${arrivalTime}.`
          : rainChance >= 50
            ? `${rainChance}% rain chance detected — +5 min weather buffer added; depart at ${recommendedDeparture}.`
            : `With a ${prepBufferMinutes}-min buffer, departing at ${recommendedDeparture} gets you there by ${arrivalTime}.`;

        const payload: LiveTrafficResult = {
          originLabel: googleRoute.resolvedOriginLabel || originLabel,
          destinationLabel: googleRoute.resolvedDestLabel || destinationLabel,
          originCoords: googleRoute.originCoords,
          destinationCoords: googleRoute.destinationCoords,
          encodedPolyline: googleRoute.encodedPolyline,
          routeDescription: googleRoute.routeDescription,
          dataSource: 'google_routes',
          distanceKm: googleRoute.distanceKm,
          baseDurationMin: googleRoute.baseDurationMin,
          liveDurationMin: googleRoute.liveDurationMin,
          delayMinutes: googleRoute.delayMinutes,
          trafficLevel,
          recommendedDeparture,
          trafficSummary,
          routeNotes,
          sources: [],
          modelUsed: model,
          checkedAt,
        };

        return NextResponse.json(payload);
      }
    }

    // Secondary Fallback Path: OSRM + Grounded Google Search traffic estimation
    const originPoint: GeoPoint | null =
      originLat !== null && originLon !== null && (useOriginCoords || !originText)
        ? { lat: originLat, lon: originLon, displayName: originLabel }
        : (await geocodeGlobalBackup(originText, langMeta.mapsLang)) ||
          (originLat !== null && originLon !== null
            ? { lat: originLat, lon: originLon, displayName: originLabel }
            : null);

    const destPoint: GeoPoint | null =
      useDestCoords && destLat !== null && destLon !== null
        ? { lat: destLat, lon: destLon, displayName: destinationLabel }
        : await geocodeGlobalBackup(destinationLabel, langMeta.mapsLang);
    const route =
      originPoint && destPoint ? await computeOsrmRouteBackup(originPoint, destPoint) : null;

    const baseDurationMin = route?.baseDurationMin ?? fallbackMinutes;
    const distanceKm = route?.distanceKm ?? null;
    const resolvedOriginLabel = originPoint?.displayName || originLabel;
    const resolvedDestLabel = destPoint?.displayName || destinationLabel;

    const nowFormatted = new Date().toLocaleString(langMeta.bcp47, {
      weekday: 'long',
      hour: '2-digit',
      minute: '2-digit',
      day: 'numeric',
      month: 'short',
    });

    const ai = getGeminiClient();

    const searchInteraction = await ai.interactions.create({
      model,
      input: `Check current live road traffic conditions (${nowFormatted}) for the route from "${resolvedOriginLabel}" to "${resolvedDestLabel}"${
        distanceKm ? ` (distance ${distanceKm} km, free-flow duration ${baseDurationMin} min)` : ''
      }. Rain probability: ${rainChance}%. Identify major roads involved, current delay minutes, and alternative routes if congested.`,
      tools: [{ type: 'google_search' }],
      store: false,
    });

    const extracted = extractInteractionSteps(
      (searchInteraction as unknown as { steps?: unknown }).steps
    );
    const liveSearchNotes = extracted.fullText || searchInteraction.output_text || '';

    const structInteraction = await ai.interactions.create({
      model,
      input: `Based on the route & live traffic report below, output a structured traffic assessment strictly in ${langMeta.aiLanguageName} (keep trafficLevel enum strictly as "lancar" | "sederhana" | "sesak").
Route: ${resolvedOriginLabel} -> ${resolvedDestLabel}
Distance: ${distanceKm ?? 'Unknown'} km
Free-flow duration: ${baseDurationMin} min
Rain chance: ${rainChance}%
Current time: ${nowFormatted}
Live findings:
${liveSearchNotes}

Provide:
- trafficLevel: "lancar" | "sederhana" | "sesak"
- delayMinutes: estimated additional delay in minutes (integer 0 to 90)
- trafficSummary: concise 1-2 sentence traffic summary in ${langMeta.aiLanguageName}
- routeNotes: concise 1 sentence route tip in ${langMeta.aiLanguageName}`,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            trafficLevel: { type: 'string', enum: ['lancar', 'sederhana', 'sesak'] },
            delayMinutes: { type: 'integer' },
            trafficSummary: { type: 'string' },
            routeNotes: { type: 'string' },
          },
          required: ['trafficLevel', 'delayMinutes', 'trafficSummary', 'routeNotes'],
        },
      },
      store: false,
    });

    const parsed = JSON.parse(structInteraction.output_text || '{}') as {
      trafficLevel?: TrafficLevel;
      delayMinutes?: number;
      trafficSummary?: string;
      routeNotes?: string;
    };

    const trafficLevel: TrafficLevel =
      parsed.trafficLevel === 'sesak' ||
      parsed.trafficLevel === 'sederhana' ||
      parsed.trafficLevel === 'lancar'
        ? parsed.trafficLevel
        : 'sederhana';

    const delayMinutes = Math.max(0, Math.min(90, Math.round(Number(parsed.delayMinutes) || 0)));
    const rainExtra = rainChance >= 50 ? 5 : 0;
    const liveDurationMin = baseDurationMin + delayMinutes;
    const totalNeeded = liveDurationMin + rainExtra + prepBufferMinutes;
    const recommendedDeparture = subtractMinutes(arrivalTime, totalNeeded);

    const payload: LiveTrafficResult = {
      originLabel: resolvedOriginLabel,
      destinationLabel: resolvedDestLabel,
      originCoords: originPoint ? { lat: originPoint.lat, lng: originPoint.lon } : null,
      destinationCoords: destPoint ? { lat: destPoint.lat, lng: destPoint.lon } : null,
      encodedPolyline: null,
      routeDescription: null,
      dataSource: 'osrm_ai',
      distanceKm,
      baseDurationMin,
      liveDurationMin,
      delayMinutes,
      trafficLevel,
      recommendedDeparture,
      trafficSummary:
        parsed.trafficSummary ||
        `Anggaran perjalanan semasa ialah ${liveDurationMin} minit (${trafficLevel}).`,
      routeNotes:
        parsed.routeNotes || 'Sila semak papan tanda lebuh raya sebelum bertolak.',
      sources: extracted.sources.slice(0, 5),
      modelUsed: model,
      checkedAt,
    };

    return NextResponse.json(payload);
  } catch (err) {
    const formatted = formatGeminiError(err);
    return NextResponse.json({ error: formatted.message }, { status: formatted.status });
  }
}
