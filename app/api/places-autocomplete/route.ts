import { NextRequest, NextResponse } from 'next/server';

const GMP_SOLUTION_ID = 'gmp_mcp_codeassist_v1_aistudio';

function getMapsApiKey(): string {
  return (
    process.env.VITE_GOOGLE_MAPS_API_KEY ||
    process.env.GOOGLE_MAPS_API_KEY ||
    process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ||
    ''
  ).trim();
}

export interface PlaceSuggestionItem {
  placeId: string;
  label: string;
  mainText: string;
  secondaryText: string;
  lat?: number;
  lon?: number;
}

/**
 * Modern Places API (New) Autocomplete proxy (avoids browser CORS).
 * Docs: https://developers.google.com/maps/documentation/places/web-service/place-autocomplete?utm_campaign=gmp_mcp_codeassist_v1_aistudio
 */
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const input = (searchParams.get('q') || '').trim();
  const lang = (searchParams.get('lang') || 'ms').trim() === 'en' ? 'en' : 'ms';
  const sessionToken = (searchParams.get('sessionToken') || '').trim();
  const placeId = (searchParams.get('placeId') || '').trim();

  const apiKey = getMapsApiKey();

  // Optional resolve mode: convert selected placeId -> exact coordinates & formattedAddress
  if (placeId && apiKey && !placeId.startsWith('osm_')) {
    try {
      const detailUrl = new URL(`https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}`);
      if (sessionToken) detailUrl.searchParams.set('sessionToken', sessionToken);
      detailUrl.searchParams.set('languageCode', lang);

      const res = await fetch(detailUrl.toString(), {
        headers: {
          'X-Goog-Api-Key': apiKey,
          'X-Goog-FieldMask': 'displayName,formattedAddress,location',
          'X-Goog-Maps-Solution-ID': GMP_SOLUTION_ID,
        },
        cache: 'no-store',
        signal: AbortSignal.timeout(8000),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          displayName?: { text?: string };
          formattedAddress?: string;
          location?: { latitude?: number; longitude?: number };
        };
        const formatted = (data.formattedAddress || data.displayName?.text || '')
          .replace(/,\s*Malaysia$/i, '')
          .trim();
        const lat = data.location?.latitude;
        const lon = data.location?.longitude;
        if (typeof lat === 'number' && typeof lon === 'number') {
          return NextResponse.json({
            label: formatted || data.displayName?.text || placeId,
            lat,
            lon,
          });
        }
      }
    } catch {
      // Fall through cleanly
    }
    return NextResponse.json({ error: 'Alamat tidak dapat disahkan.' }, { status: 404 });
  }

  if (input.length < 3) {
    return NextResponse.json({ suggestions: [] });
  }

  // Primary: Places API (New) Autocomplete
  if (apiKey) {
    try {
      const bodyPayload: Record<string, unknown> = {
        input,
        languageCode: lang,
        regionCode: 'MY',
        includedRegionCodes: ['my'],
      };
      if (sessionToken) bodyPayload.sessionToken = sessionToken;

      const res = await fetch('https://places.googleapis.com/v1/places:autocomplete', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': apiKey,
          'X-Goog-Maps-Solution-ID': GMP_SOLUTION_ID,
        },
        body: JSON.stringify(bodyPayload),
        cache: 'no-store',
        signal: AbortSignal.timeout(8000),
      });

      if (res.ok) {
        const data = (await res.json()) as {
          suggestions?: Array<{
            placePrediction?: {
              placeId?: string;
              text?: { text?: string };
              structuredFormat?: {
                mainText?: { text?: string };
                secondaryText?: { text?: string };
              };
            };
          }>;
        };

        const items: PlaceSuggestionItem[] = (data.suggestions || [])
          .map((s) => s.placePrediction)
          .filter((p): p is NonNullable<typeof p> => Boolean(p?.placeId && p?.text?.text))
          .slice(0, 5)
          .map((p) => {
            const cleanedFull = (p.text?.text || '').replace(/,\s*Malaysia$/i, '').trim();
            return {
              placeId: p.placeId!,
              label: cleanedFull,
              mainText: p.structuredFormat?.mainText?.text || cleanedFull,
              secondaryText: (p.structuredFormat?.secondaryText?.text || '')
                .replace(/,\s*Malaysia$/i, '')
                .trim(),
            };
          });

        if (items.length > 0) {
          return NextResponse.json({ suggestions: items, source: 'google_places' });
        }
      }
    } catch {
      // Fall through to Nominatim backup
    }
  }

  // Backup: OpenStreetMap Nominatim (MY biased)
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&limit=5&countrycodes=my&q=${encodeURIComponent(input)}`,
      {
        headers: {
          'User-Agent': 'MorningGlow-MorningAssistant/1.0',
          'Accept-Language': lang === 'en' ? 'en,ms' : 'ms,en',
        },
        cache: 'no-store',
        signal: AbortSignal.timeout(8000),
      }
    );
    if (res.ok) {
      const rows = (await res.json()) as Array<{
        place_id?: number;
        lat?: string;
        lon?: string;
        display_name?: string;
      }>;
      const items: PlaceSuggestionItem[] = rows
        .map((r) => {
          const parts = (r.display_name || '')
            .split(',')
            .map((s) => s.trim())
            .filter((s) => s && s.toLowerCase() !== 'malaysia');
          const mainText = parts[0] || input;
          const secondaryText = parts.slice(1, 4).join(', ');
          return {
            placeId: `osm_${r.place_id ?? Math.random().toString(36).slice(2)}`,
            label: parts.slice(0, 4).join(', ') || input,
            mainText,
            secondaryText,
            lat: Number(r.lat),
            lon: Number(r.lon),
          };
        })
        .filter((i) => Number.isFinite(i.lat) && Number.isFinite(i.lon));
      return NextResponse.json({ suggestions: items, source: 'osm' });
    }
  } catch {
    // Ignore backup errors
  }

  return NextResponse.json({ suggestions: [] });
}
