"use client";

import { useQuery } from "@tanstack/react-query";
import { fetchTickets } from "@/lib/tickets";

export default function PublicTicketsPage() {
  const { data: tickets, isLoading } = useQuery({
    queryKey: ["tickets", { includeInactive: false }],
    queryFn: () => fetchTickets(false),
  });

  return (
    <main className="flex min-h-screen flex-col items-center bg-slate-50 px-4 py-10">
      <div className="w-full max-w-4xl">
        <header className="mb-8 border-b border-slate-200 pb-4">
          <h1 className="text-2xl font-semibold text-slate-900">
            Eco Office tickets
          </h1>
          <p className="text-sm text-slate-500">
            Choose from our available passes and services.
          </p>
        </header>

        {isLoading ? (
          <p className="text-sm text-slate-500">Loading tickets...</p>
        ) : !tickets || tickets.length === 0 ? (
          <p className="text-sm text-slate-500">
            No active tickets are available right now.
          </p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {tickets.map((ticket) => (
              <article
                key={ticket.id}
                className="flex flex-col justify-between rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200"
              >
                <div>
                  <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-400">
                    {ticket.sectionTitle}
                  </p>
                  <h2 className="mb-1 text-lg font-semibold text-slate-900">
                    {ticket.title}
                  </h2>
                  <div className="mb-3 flex items-center gap-2">
                    <div
                      className={`inline-flex rounded-full bg-${ticket.color}-100 px-3 py-1 text-xs font-medium text-${ticket.color}-800`}
                    >
                      {ticket.currency} {ticket.price.toLocaleString("hu-HU")} {ticket.unitLabel}
                    </div>
                    {ticket.ribbonText && (
                      <span className="inline-flex rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-rose-700">
                        {ticket.ribbonText}
                      </span>
                    )}
                  </div>
                  {/* Features will be laid out nicely later; for now we just indicate booking requirement. */}
                  {ticket.bookingRequired && (
                    <p className="text-xs text-slate-500">Előzetes foglalás szükséges.</p>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
