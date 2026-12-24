import { NextRequest, NextResponse } from 'next/server';
import { fetchVerifiedBillTransaction, isValidBillCode } from '@/lib/toyyibpay';

export async function GET(req: NextRequest) {
  try {
    const billCode = (req.nextUrl.searchParams.get('billCode') || '').trim();
    if (!isValidBillCode(billCode)) {
      return NextResponse.json(
        { paid: false, status: 'not_found', error: 'Kod bil tidak sah.' },
        { status: 400 }
      );
    }

    const result = await fetchVerifiedBillTransaction(billCode);
    if (result.status === 'unconfigured') {
      return NextResponse.json(
        {
          paid: false,
          status: 'unconfigured',
          error: 'ToyyibPay belum dikonfigurasi pada pelayan.',
        },
        { status: 503 }
      );
    }

    return NextResponse.json({
      billCode,
      paid: result.paid,
      status: result.status,
      orderRef: result.orderRef,
      planTier: result.planTier,
      billingCycle: result.billingCycle,
      amountRM: result.amountRM,
    });
  } catch {
    return NextResponse.json(
      { paid: false, status: 'failed', error: 'Gagal menyemak status bayaran dengan ToyyibPay.' },
      { status: 500 }
    );
  }
}
