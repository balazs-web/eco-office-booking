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

  const quantity = Number(form.watch("quantity"));
  const total = ticket ? ticket.price * (Number.isFinite(quantity) ? quantity : 1) : 0;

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
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle>Booking required</CardTitle>
            <CardDescription>
              This ticket requires booking and can’t be purchased directly.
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
