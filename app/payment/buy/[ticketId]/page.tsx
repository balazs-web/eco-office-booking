"use client";

import { useMemo, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { fetchTickets } from "@/lib/tickets";
import { fetchSpace } from "@/lib/spaces";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { BookingCalendar } from "@/components/BookingCalendar";

const schema = z.object({
  name: z.string().min(2, "Name is required"),
  email: z.string().email(),
  quantity: z
    .string()
    .min(1)
    .refine((v) => {
      const n = Number(v);
      return Number.isInteger(n) && n >= 1 && n <= 20;
    }, "Quantity must be between 1 and 20"),
});

type FormValues = z.infer<typeof schema>;

const bookingSchema = z.object({
  name: z.string().min(2, "Name is required"),
  email: z.string().email(),
  slotCount: z
    .string()
    .min(1)
    .refine((v) => {
      const n = Number(v);
      return Number.isInteger(n) && n >= 1 && n <= 24;
    }, "Slot count must be between 1 and 24"),
});

type BookingFormValues = z.infer<typeof bookingSchema>;

function addMinutesToTime(time: string, minutes: number): string {
  const [h, m] = time.split(":").map(Number);
  const totalMinutes = h * 60 + m + minutes;
  const newHours = Math.floor(totalMinutes / 60);
  const newMins = totalMinutes % 60;
  return `${newHours.toString().padStart(2, "0")}:${newMins
    .toString()
    .padStart(2, "0")}`;
}

function toDateString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export default function TicketBuyPage() {
  const params = useParams();
  const ticketId = String((params as any)?.ticketId || "");

  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const { data: tickets, isLoading: ticketsLoading } = useQuery({
    queryKey: ["tickets", { includeInactive: false }],
    queryFn: () => fetchTickets(false),
  });

  const ticket = useMemo(
    () => tickets?.find((t) => t.id === ticketId) || null,
    [tickets, ticketId]
  );

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: "",
      email: "",
      quantity: "1",
    },
  });

  const bookingForm = useForm<BookingFormValues>({
    resolver: zodResolver(bookingSchema),
    defaultValues: {
      name: "",
      email: "",
      slotCount: "1",
    },
  });

  const quantity = Number(form.watch("quantity"));
  const total = ticket ? ticket.price * (Number.isFinite(quantity) ? quantity : 1) : 0;

  const [selectedBookingDate, setSelectedBookingDate] = useState<Date | null>(null);
  const [selectedBookingStartTime, setSelectedBookingStartTime] = useState<string | null>(
    null
  );

  const { data: bookingSpace, isLoading: bookingSpaceLoading } = useQuery({
    queryKey: ["space", ticket?.spaceId],
    queryFn: () => fetchSpace(String(ticket?.spaceId || "")),
    enabled: !!ticket?.bookingRequired && !!ticket?.spaceId,
  });

  const slotCount = Number(bookingForm.watch("slotCount"));
  const bookingDurationMinutes = bookingSpace
    ? bookingSpace.slotDurationMinutes * (Number.isFinite(slotCount) ? slotCount : 1)
    : 0;
  const bookingDurationHours = bookingDurationMinutes / 60;
  const bookingTotal = ticket ? Math.round(ticket.price * bookingDurationHours) : 0;

  const bookingEndTime =
    selectedBookingStartTime && bookingDurationMinutes
      ? addMinutesToTime(selectedBookingStartTime, bookingDurationMinutes)
      : "";

  const onSubmit = async (values: FormValues) => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/purchases/start", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ticketId,
          quantity: Number(values.quantity),
          customerEmail: values.email,
          customerName: values.name,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || data.details || "Failed to start payment");
      }

      if (!data.paymentUrl) {
        throw new Error("No payment URL received");
      }

      window.location.href = data.paymentUrl;
    } catch (e) {
      setError(e instanceof Error ? e.message : "An error occurred");
      setIsLoading(false);
    }
  };

  const onSubmitBooking = async (values: BookingFormValues) => {
    if (!ticket || !ticket.bookingRequired) return;

    setIsLoading(true);
    setError(null);

    try {
      if (!bookingSpace) {
        throw new Error("Space not found");
      }
      if (!selectedBookingDate || !selectedBookingStartTime) {
        throw new Error("Please select a date and a time slot");
      }

      const response = await fetch("/api/purchases/start", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ticketId,
          customerEmail: values.email,
          customerName: values.name,
          bookingDate: toDateString(selectedBookingDate),
          bookingStartTime: selectedBookingStartTime,
          bookingSlotCount: Number(values.slotCount),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || data.details || "Failed to start payment");
      }

      if (!data.paymentUrl) {
        throw new Error("No payment URL received");
      }

      window.location.href = data.paymentUrl;
    } catch (e) {
      setError(e instanceof Error ? e.message : "An error occurred");
      setIsLoading(false);
    }
  };

  if (ticketsLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="text-sm text-slate-600">Loading...</div>
      </main>
    );
  }

  if (!ticket) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle>Ticket not found</CardTitle>
            <CardDescription>The selected ticket does not exist.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline">
              <Link href="/">Back to home</Link>
            </Button>
          </CardContent>
        </Card>
      </main>
    );
  }

  if (ticket.bookingRequired) {
    if (bookingSpaceLoading) {
      return (
        <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
          <div className="text-sm text-slate-600">Loading...</div>
        </main>
      );
    }

    if (!bookingSpace) {
      return (
        <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
          <Card className="w-full max-w-md">
            <CardHeader>
              <CardTitle>Space not found</CardTitle>
              <CardDescription>
                This ticket requires booking, but the linked space is missing.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild variant="outline">
                <Link href="/">Back to home</Link>
              </Button>
            </CardContent>
          </Card>
        </main>
      );
    }

    return (
      <main className="min-h-screen bg-slate-50 px-4 py-10">
        <div className="mx-auto w-full max-w-3xl">
          <Card>
            <CardHeader>
              <CardTitle>Foglalás + fizetés</CardTitle>
              <CardDescription>
                {ticket.title} • {bookingSpace.name}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-6 lg:grid-cols-2">
                <div>
                  <BookingCalendar
                    space={bookingSpace}
                    onSelectSlot={(date, time) => {
                      setSelectedBookingDate(date);
                      setSelectedBookingStartTime(time);
                    }}
                  />

                  <div className="mt-4 rounded-lg border border-slate-200 bg-white p-4">
                    <div className="space-y-2 text-sm text-slate-700">
                      <div className="flex justify-between">
                        <span className="text-slate-600">Kiválasztott nap</span>
                        <span className="font-medium">
                          {selectedBookingDate
                            ? selectedBookingDate.toLocaleDateString("hu-HU")
                            : "-"}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-600">Kezdés</span>
                        <span className="font-medium">
                          {selectedBookingStartTime || "-"}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-600">Befejezés</span>
                        <span className="font-medium">{bookingEndTime || "-"}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div>
                  <div className="mb-4 rounded-lg border border-slate-200 bg-white p-4">
                    <div className="space-y-1 text-sm text-slate-600">
                      <div className="flex justify-between">
                        <span>Ár / óra</span>
                        <span className="font-medium">
                          {ticket.price.toLocaleString("hu-HU")} {ticket.currency}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>Időtartam</span>
                        <span className="font-medium">
                          {Number.isFinite(bookingDurationHours)
                            ? bookingDurationHours.toLocaleString("hu-HU")
                            : "-"} óra
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>Végösszeg</span>
                        <span className="font-semibold text-slate-900">
                          {bookingTotal.toLocaleString("hu-HU")} {ticket.currency}
                        </span>
                      </div>
                    </div>
                  </div>

                  <form
                    className="space-y-4"
                    onSubmit={bookingForm.handleSubmit(onSubmitBooking)}
                  >
                    <div className="space-y-2">
                      <Label htmlFor="booking-name">Név</Label>
                      <Input
                        id="booking-name"
                        type="text"
                        {...bookingForm.register("name")}
                      />
                      {bookingForm.formState.errors.name && (
                        <p className="text-sm text-red-600">
                          {bookingForm.formState.errors.name.message}
                        </p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="booking-email">Email</Label>
                      <Input
                        id="booking-email"
                        type="email"
                        {...bookingForm.register("email")}
                      />
                      {bookingForm.formState.errors.email && (
                        <p className="text-sm text-red-600">
                          {bookingForm.formState.errors.email.message}
                        </p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="slotCount">Hány slot?</Label>
                      <Input
                        id="slotCount"
                        type="number"
                        min={1}
                        max={24}
                        {...bookingForm.register("slotCount")}
                      />
                      <p className="text-xs text-slate-500">
                        1 slot = {bookingSpace.slotDurationMinutes} perc
                      </p>
                      {bookingForm.formState.errors.slotCount && (
                        <p className="text-sm text-red-600">
                          {bookingForm.formState.errors.slotCount.message}
                        </p>
                      )}
                    </div>

                    {error && (
                      <div className="rounded-md bg-red-50 p-3 text-sm text-red-600">
                        {error}
                      </div>
                    )}

                    <Button
                      type="submit"
                      className="w-full"
                      disabled={
                        isLoading ||
                        !selectedBookingDate ||
                        !selectedBookingStartTime
                      }
                    >
                      {isLoading ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Redirecting...
                        </>
                      ) : (
                        <>
                          Fizetés {bookingTotal.toLocaleString("hu-HU")} {ticket.currency}
                        </>
                      )}
                    </Button>

                    <Button asChild variant="outline" className="w-full">
                      <Link href="/">Mégsem</Link>
                    </Button>
                  </form>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10">
      <div className="mx-auto w-full max-w-md">
        <Card>
          <CardHeader>
            <CardTitle>Buy ticket</CardTitle>
            <CardDescription>{ticket.title}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="mb-6 space-y-1 text-sm text-slate-600">
              <div className="flex justify-between">
                <span>Unit price</span>
                <span className="font-medium">
                  {ticket.price.toLocaleString("hu-HU")} {ticket.currency}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Total</span>
                <span className="font-semibold">
                  {total.toLocaleString("hu-HU")} {ticket.currency}
                </span>
              </div>
            </div>

            <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
              <div className="space-y-2">
                <Label htmlFor="name">Név</Label>
                <Input id="name" type="text" {...form.register("name")} />
                {form.formState.errors.name && (
                  <p className="text-sm text-red-600">
                    {form.formState.errors.name.message}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" {...form.register("email")} />
                {form.formState.errors.email && (
                  <p className="text-sm text-red-600">
                    {form.formState.errors.email.message}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="quantity">Quantity</Label>
                <Input
                  id="quantity"
                  type="number"
                  min={1}
                  max={20}
                  {...form.register("quantity")}
                />
                {form.formState.errors.quantity && (
                  <p className="text-sm text-red-600">
                    {form.formState.errors.quantity.message}
                  </p>
                )}
              </div>

              {error && (
                <div className="rounded-md bg-red-50 p-3 text-sm text-red-600">
                  {error}
                </div>
              )}

              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Redirecting...
                  </>
                ) : (
                  <>Pay {total.toLocaleString("hu-HU")} {ticket.currency}</>
                )}
              </Button>

              <Button asChild variant="outline" className="w-full">
                <Link href="/">Cancel</Link>
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
