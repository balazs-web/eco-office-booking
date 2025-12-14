"use client";

import { useAuth } from "@/components/AuthProvider";
import Link from "next/link";
import { Calendar, CreditCard, Ticket } from "lucide-react";

export default function NovaPage() {
  const { user } = useAuth();

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-semibold text-slate-900">EcoOffice Admin</h1>
        <p className="mt-1 text-sm text-slate-600">
          Welcome, {user?.displayName ?? user?.email}
        </p>
        <p className="mt-3 text-sm text-slate-500">
          Use the left menu to navigate, or jump into a module below.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Link
          href="/nova/bookings"
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-colors hover:bg-slate-50"
        >
          <div className="flex items-center gap-2 text-slate-900">
            <Calendar className="h-5 w-5 text-emerald-600" />
            <p className="text-base font-semibold">Bookings</p>
          </div>
          <p className="mt-2 text-sm text-slate-500">
            Manage spaces, calendars, and bookings.
          </p>
        </Link>

        <Link
          href="/nova/tickets"
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-colors hover:bg-slate-50"
        >
          <div className="flex items-center gap-2 text-slate-900">
            <Ticket className="h-5 w-5 text-emerald-600" />
            <p className="text-base font-semibold">Tickets</p>
          </div>
          <p className="mt-2 text-sm text-slate-500">
            Manage ticket types and booking requirements.
          </p>
        </Link>

        <Link
          href="/nova/purchases"
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-colors hover:bg-slate-50"
        >
          <div className="flex items-center gap-2 text-slate-900">
            <CreditCard className="h-5 w-5 text-emerald-600" />
            <p className="text-base font-semibold">Purchases</p>
          </div>
          <p className="mt-2 text-sm text-slate-500">
            Review purchases and payments.
          </p>
        </Link>
      </div>
    </div>
  );
}
