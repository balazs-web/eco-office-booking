import { NextRequest, NextResponse } from 'next/server';
import { parsePaymentResponse } from '@/lib/simplepay';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const r = searchParams.get('r');
    const s = searchParams.get('s');

    if (!r || !s) {
      // Redirect to payment result page with error
      return NextResponse.redirect(
        new URL('/payment/result?status=error&message=Missing+parameters', request.url)
      );
    }

    const response = parsePaymentResponse(r, s);

    // Redirect to payment result page with status
    const resultUrl = new URL('/payment/result', request.url);
    resultUrl.searchParams.set('status', response.event);
    resultUrl.searchParams.set('orderRef', response.orderRef || '');
    resultUrl.searchParams.set('transactionId', String(response.transactionId || ''));
    resultUrl.searchParams.set('responseCode', String(response.responseCode || ''));

    return NextResponse.redirect(resultUrl);
  } catch (error) {
    console.error('Payment response error:', error);
    return NextResponse.redirect(
      new URL('/payment/result?status=error&message=Processing+error', request.url)
    );
  }
}
