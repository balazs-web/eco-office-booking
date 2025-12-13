import { NextRequest, NextResponse } from 'next/server';
import { initiatePayment } from '@/lib/simplepay';

// Force dynamic rendering to ensure env vars are read at runtime
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  console.log('=== Payment API called ===');
  
  try {
    const body = await request.json();
    console.log('Request body:', body);
    
    const { 
      orderRef, 
      total, 
      customerEmail, 
      customerName,
      currency = 'HUF',
      language = 'HU',
      method = 'CARD'
    } = body;

    // Validate required fields
    if (!orderRef || !total || !customerEmail) {
      return NextResponse.json(
        { error: 'Missing required fields: orderRef, total, customerEmail' },
        { status: 400 }
      );
    }

    const response = await initiatePayment({
      orderRef,
      total,
      currency,
      customerEmail,
      customerName,
      language,
      method,
    });

    return NextResponse.json({
      success: true,
      paymentUrl: response.paymentUrl,
      transactionId: response.transactionId,
      orderRef: response.orderRef,
    });
  } catch (error) {
    console.error('Payment start error:', error);
    return NextResponse.json(
      { error: 'Failed to start payment', details: String(error) },
      { status: 500 }
    );
  }
}
