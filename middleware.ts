import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// Pengehad kadar (rate limiter) ringan per-IP untuk lindungi API AI daripada spam & penyalahgunaan kuota
const WINDOW_MS = 60_000;
const MAX_REQ_PER_WINDOW = 35;
const buckets = new Map<string, { count: number; resetAt: number }>();

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (!pathname.startsWith('/api/')) {
    return NextResponse.next();
  }
  // Jangan sekat webhook rasmi ToyyibPay
  if (pathname.startsWith('/api/payments/toyyibpay/callback')) {
    const res = NextResponse.next();
    res.headers.set('Cache-Control', 'private, no-store, no-cache, must-revalidate');
    return res;
  }

  // Hadkan saiz muatan JSON API (kecuali muat naik foto/audio) bagi mengekang serangan payload & suntikan prompt besar
  const contentLength = Number(req.headers.get('content-length') || '0');
  const isMediaUpload =
    pathname.includes('photo') || pathname.includes('transcribe') || pathname.includes('audio');
  if (req.method === 'POST' && !isMediaUpload && contentLength > 32_768) {
    return NextResponse.json(
      { error: 'Muatan input terlalu besar. Sila ringkaskan teks anda.' },
      {
        status: 400,
        headers: { 'Cache-Control': 'private, no-store, no-cache, must-revalidate' },
      }
    );
  }

  const ip =
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip') ||
    'unknown';
  const now = Date.now();
  const entry = buckets.get(ip);

  if (!entry || now > entry.resetAt) {
    buckets.set(ip, { count: 1, resetAt: now + WINDOW_MS });
  } else {
    entry.count += 1;
    if (entry.count > MAX_REQ_PER_WINDOW) {
      return NextResponse.json(
        { error: 'Terlalu banyak permintaan dalam masa singkat. Sila cuba semula dalam 1 minit.' },
        {
          status: 429,
          headers: {
            'Retry-After': '60',
            'Cache-Control': 'private, no-store, no-cache, must-revalidate',
          },
        }
      );
    }
  }

  // Bersihkan memori apabila peta terlalu besar
  if (buckets.size > 500) {
    for (const [k, v] of buckets.entries()) {
      if (now > v.resetAt) buckets.delete(k);
    }
  }

  const res = NextResponse.next();
  res.headers.set('Cache-Control', 'private, no-store, no-cache, must-revalidate');
  return res;
}

export const config = {
  matcher: ['/api/:path*'],
};
