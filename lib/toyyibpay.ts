import crypto from 'crypto';
import { SUBSCRIPTION_PLANS } from './defaults';
import type { BillingCycle, PlanTier } from './types';

export interface ToyyibPayPlanQuote {
  planTier: 'peribadi' | 'keluarga';
  planName: string;
  billingCycle: BillingCycle;
  amountRM: number;
  amountSen: number;
  billName: string;
  billDescription: string;
}

export function getToyyibPayConfig() {
  const secretKey = (process.env.TOYYIBPAY_SECRET_KEY || '').trim();
  const categoryCode = (process.env.TOYYIBPAY_CATEGORY_CODE || '').trim();
  const sandbox = (process.env.TOYYIBPAY_SANDBOX || 'true').trim().toLowerCase() !== 'false';
  const baseUrl = sandbox ? 'https://dev.toyyibpay.com' : 'https://toyyibpay.com';
  const appUrl = (process.env.APP_URL || '').trim().replace(/\/+$/, '');

  return {
    configured: Boolean(secretKey && categoryCode),
    secretKey,
    categoryCode,
    sandbox,
    baseUrl,
    appUrl,
  };
}

export function getServerPlanQuote(
  planTier: unknown,
  billingCycle: unknown
): ToyyibPayPlanQuote | null {
  if (planTier !== 'peribadi' && planTier !== 'keluarga') return null;
  const cycle: BillingCycle = billingCycle === 'bulanan' ? 'bulanan' : 'tahunan';
  const spec = SUBSCRIPTION_PLANS.find((p) => p.id === planTier);
  if (!spec) return null;

  const amountRM = cycle === 'tahunan' ? spec.annualTotalRM : spec.priceRM;
  const amountSen = Math.round(amountRM * 100);
  if (!Number.isFinite(amountSen) || amountSen <= 0) return null;

  const cycleLabel = cycle === 'tahunan' ? 'Tahunan' : 'Bulanan';
  return {
    planTier,
    planName: spec.name,
    billingCycle: cycle,
    amountRM,
    amountSen,
    // ToyyibPay enforces max 30 chars for billName
    billName: `MorningGlow ${spec.name} ${cycleLabel}`.slice(0, 30),
    billDescription: `Langganan MorningGlow Pelan ${spec.name} (${cycleLabel}) - RM ${amountRM.toFixed(2)}`.slice(0, 100),
  };
}

export function buildOrderReference(planTier: 'peribadi' | 'keluarga', billingCycle: BillingCycle): string {
  const shortPlan = planTier === 'keluarga' ? 'FAM' : 'PRO';
  const shortCycle = billingCycle === 'tahunan' ? 'Y' : 'M';
  const nonce = crypto.randomBytes(6).toString('hex').toUpperCase();
  return `MG-${shortPlan}-${shortCycle}-${nonce}`;
}

export function parseOrderReference(
  ref: string
): { planTier: PlanTier; billingCycle: BillingCycle } | null {
  const match = /^MG-(PRO|FAM)-(Y|M)-[A-F0-9]{12}$/.exec((ref || '').trim());
  if (!match) return null;
  return {
    planTier: match[1] === 'FAM' ? 'keluarga' : 'peribadi',
    billingCycle: match[2] === 'Y' ? 'tahunan' : 'bulanan',
  };
}

export function isValidBillCode(code: string): boolean {
  return /^[A-Za-z0-9]{4,32}$/.test((code || '').trim());
}

export function buildSafeToyyibPayUrl(baseUrl: string, billCode: string): string | null {
  if (!isValidBillCode(billCode)) return null;
  try {
    const parsed = new URL(`${baseUrl}/${encodeURIComponent(billCode.trim())}`);
    if (
      parsed.protocol !== 'https:' ||
      (parsed.hostname !== 'toyyibpay.com' && parsed.hostname !== 'dev.toyyibpay.com')
    ) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export interface ToyyibPayTransactionRow {
  billName?: string;
  billDescription?: string;
  billTo?: string;
  billEmail?: string;
  billPhone?: string;
  billStatus?: string;
  billpaymentStatus?: string;
  billpaymentAmount?: string;
  billpaymentInvoiceNo?: string;
  billExternalReferenceNo?: string;
}

export async function fetchVerifiedBillTransaction(billCode: string): Promise<{
  paid: boolean;
  status: 'paid' | 'pending' | 'failed' | 'unconfigured' | 'not_found';
  orderRef: string;
  planTier: PlanTier | null;
  billingCycle: BillingCycle | null;
  amountRM: number | null;
}> {
  const cfg = getToyyibPayConfig();
  if (!cfg.configured) {
    return {
      paid: false,
      status: 'unconfigured',
      orderRef: '',
      planTier: null,
      billingCycle: null,
      amountRM: null,
    };
  }

  if (!isValidBillCode(billCode)) {
    return {
      paid: false,
      status: 'not_found',
      orderRef: '',
      planTier: null,
      billingCycle: null,
      amountRM: null,
    };
  }

  const form = new URLSearchParams();
  form.set('billCode', billCode.trim());
  form.set('userSecretKey', cfg.secretKey);

  let res: Response;
  try {
    res = await fetch(`${cfg.baseUrl}/index.php/api/getBillTransactions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form.toString(),
      cache: 'no-store',
      signal: AbortSignal.timeout(12000),
    });
  } catch {
    return {
      paid: false,
      status: 'not_found',
      orderRef: '',
      planTier: null,
      billingCycle: null,
      amountRM: null,
    };
  }

  if (!res.ok) {
    return {
      paid: false,
      status: 'not_found',
      orderRef: '',
      planTier: null,
      billingCycle: null,
      amountRM: null,
    };
  }

  let data: unknown = null;
  try {
    data = (await res.json()) as unknown;
  } catch {
    data = null;
  }
  const rows: ToyyibPayTransactionRow[] = Array.isArray(data) ? data : [];
  if (rows.length === 0) {
    return {
      paid: false,
      status: 'not_found',
      orderRef: '',
      planTier: null,
      billingCycle: null,
      amountRM: null,
    };
  }

  const paidRow = rows.find((r) => String(r.billpaymentStatus) === '1');
  const latest = paidRow || rows[0];
  const orderRef = String(latest.billExternalReferenceNo || '');
  const parsedRef = parseOrderReference(orderRef);
  const rawAmountRM = Number(latest.billpaymentAmount);
  const paidAmountSen = Number.isFinite(rawAmountRM) ? Math.round(rawAmountRM * 100) : 0;

  let expectedSen = 0;
  if (parsedRef) {
    const quote = getServerPlanQuote(parsedRef.planTier, parsedRef.billingCycle);
    expectedSen = quote?.amountSen ?? 0;
  }

  const amountValid = expectedSen > 0 && paidAmountSen >= expectedSen;
  const isPaid = Boolean(paidRow && parsedRef && amountValid);
  const statusCode = String(latest.billpaymentStatus || '');

  return {
    paid: isPaid,
    status: isPaid ? 'paid' : statusCode === '3' ? 'failed' : 'pending',
    orderRef,
    planTier: parsedRef?.planTier ?? null,
    billingCycle: parsedRef?.billingCycle ?? null,
    amountRM: Number.isFinite(rawAmountRM) ? rawAmountRM : null,
  };
}
