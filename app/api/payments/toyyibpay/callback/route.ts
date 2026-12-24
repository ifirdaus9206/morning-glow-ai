import { NextRequest, NextResponse } from 'next/server';
import { fetchVerifiedBillTransaction, isValidBillCode } from '@/lib/toyyibpay';

export async function POST(req: NextRequest) {
  try {
    const contentType = req.headers.get('content-type') || '';
    let billCode = '';

    if (contentType.includes('application/json')) {
      const json = (await req.json()) as { billcode?: unknown; billCode?: unknown };
      billCode = String(json.billcode || json.billCode || '').trim();
    } else {
      const text = await req.text();
      const params = new URLSearchParams(text);
      billCode = String(params.get('billcode') || params.get('billCode') || '').trim();
    }

    if (!isValidBillCode(billCode)) {
      return NextResponse.json({ ok: false, error: 'Invalid billcode' }, { status: 400 });
    }

    // Never trust webhook body fields directly — always re-verify with ToyyibPay server API
    const verified = await fetchVerifiedBillTransaction(billCode);
    return NextResponse.json({
      ok: true,
      billCode,
      verifiedPaid: verified.paid,
      status: verified.status,
    });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
