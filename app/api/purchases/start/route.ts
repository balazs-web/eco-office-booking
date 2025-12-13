import { NextRequest, NextResponse } from "next/server";
import { initiatePayment } from "@/lib/simplepay";
import { fetchTicket } from "@/lib/tickets";
import { createPurchase, updatePurchase } from "@/lib/purchases";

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

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      ticketId,
      quantity,
      customerEmail,
      customerName,
    }: {
      ticketId?: string;
      quantity?: number;
      customerEmail?: string;
      customerName?: string;
    } = body;

    if (!ticketId || !quantity || quantity < 1 || !customerEmail) {
      return NextResponse.json(
        { error: "Missing required fields: ticketId, quantity, customerEmail" },
        { status: 400 }
      );
    }

    const ticket = await fetchTicket(ticketId);

    if (!ticket) {
      return NextResponse.json({ error: "Ticket not found" }, { status: 404 });
    }

    if (ticket.bookingRequired) {
      return NextResponse.json(
        { error: "This ticket requires booking and cannot be purchased directly." },
        { status: 400 }
      );
    }

    const ticketSlug = slugify(ticket.title) || "ticket";
    const orderRef = `TICKET-${ticketSlug}-${Date.now()}`;
    const total = ticket.price * quantity;

    const purchaseId = await createPurchase({
      orderRef,
      ticketId: ticket.id,
      ticketTitle: ticket.title,
      unitPrice: ticket.price,
      quantity,
      total,
      currency: ticket.currency,
      customerName,
      customerEmail,
      status: "pending",
    });

    const payment = await initiatePayment({
      orderRef,
      total,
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
