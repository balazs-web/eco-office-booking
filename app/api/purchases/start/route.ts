import { NextRequest, NextResponse } from "next/server";
import { initiatePayment } from "@/lib/simplepay";
import { fetchTicket } from "@/lib/tickets";
import { createPurchase, updatePurchase } from "@/lib/purchases";
import { fetchSpace } from "@/lib/spaces";

export const dynamic = "force-dynamic";

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 40);
}

function toSimplePayCurrency(ticketCurrency: string): "HUF" {
  if (ticketCurrency.toLowerCase() === "huf") return "HUF";
  return "HUF";
}

function addMinutesToTime(time: string, minutes: number): string {
  const [h, m] = time.split(":").map(Number);
  const totalMinutes = h * 60 + m + minutes;
  const newHours = Math.floor(totalMinutes / 60);
  const newMins = totalMinutes % 60;
  return `${newHours.toString().padStart(2, "0")}:${newMins
    .toString()
    .padStart(2, "0")}`;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      ticketId,
      quantity,
      customerEmail,
      customerName,
      bookingDate,
      bookingStartTime,
      bookingSlotCount,
    }: {
      ticketId?: string;
      quantity?: number;
      customerEmail?: string;
      customerName?: string;
      bookingDate?: string;
      bookingStartTime?: string;
      bookingSlotCount?: number;
    } = body;

    if (!ticketId || !customerEmail) {
      return NextResponse.json(
        { error: "Missing required fields: ticketId, customerEmail" },
        { status: 400 }
      );
    }

    const ticket = await fetchTicket(ticketId);

    if (!ticket) {
      return NextResponse.json({ error: "Ticket not found" }, { status: 404 });
    }

    const ticketSlug = slugify(ticket.title) || "ticket";
    const orderRef = `TICKET-${ticketSlug}-${Date.now()}`;

    let computedQuantity = quantity;
    let computedTotal = 0;
    let bookingSpaceId: string | undefined;
    let bookingSpaceName: string | undefined;
    let computedBookingEndTime: string | undefined;
    let computedBookingDurationMinutes: number | undefined;

    if (ticket.bookingRequired) {
      if (!ticket.spaceId) {
        return NextResponse.json(
          { error: "Booking ticket is missing spaceId." },
          { status: 400 }
        );
      }
      if (
        !bookingDate ||
        !bookingStartTime ||
        !bookingSlotCount ||
        bookingSlotCount < 1 ||
        !Number.isInteger(bookingSlotCount)
      ) {
        return NextResponse.json(
          {
            error:
              "Missing required booking fields: bookingDate, bookingStartTime, bookingSlotCount",
          },
          { status: 400 }
        );
      }

      const space = await fetchSpace(ticket.spaceId);
      if (!space) {
        return NextResponse.json({ error: "Space not found" }, { status: 404 });
      }

      bookingSpaceId = space.id;
      bookingSpaceName = space.name;

      const durationMinutes = bookingSlotCount * space.slotDurationMinutes;
      computedBookingDurationMinutes = durationMinutes;
      computedBookingEndTime = addMinutesToTime(bookingStartTime, durationMinutes);

      const durationHours = durationMinutes / 60;
      computedTotal = Math.round(ticket.price * durationHours);
      computedQuantity = bookingSlotCount;
    } else {
      if (
        !computedQuantity ||
        computedQuantity < 1 ||
        !Number.isInteger(computedQuantity)
      ) {
        return NextResponse.json(
          { error: "Missing required fields: quantity" },
          { status: 400 }
        );
      }
      computedTotal = Math.round(ticket.price * computedQuantity);
    }

    if (!Number.isFinite(computedTotal) || computedTotal < 1) {
      return NextResponse.json(
        { error: "Invalid total computed for purchase" },
        { status: 400 }
      );
    }

    const purchaseId = await createPurchase({
      orderRef,
      ticketId: ticket.id,
      ticketTitle: ticket.title,
      unitPrice: ticket.price,
      quantity: computedQuantity,
      total: computedTotal,
      currency: ticket.currency,
      customerName,
      customerEmail,
      status: "pending",
      bookingSpaceId,
      bookingSpaceName,
      bookingDate: ticket.bookingRequired ? bookingDate : undefined,
      bookingStartTime: ticket.bookingRequired ? bookingStartTime : undefined,
      bookingEndTime: ticket.bookingRequired ? computedBookingEndTime : undefined,
      bookingSlotCount: ticket.bookingRequired ? bookingSlotCount : undefined,
      bookingDurationMinutes: ticket.bookingRequired
        ? computedBookingDurationMinutes
        : undefined,
    });

    const payment = await initiatePayment({
      orderRef,
      total: computedTotal,
      currency: toSimplePayCurrency(ticket.currency),
      customerEmail,
      customerName: customerName || customerEmail,
      language: "HU",
      method: "CARD",
    });

    await updatePurchase(purchaseId, {
      transactionId: String(payment.transactionId || ""),
    });

    return NextResponse.json({
      purchaseId,
      orderRef: payment.orderRef,
      transactionId: payment.transactionId,
      paymentUrl: payment.paymentUrl,
    });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to start purchase", details: String(error) },
      { status: 500 }
    );
  }
}
