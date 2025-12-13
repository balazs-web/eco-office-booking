import { NextRequest, NextResponse } from "next/server";
import { parsePaymentResponse } from "@/lib/simplepay";
import {
  findPurchasesByOrderRef,
  findPurchasesByTransactionId,
  updatePurchase,
} from "@/lib/purchases";
import { createBooking } from "@/lib/bookings";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const r = searchParams.get("r");
    const s = searchParams.get("s");

    if (!r || !s) {
      return NextResponse.redirect(
        new URL(
          "/payment/result?status=error&message=Missing+parameters",
          request.url
        )
      );
    }

    // Some providers / proxies treat '+' as space in query params. Base64 payloads can
    // contain '+', so normalize to avoid breaking Buffer.from(..., 'base64').
    const normalizedR = r.replace(/\s/g, "+");
    const normalizedS = s.replace(/\s/g, "+");

    const response = parsePaymentResponse(normalizedR, normalizedS);
    const normalizedEvent = String(response.event || "unknown").toLowerCase();

    const orderRef = response.orderRef || "";
    const transactionId = String(response.transactionId || "");
    const responseCode = response.responseCode ?? "";

    let purchases = orderRef ? await findPurchasesByOrderRef(orderRef) : [];
    if (purchases.length === 0 && transactionId) {
      purchases = await findPurchasesByTransactionId(transactionId);
    }

    if (purchases.length > 0) {
      await Promise.all(
        purchases.map((p) =>
          updatePurchase(p.id, {
            status: normalizedEvent as any,
            transactionId,
            responseCode: String(responseCode),
          })
        )
      );
    }

    if (normalizedEvent === "success" && purchases.length > 0) {
      await Promise.all(
        purchases.map(async (p) => {
          if (
            p.bookingId ||
            !p.bookingSpaceId ||
            !p.bookingSpaceName ||
            !p.bookingDate ||
            !p.bookingStartTime ||
            !p.bookingEndTime
          ) {
            return;
          }

          const bookingId = await createBooking({
            spaceId: p.bookingSpaceId,
            spaceName: p.bookingSpaceName,
            date: p.bookingDate,
            startTime: p.bookingStartTime,
            endTime: p.bookingEndTime,
            title: p.ticketTitle,
            customerName: p.customerName,
            customerEmail: p.customerEmail,
            ticketId: p.ticketId,
            source: "checkout",
            status: "confirmed",
          });

          await updatePurchase(p.id, {
            bookingId,
          });
        })
      );
    }

    const purchase = purchases[0];

    const resultUrl = new URL("/payment/result", request.url);
    resultUrl.searchParams.set("status", normalizedEvent);
    resultUrl.searchParams.set("orderRef", orderRef);
    if (purchase?.ticketTitle) {
      resultUrl.searchParams.set("ticketTitle", purchase.ticketTitle);
    }
    if (purchase?.customerName) {
      resultUrl.searchParams.set("customerName", purchase.customerName);
    }
    resultUrl.searchParams.set(
      "transactionId",
      transactionId
    );
    resultUrl.searchParams.set("responseCode", String(responseCode));

    return NextResponse.redirect(resultUrl);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.redirect(
      new URL(
        `/payment/result?status=error&message=${encodeURIComponent(message)}`,
        request.url
      )
    );
  }
}
