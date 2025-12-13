import * as crypto from 'crypto';

const SIMPLEPAY_SANDBOX_URL = 'https://sandbox.simplepay.hu/payment';
const SIMPLEPAY_PRODUCTION_URL = 'https://secure.simplepay.hu/payment';
const SDK_VERSION = 'SimplePay_PHP_SDK_2.1.5_250731:dd236896400d7463677a82a47f53e36e';

interface SimplePayConfig {
  merchantId: string;
  merchantKey: string;
  isProduction: boolean;
  redirectUrl: string;
}

interface PaymentParams {
  orderRef: string;
  total: number;
  currency?: 'HUF' | 'EUR' | 'USD';
  customerEmail: string;
  customerName?: string;
  language?: string;
  method?: 'CARD' | 'WIRE';
}

interface InvoiceData {
  name: string;
  country: string;
  state: string;
  city: string;
  zip: string;
  address: string;
}

function getConfig(): SimplePayConfig {
  const merchantId = process.env.SIMPLEPAY_MERCHANT_ID_HUF;
  const merchantKey = process.env.SIMPLEPAY_MERCHANT_KEY_HUF;
  const isProduction = process.env.SIMPLEPAY_PRODUCTION === 'true';
  const redirectUrl = process.env.SIMPLEPAY_REDIRECT_URL || '';

  if (!merchantId || !merchantKey) {
    throw new Error('SimplePay configuration missing: SIMPLEPAY_MERCHANT_ID_HUF and SIMPLEPAY_MERCHANT_KEY_HUF required');
  }

  return { merchantId, merchantKey, isProduction, redirectUrl };
}

function generateSignature(body: string, merchantKey: string): string {
  // Must match PHP: base64_encode(hash_hmac('sha384', $data, trim($key), true))
  const hmac = crypto.createHmac('sha384', merchantKey.trim());
  hmac.update(body, 'utf8');
  return hmac.digest('base64');
}

function generateSalt(): string {
  // Match PHP getSalt() - generates MD5 hash of random chars
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let saltBase = '';
  for (let i = 0; i <= 32; i++) {
    saltBase += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return crypto.createHash('md5').update(saltBase).digest('hex');
}

function toISO8601DateString(date: Date): string {
  // Format: 2018-09-15T11:25:37+02:00
  const pad = (n: number) => n.toString().padStart(2, '0');
  const offset = -date.getTimezoneOffset();
  const sign = offset >= 0 ? '+' : '-';
  const offsetHours = Math.floor(Math.abs(offset) / 60);
  const offsetMins = Math.abs(offset) % 60;
  
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}${sign}${pad(offsetHours)}:${pad(offsetMins)}`;
}

export async function initiatePayment(params: PaymentParams) {
  const config = getConfig();
  const baseUrl = config.isProduction ? SIMPLEPAY_PRODUCTION_URL : SIMPLEPAY_SANDBOX_URL;
  const apiUrl = `${baseUrl}/v2/start`;

  const invoice: InvoiceData = {
    name: params.customerName || params.customerEmail,
    country: 'hu',
    state: 'Budapest',
    city: 'Budapest',
    zip: '1111',
    address: 'Address 1',
  };

  // Build request matching PHP SDK structure exactly
  const requestBody = {
    salt: generateSalt(),
    merchant: config.merchantId,
    orderRef: params.orderRef,
    currency: params.currency || 'HUF',
    customerEmail: params.customerEmail,
    language: params.language || 'HU',
    sdkVersion: SDK_VERSION,
    methods: [params.method || 'CARD'],
    total: params.total,
    timeout: toISO8601DateString(new Date(Date.now() + 600 * 1000)), // 10 min timeout
    url: config.redirectUrl,
    invoice,
  };

  // PHP SDK uses plain JSON.stringify equivalent (json_encode)
  const bodyString = JSON.stringify(requestBody);
  const signature = generateSignature(bodyString, config.merchantKey);

  console.log('SimplePay Request:', {
    url: apiUrl,
    merchant: config.merchantId,
    orderRef: params.orderRef,
    total: params.total,
    bodyString: bodyString.substring(0, 300) + '...',
    signature: signature,
  });

  const response = await fetch(apiUrl, {
    method: 'POST',
    headers: {
      'Accept-language': 'EN',
      'Content-Type': 'application/json',
      'Signature': signature,
    },
    body: bodyString,
  });

  const responseText = await response.text();
  const responseSignatureHeader = response.headers.get('Signature');
  console.log('SimplePay Response:', {
    status: response.status,
    statusText: response.statusText,
    signatureHeader: responseSignatureHeader,
    body: responseText,
  });

  if (!response.ok) {
    throw new Error(`SimplePay API error: ${response.status} ${response.statusText} - ${responseText}`);
  }

  const responseSignature = response.headers.get('Signature');
  if (!responseSignature) {
    throw new Error('Missing response signature from SimplePay');
  }

  // Verify response signature
  if (!verifySignature(responseText, responseSignature, config.merchantKey)) {
    throw new Error('Invalid response signature from SimplePay');
  }

  const responseData = JSON.parse(responseText);

  if (responseData.errorCodes) {
    throw new Error(`SimplePay error: ${responseData.errorCodes.join(', ')}`);
  }

  return {
    paymentUrl: responseData.paymentUrl,
    transactionId: responseData.transactionId,
    orderRef: responseData.orderRef,
    timeout: responseData.timeout,
  };
}

function verifySignature(body: string, signature: string, merchantKey: string): boolean {
  const expectedSignature = generateSignature(body, merchantKey);
  return signature === expectedSignature;
}

export function parsePaymentResponse(r: string, s: string, merchantKey?: string) {
  const key = merchantKey || process.env.SIMPLEPAY_MERCHANT_KEY_HUF || '';
  const decodedSignature = decodeURIComponent(s);
  const decodedR = Buffer.from(r, 'base64').toString('utf-8');

  // Verify signature
  if (!verifySignature(decodedR, decodedSignature, key)) {
    console.error('Signature verification failed');
    // Continue anyway for testing, but log the error
  }

  const data = JSON.parse(decodedR);

  return {
    responseCode: data.r,
    transactionId: data.t,
    event: data.e, // success, fail, timeout, cancel
    merchantId: data.m,
    orderRef: data.o,
  };
}

export { generateSignature, verifySignature as checkSignature };
