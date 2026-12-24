import { NextRequest, NextResponse } from 'next/server';
import {
  buildOrderReference,
  buildSafeToyyibPayUrl,
  getServerPlanQuote,
  getToyyibPayConfig,
} from '@/lib/toyyibpay';
import { safeParseResponseJson, safeReadRequestJson } from '@/lib/safeFetch';

function sanitizePhone(raw: unknown): string {
  const digits = typeof raw === 'string' ? raw.replace(/[^0-9]/g, '') : '';
  if (digits.length >= 9 && digits.length <= 15) return digits;
  return '0123456789';
}

function resolveOrigin(req: NextRequest, envAppUrl: string): string {
  if (envAppUrl && /^https?:\/\//i.test(envAppUrl)) {
    return envAppUrl;
  }
  const host = req.headers.get('x-forwarded-host') || req.headers.get('host') || '';
  const proto = req.headers.get('x-forwarded-proto') || 'https';
  if (host) {
    return `${proto}://${host}`.replace(/\/+$/, '');
  }
  return req.nextUrl.origin;
}

export async function POST(req: NextRequest) {
  try {
    const body = await safeReadRequestJson<{
      planTier?: unknown;
      billingCycle?: unknown;
      customerName?: unknown;
      customerEmail?: unknown;
      customerPhone?: unknown;
    }>(req);
    if (!body) {
      return NextResponse.json(
        { error: 'Format data permintaan pembayaran tidak sah.' },
        { status: 400 }
      );
    }

    const quote = getServerPlanQuote(body?.planTier, body?.billingCycle);
    if (!quote) {
      return NextResponse.json(
        { error: 'Pelan langganan yang dipilih tidak sah.' },
        { status: 400 }
      );
    }

    const email = typeof body?.customerEmail === 'string' ? body.customerEmail.trim() : '';
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: 'Sila masukkan alamat e-mel yang sah atau log masuk Akaun Google terlebih dahulu.' },
        { status: 400 }
      );
    }

    const rawName = typeof body?.customerName === 'string' ? body.customerName.trim() : '';
    const customerName = (rawName || email.split('@')[0] || 'Pelanggan MorningGlow').slice(0, 80);
    const customerPhone = sanitizePhone(body?.customerPhone);

    const cfg = getToyyibPayConfig();
    if (!cfg.configured) {
      return NextResponse.json(
        {
          configured: false,
          error:
            'Gerbang bayaran ToyyibPay belum diaktifkan. Sila tambah TOYYIBPAY_SECRET_KEY dan TOYYIBPAY_CATEGORY_CODE di Settings → Secrets.',
        },
        { status: 503 }
      );
    }

    const origin = resolveOrigin(req, cfg.appUrl);
    const orderRef = buildOrderReference(quote.planTier, quote.billingCycle);
    const returnUrl = `${origin}/?tab=pelan_tetapan&payment=toyyibpay`;
    const callbackUrl = `${origin}/api/payments/toyyibpay/callback`;

    const form = new URLSearchParams();
    form.set('userSecretKey', cfg.secretKey);
    form.set('categoryCode', cfg.categoryCode);
    form.set('billName', quote.billName);
    form.set('billDescription', quote.billDescription);
    form.set('billPriceSetting', '1');
    form.set('billPayorInfo', '1');
    form.set('billAmount', String(quote.amountSen));
    form.set('billReturnUrl', returnUrl);
    form.set('billCallbackUrl', callbackUrl);
    form.set('billExternalReferenceNo', orderRef);
    form.set('billTo', customerName);
    form.set('billEmail', email);
    form.set('billPhone', customerPhone);
    form.set('billPaymentChannel', '0'); // 0 = FPX + Kad
    form.set('billChargeToCustomer', '1');

    const tpRes = await fetch(`${cfg.baseUrl}/index.php/api/createBill`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form.toString(),
      cache: 'no-store',
      signal: AbortSignal.timeout(12000),
    });

    if (!tpRes.ok) {
      return NextResponse.json(
        { error: 'Sambungan ke pelayan ToyyibPay gagal. Sila cuba sebentar lagi.' },
        { status: 502 }
      );
    }

    const tpData = await safeParseResponseJson<Array<{ BillCode?: string }> | { msg?: string }>(
      tpRes
    );
    const billCode = Array.isArray(tpData) ? String(tpData[0]?.BillCode || '').trim() : '';
    const billUrl = buildSafeToyyibPayUrl(cfg.baseUrl, billCode);

    if (!billUrl) {
      return NextResponse.json(
        { error: 'ToyyibPay tidak mengembalikan kod bil yang sah. Semak Category Code & Secret Key anda.' },
        { status: 502 }
      );
    }

    return NextResponse.json({
      configured: true,
      sandbox: cfg.sandbox,
      billCode,
      billUrl,
      orderRef,
      planTier: quote.planTier,
      billingCycle: quote.billingCycle,
      amountRM: quote.amountRM,
    });
  } catch {
    return NextResponse.json(
      { error: 'Ralat semasa menyediakan bil pembayaran ToyyibPay.' },
      { status: 500 }
    );
  }
}
