import { NextRequest, NextResponse } from 'next/server';
import { checkSignature, generateSignature } from '@/lib/simplepay';

export const dynamic = 'force-dynamic';

const getMerchantKey = () => process.env.SIMPLEPAY_MERCHANT_KEY_HUF || '';

export async function POST(request: NextRequest) {
  try {
    const signatureHeader = request.headers.get('Signature');
    const body = await request.text();

    if (!signatureHeader) {
      console.error('IPN: Missing signature header');
      return NextResponse.json({ error: 'Missing signature' }, { status: 400 });
    }

    // Verify the signature
    const isValidSignature = checkSignature(body, signatureHeader, getMerchantKey());
    
    if (!isValidSignature) {
      console.error('IPN: Invalid signature');
      return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
    }

    // Parse the IPN body
    const ipnData = JSON.parse(body);
    console.log('IPN received:', ipnData);

    // Add receiveDate to the response
    const receiveDate = new Date().toISOString();
    const responseData = {
      ...ipnData,
      receiveDate,
    };

    // Generate response signature
    const responseText = JSON.stringify(responseData);
    const responseSignature = generateSignature(responseText, getMerchantKey());

    // Here you would typically:
    // 1. Update order status in your database
    // 2. Send confirmation email
    // 3. Trigger any other business logic

    // Return response with signature
    return new NextResponse(responseText, {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Signature': responseSignature,
      },
    });
  } catch (error) {
    console.error('IPN processing error:', error);
    return NextResponse.json(
      { error: 'IPN processing failed' },
      { status: 500 }
    );
  }
}
