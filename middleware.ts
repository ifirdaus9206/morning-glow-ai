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
    return NextResponse.next();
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
        { status: 429, headers: { 'Retry-After': '60' } }
      );
    }
  }

  // Bersihkan memori apabila peta terlalu besar
  if (buckets.size > 500) {
    for (const [k, v] of buckets.entries()) {
      if (now > v.resetAt) buckets.delete(k);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/api/:path*'],
};
