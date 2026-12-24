import { NextResponse } from 'next/server';
import { getToyyibPayConfig } from '@/lib/toyyibpay';

/**
 * Lightweight read-only readiness check for ToyyibPay configuration.
 * Never exposes any secret key or category code values.
 */
export async function GET() {
  const cfg = getToyyibPayConfig();
  return NextResponse.json(
    {
      configured: cfg.configured,
      sandbox: cfg.sandbox,
    },
    { status: 200 }
  );
}
