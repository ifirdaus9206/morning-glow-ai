import { NextRequest, NextResponse } from 'next/server';

const WMO_LABELS_MS: Record<number, string> = {
  0: 'Cerah',
  1: 'Cerah sebahagian',
  2: 'Berawan sebahagian',
  3: 'Mendung',
  45: 'Berkabus',
  48: 'Kabus tebal',
  51: 'Gerimis ringan',
  53: 'Gerimis sederhana',
  55: 'Gerimis lebat',
  61: 'Hujan ringan',
  63: 'Hujan sederhana',
  65: 'Hujan lebat',
  80: 'Hujan renyai sekali-sekala',
  81: 'Hujan sederhana sekali-sekala',
  82: 'Hujan lebat sekali-sekala',
  95: 'Ribut petir',
  96: 'Ribut petir & hujan lebat',
  99: 'Ribut petir kuat',
};

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const lat = Number(searchParams.get('lat') ?? '5.363');
  const lon = Number(searchParams.get('lon') ?? '100.4667');
  const rawCity = searchParams.get('city') || searchParams.get('location') || '';
  const city = (rawCity.trim() || `${lat.toFixed(3)}, ${lon.toFixed(3)}`).slice(0, 80);

  if (Number.isNaN(lat) || Number.isNaN(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
    return NextResponse.json(
      { error: 'Koordinat lokasi tidak sah.' },
      { status: 400 }
    );
  }

  try {
    const endpoint = new URL('https://api.open-meteo.com/v1/forecast');
    endpoint.searchParams.set('latitude', String(lat));
    endpoint.searchParams.set('longitude', String(lon));
    endpoint.searchParams.set(
      'current',
      'temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m'
    );
    endpoint.searchParams.set('hourly', 'precipitation_probability');
    endpoint.searchParams.set('forecast_days', '1');
    endpoint.searchParams.set('timezone', 'auto');

    const res = await fetch(endpoint.toString(), {
      next: { revalidate: 600 },
      signal: AbortSignal.timeout(10000),
    });

    if (!res.ok) {
      throw new Error(`Open-Meteo returned HTTP ${res.status}`);
    }

    let data: {
      current?: Record<string, unknown>;
      hourly?: { precipitation_probability?: unknown[] };
    } | null = null;
    try {
      data = await res.json();
    } catch {
      throw new Error('Respons cuaca tidak lengkap.');
    }
    const current = data?.current ?? {};
    const hourlyProbs: number[] = Array.isArray(data?.hourly?.precipitation_probability)
      ? data.hourly.precipitation_probability.slice(0, 12).map((v) => Number(v) || 0)
      : [];
    const maxRainChance =
      hourlyProbs.length > 0 ? Math.max(...hourlyProbs.map((v) => Number(v) || 0)) : 20;

    const code = Number(current.weather_code ?? 2);
    const conditionLabel = WMO_LABELS_MS[code] ?? 'Berawan';

    return NextResponse.json({
      city,
      lat,
      lon,
      tempC: Math.round(Number(current.temperature_2m ?? 29)),
      feelsLikeC: Math.round(Number(current.apparent_temperature ?? 32)),
      humidity: Math.round(Number(current.relative_humidity_2m ?? 75)),
      rainChance: Math.round(maxRainChance),
      windKmh: Math.round(Number(current.wind_speed_10m ?? 8)),
      weatherCode: code,
      conditionLabel,
      updatedAt: new Date().toLocaleTimeString('ms-MY', {
        hour: '2-digit',
        minute: '2-digit',
      }),
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Gagal memuat turun data cuaca.';
    return NextResponse.json(
      { error: `Tidak dapat mencapai perkhidmatan cuaca masa nyata: ${msg}` },
      { status: 502 }
    );
  }
}
