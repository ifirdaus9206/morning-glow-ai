import { NextRequest, NextResponse } from 'next/server';

const GMP_SOLUTION_ID = 'gmp_mcp_codeassist_v1_aistudio';

interface NominatimAddress {
  neighbourhood?: string;
  suburb?: string;
  residential?: string;
  quarter?: string;
  village?: string;
  town?: string;
  city?: string;
  municipality?: string;
  county?: string;
  state?: string;
  country?: string;
}

interface GoogleAddressComponent {
  long_name?: string;
  short_name?: string;
  types?: string[];
}

interface GoogleGeocodeResult {
  formatted_address?: string;
  address_components?: GoogleAddressComponent[];
}

function getMapsApiKey(): string {
  return (
    process.env.VITE_GOOGLE_MAPS_API_KEY ||
    process.env.GOOGLE_MAPS_API_KEY ||
    process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ||
    ''
  ).trim();
}

function buildGoogleMalaysiaLabel(results: GoogleGeocodeResult[]): string | null {
  if (!Array.isArray(results) || results.length === 0) return null;
  // Prefer street_address / premise / route result over coarse locality
  const preferred =
    results.find(
      (r) =>
        r.formatted_address &&
        !r.formatted_address.includes('+') &&
        r.formatted_address.split(',').length >= 2
    ) || results[0];

  if (preferred.formatted_address) {
    const cleaned = preferred.formatted_address
      .replace(/^[A-Z0-9]{4}\+[A-Z0-9]{2,3}\s*,?\s*/i, '')
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s && s.toLowerCase() !== 'malaysia')
      .slice(0, 4)
      .join(', ');
    if (cleaned) return cleaned;
  }

  const comps = preferred.address_components || [];
  const findByTypes = (candidateTypes: string[]): string => {
    for (const type of candidateTypes) {
      const match = comps.find((c) => Array.isArray(c.types) && c.types.includes(type));
      if (match?.long_name) return match.long_name.trim();
    }
    return '';
  };

  const street = findByTypes(['route', 'premise', 'point_of_interest']);
  const area = findByTypes(['neighborhood', 'sublocality_level_2', 'sublocality_level_1', 'sublocality']);
  const town = findByTypes(['locality', 'administrative_area_level_2']);
  const state = findByTypes(['administrative_area_level_1']);

  const parts: string[] = [];
  for (const part of [street, area, town, state]) {
    if (part && !parts.some((p) => p.toLowerCase() === part.toLowerCase())) {
      parts.push(part);
    }
  }
  return parts.length > 0 ? parts.slice(0, 4).join(', ') : null;
}

function buildMalaysiaPlaceLabel(addr?: NominatimAddress, fallbackDisplay?: string): string {
  if (!addr) {
    return fallbackDisplay?.split(',').slice(0, 3).join(', ').trim() || 'Lokasi Semasa';
  }
  const area =
    addr.neighbourhood ||
    addr.residential ||
    addr.suburb ||
    addr.quarter ||
    addr.village ||
    '';
  const town = addr.town || addr.city || addr.municipality || addr.county || '';
  const state = addr.state || '';

  const parts: string[] = [];
  for (const part of [area, town, state]) {
    const clean = part.trim();
    if (clean && !parts.some((p) => p.toLowerCase() === clean.toLowerCase())) {
      parts.push(clean);
    }
  }
  if (parts.length > 0) {
    return parts.slice(0, 3).join(', ');
  }
  return fallbackDisplay?.split(',').slice(0, 3).join(', ').trim() || 'Lokasi Semasa';
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const latParam = searchParams.get('lat');
  const lonParam = searchParams.get('lon');
  const langParam = (searchParams.get('lang') || 'ms').trim();

  // Mode 1: Reverse geocoding from browser GPS coordinates
  if (latParam !== null && lonParam !== null) {
    const lat = Number(latParam);
    const lon = Number(lonParam);

    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lon) ||
      Math.abs(lat) > 90 ||
      Math.abs(lon) > 180
    ) {
      return NextResponse.json({ error: 'Koordinat GPS tidak sah.' }, { status: 400 });
    }

    // 1A. Prefer Google Maps Platform Geocoding REST API (server-side proxy avoids CORS)
    // Docs: https://developers.google.com/maps/documentation/geocoding/requests-reverse-geocoding?utm_campaign=gmp_mcp_codeassist_v1_aistudio
    const mapsKey = getMapsApiKey();
    if (mapsKey) {
      try {
        const googleUrl = new URL('https://maps.googleapis.com/maps/api/geocode/json');
        googleUrl.searchParams.set('latlng', `${lat},${lon}`);
        googleUrl.searchParams.set('language', langParam === 'en' ? 'en' : 'ms');
        googleUrl.searchParams.set('region', 'my');
        googleUrl.searchParams.set('key', mapsKey);

        const gRes = await fetch(googleUrl.toString(), {
          headers: {
            'X-Goog-Maps-Solution-ID': GMP_SOLUTION_ID,
          },
          cache: 'no-store',
          signal: AbortSignal.timeout(8000),
        });

        if (gRes.ok) {
          const gData = (await gRes.json()) as {
            status?: string;
            results?: GoogleGeocodeResult[];
          };
          if (gData.status === 'OK' && Array.isArray(gData.results) && gData.results.length > 0) {
            const label = buildGoogleMalaysiaLabel(gData.results);
            if (label) {
              return NextResponse.json({
                label,
                lat,
                lon,
                source: 'google_gps',
              });
            }
          }
        }
      } catch {
        // Fall through cleanly to Nominatim backup
      }
    }

    // 1B. Backup reverse geocoder if Geocoding API is not enabled on the project
    try {
      const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${encodeURIComponent(
        lat
      )}&lon=${encodeURIComponent(lon)}&zoom=16&addressdetails=1`;
      const res = await fetch(url, {
        headers: {
          'User-Agent': 'MorningGlow-MorningAssistant/1.0',
          'Accept-Language': 'ms,en',
        },
        cache: 'no-store',
        signal: AbortSignal.timeout(8000),
      });

      if (res.ok) {
        const data = (await res.json()) as {
          display_name?: string;
          address?: NominatimAddress;
        };
        const label = buildMalaysiaPlaceLabel(data.address, data.display_name);
        return NextResponse.json({
          label,
          lat,
          lon,
          source: 'gps',
        });
      }
    } catch {
      // Fall through to coordinate label
    }

    return NextResponse.json({
      label: `${lat.toFixed(4)}, ${lon.toFixed(4)}`,
      lat,
      lon,
      source: 'gps',
    });
  }

  // Mode 2: Automatic IP geolocation fallback when browser GPS is unavailable
  try {
    const forwarded = req.headers.get('x-forwarded-for');
    const rawIp = forwarded ? forwarded.split(',')[0].trim() : req.headers.get('x-real-ip') || '';
    const isPrivateIp =
      !rawIp ||
      rawIp === '127.0.0.1' ||
      rawIp === '::1' ||
      rawIp.startsWith('10.') ||
      rawIp.startsWith('192.168.') ||
      rawIp.startsWith('172.');

    const ipEndpoint = isPrivateIp
      ? 'https://ipwho.is/'
      : `https://ipwho.is/${encodeURIComponent(rawIp)}`;

    const res = await fetch(ipEndpoint, {
      cache: 'no-store',
      signal: AbortSignal.timeout(7000),
    });
    if (res.ok) {
      const data = (await res.json()) as {
        success?: boolean;
        city?: string;
        region?: string;
        country?: string;
        latitude?: number;
        longitude?: number;
      };
      if (
        data.success &&
        typeof data.latitude === 'number' &&
        typeof data.longitude === 'number'
      ) {
        const parts = [data.city, data.region].filter(
          (v): v is string => Boolean(v && v.trim())
        );
        const deduped = parts.filter(
          (v, idx) => parts.findIndex((p) => p.toLowerCase() === v.toLowerCase()) === idx
        );
        const label = deduped.join(', ') || data.country || 'Malaysia';
        return NextResponse.json({
          label,
          lat: data.latitude,
          lon: data.longitude,
          source: 'ip',
        });
      }
    }
  } catch {
    // Ignore IP lookup errors
  }

  return NextResponse.json({
    label: 'George Town, Pulau Pinang',
    lat: 5.4141,
    lon: 100.3288,
    source: 'fallback',
  });
}
