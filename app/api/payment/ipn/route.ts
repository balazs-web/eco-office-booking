import { NextRequest, NextResponse } from "next/server";
import { checkSignature, generateSignature } from "@/lib/simplepay";
import { findPurchasesByOrderRef, updatePurchase } from "@/lib/purchases";

export const dynamic = "force-dynamic";

const getMerchantKey = () => process.env.SIMPLEPAY_MERCHANT_KEY_HUF || "";

export async function POST(request: NextRequest) {
  try {
    const signatureHeader = request.headers.get("Signature");
    const body = await request.text();

    if (!signatureHeader) {
      return NextResponse.json({ error: "Missing signature" }, { status: 400 });
    }

    const isValidSignature = checkSignature(body, signatureHeader, getMerchantKey());

    if (!isValidSignature) {
      return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
    }

    const ipnData = JSON.parse(body) as any;
    const orderRef = String(ipnData?.orderRef || "");

    if (orderRef) {
      const purchases = await findPurchasesByOrderRef(orderRef);
      await Promise.all(
        purchases.map((p) =>
          updatePurchase(p.id, {
            ipnData,
          })
        )
      );
    }

    const receiveDate = new Date().toISOString();
    const responseData = {
      ...ipnData,
      receiveDate,
    };

    const responseText = JSON.stringify(responseData);
    const responseSignature = generateSignature(responseText, getMerchantKey());

    return new NextResponse(responseText, {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        Signature: responseSignature,
      },
    });
  } catch (error) {
    return NextResponse.json({ error: "IPN processing failed" }, { status: 500 });
  }
}
