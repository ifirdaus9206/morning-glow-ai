import { NextRequest, NextResponse } from 'next/server';
import { getLanguageMeta } from '@/lib/i18n';
import { safeReadRequestJson } from '@/lib/safeFetch';
import type { NearbyEatery } from '@/lib/types';

// Attribution ID for AI Studio Google Maps Platform integration
// Docs: https://developers.google.com/maps/documentation/places/web-service/nearby-search?utm_campaign=gmp_mcp_codeassist_v1_aistudio
const GMP_SOLUTION_ID = 'gmp_mcp_codeassist_v1_aistudio';

const NEARBY_FIELD_MASK = [
  'places.id',
  'places.displayName',
  'places.formattedAddress',
  'places.shortFormattedAddress',
  'places.location',
  'places.rating',
  'places.userRatingCount',
  'places.currentOpeningHours.openNow',
  'places.googleMapsUri',
  'places.primaryTypeDisplayName',
  'places.priceLevel',
].join(',');

interface GooglePlaceNearbyItem {
  id?: string;
  displayName?: { text?: string; languageCode?: string };
  formattedAddress?: string;
  shortFormattedAddress?: string;
  location?: { latitude?: number; longitude?: number };
  rating?: number;
  userRatingCount?: number;
  currentOpeningHours?: { openNow?: boolean };
  googleMapsUri?: string;
  primaryTypeDisplayName?: { text?: string };
  priceLevel?: string;
}

function getMapsApiKey(): string {
  return (
    process.env.VITE_GOOGLE_MAPS_API_KEY ||
    process.env.GOOGLE_MAPS_API_KEY ||
    process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ||
    ''
  ).trim();
}

function haversineDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 100) / 100;
}

function sanitizeSafeHttpsUrl(raw?: string): string | null {
  if (!raw || typeof raw !== 'string') return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await safeReadRequestJson<{
      lat?: unknown;
      lng?: unknown;
      radiusMeters?: unknown;
      language?: unknown;
    }>(req);
    if (!body) {
      return NextResponse.json(
        { error: 'Format data carian lokasi tidak sah.' },
        { status: 400 }
      );
    }
    const lat = Number(body?.lat);
    const lng = Number(body?.lng);
    const rawRadius = Number(body?.radiusMeters ?? 3000);
    const language = typeof body?.language === 'string' ? body.language : 'ms';
    const langMeta = getLanguageMeta(language);

    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      Math.abs(lat) > 90 ||
      Math.abs(lng) > 180
    ) {
      return NextResponse.json(
        { error: 'Koordinat lokasi GPS tidak sah. Sila aktifkan Lokasi Live dahulu.' },
        { status: 400 }
      );
    }

    const radiusMeters = Number.isFinite(rawRadius)
      ? Math.max(500, Math.min(15000, Math.round(rawRadius)))
      : 3000;

    const mapsKey = getMapsApiKey();
    if (!mapsKey) {
      return NextResponse.json(
        { error: 'Kunci API Google Maps Platform belum tersedia pada pelayan.' },
        { status: 503 }
      );
    }

    // Google Maps Platform Places API (New) — Nearby Search
    // Ranked strictly by DISTANCE from the customer's live GPS coordinates.
    const placesRes = await fetch('https://places.googleapis.com/v1/places:searchNearby', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': mapsKey,
        'X-Goog-FieldMask': NEARBY_FIELD_MASK,
        'X-Goog-Maps-Solution-ID': GMP_SOLUTION_ID,
      },
      body: JSON.stringify({
        includedTypes: [
          'breakfast_restaurant',
          'cafe',
          'restaurant',
          'bakery',
          'coffee_shop',
        ],
        maxResultCount: 10,
        rankPreference: 'DISTANCE',
        languageCode: langMeta.mapsLang,
        locationRestriction: {
          circle: {
            center: {
              latitude: lat,
              longitude: lng,
            },
            radius: radiusMeters,
          },
        },
      }),
      cache: 'no-store',
      signal: AbortSignal.timeout(10000),
    });

    if (!placesRes.ok) {
      // Do not automatically retry 400 / 403 / 429 per Places API request safety rules
      const errText = await placesRes.text().catch(() => '');
      let errMsg = 'Gagal mencari kedai sarapan terdekat melalui Google Maps Places API.';
      if (placesRes.status === 403) {
        errMsg =
          'Akses Places API (New) belum diaktifkan pada projek Google Cloud anda. Sila aktifkan "Places API (New)" di Google Cloud Console.';
      } else if (placesRes.status === 429) {
        errMsg = 'Had permintaan carian peta sementara dicapai. Cuba sebentar lagi.';
      } else if (errText) {
        try {
          const parsedErr = JSON.parse(errText) as { error?: { message?: string } };
          if (parsedErr.error?.message) {
            errMsg = parsedErr.error.message;
          }
        } catch {
          // Keep default error message
        }
      }
      return NextResponse.json({ error: errMsg }, { status: placesRes.status });
    }

    const data = (await placesRes.json()) as { places?: GooglePlaceNearbyItem[] };
    const rawPlaces = Array.isArray(data.places) ? data.places : [];

    const eateries: NearbyEatery[] = rawPlaces
      .filter(
        (p) =>
          p.id &&
          p.displayName?.text &&
          typeof p.location?.latitude === 'number' &&
          typeof p.location?.longitude === 'number'
      )
      .map((p) => {
        const pLat = p.location!.latitude!;
        const pLng = p.location!.longitude!;
        return {
          id: p.id!,
          name: p.displayName!.text!,
          address: p.shortFormattedAddress || p.formattedAddress || '',
          lat: pLat,
          lng: pLng,
          distanceKm: haversineDistanceKm(lat, lng, pLat, pLng),
          rating: typeof p.rating === 'number' ? p.rating : null,
          userRatingCount: typeof p.userRatingCount === 'number' ? p.userRatingCount : null,
          openNow:
            typeof p.currentOpeningHours?.openNow === 'boolean'
              ? p.currentOpeningHours.openNow
              : null,
          primaryType: p.primaryTypeDisplayName?.text || 'Kedai Makan',
          priceLevel: p.priceLevel || null,
          googleMapsUri: sanitizeSafeHttpsUrl(p.googleMapsUri),
        };
      })
      .sort((a, b) => a.distanceKm - b.distanceKm);

    return NextResponse.json({
      eateries,
      radiusMeters,
      origin: { lat, lng },
      fetchedAt: new Date().toLocaleTimeString(langMeta.bcp47, {
        hour: '2-digit',
        minute: '2-digit',
      }),
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Ralat mencari kedai makan terdekat.';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
