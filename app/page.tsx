"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { fetchTickets, Ticket } from "@/lib/tickets";
import { fetchSections } from "@/lib/sections";
import { fetchSpaces, Space } from "@/lib/spaces";
import { Check, X, CalendarClock, Sparkles, ShoppingCart, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AvailabilityModal } from "@/components/AvailabilityModal";

const COLOR_STYLES: Record<
  string,
  {
    gradient: string;
    accent: string;
    accentLight: string;
    iconBg: string;
    ribbon: string;
    ring: string;
  }
> = {
  emerald: {
    gradient: "from-emerald-500 to-teal-600",
    accent: "text-emerald-600",
    accentLight: "text-emerald-500",
    iconBg: "bg-emerald-100 text-emerald-600",
    ribbon: "from-emerald-500 to-emerald-600",
    ring: "ring-emerald-500/20",
  },
  sky: {
    gradient: "from-sky-500 to-blue-600",
    accent: "text-sky-600",
    accentLight: "text-sky-500",
    iconBg: "bg-sky-100 text-sky-600",
    ribbon: "from-sky-500 to-sky-600",
    ring: "ring-sky-500/20",
  },
  amber: {
    gradient: "from-amber-500 to-orange-600",
    accent: "text-amber-600",
    accentLight: "text-amber-500",
    iconBg: "bg-amber-100 text-amber-600",
    ribbon: "from-amber-500 to-amber-600",
    ring: "ring-amber-500/20",
  },
  rose: {
    gradient: "from-rose-500 to-pink-600",
    accent: "text-rose-600",
    accentLight: "text-rose-500",
    iconBg: "bg-rose-100 text-rose-600",
    ribbon: "from-rose-500 to-rose-600",
    ring: "ring-rose-500/20",
  },
  slate: {
    gradient: "from-slate-600 to-slate-800",
    accent: "text-slate-600",
    accentLight: "text-slate-500",
    iconBg: "bg-slate-100 text-slate-600",
    ribbon: "from-slate-600 to-slate-700",
    ring: "ring-slate-500/20",
  },
  default: {
    gradient: "from-emerald-500 to-teal-600",
    accent: "text-emerald-600",
    accentLight: "text-emerald-500",
    iconBg: "bg-emerald-100 text-emerald-600",
    ribbon: "from-emerald-500 to-emerald-600",
    ring: "ring-slate-200",
  },
};

export default function Home() {
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  const [selectedSpace, setSelectedSpace] = useState<Space | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const { data: sections } = useQuery({
    queryKey: ["sections"],
    queryFn: fetchSections,
  });

  const { data: tickets, isLoading } = useQuery({
    queryKey: ["tickets", { includeInactive: false }],
    queryFn: () => fetchTickets(false),
  });

  const { data: spaces } = useQuery({
    queryKey: ["spaces"],
    queryFn: fetchSpaces,
  });

  const handleAvailabilityClick = (ticket: Ticket) => {
    if (ticket.spaceId && spaces) {
      const space = spaces.find((s) => s.id === ticket.spaceId);
      if (space) {
        setSelectedTicket(ticket);
        setSelectedSpace(space);
        setIsModalOpen(true);
      }
    }
  };

  return (
    <main className="relative min-h-screen overflow-hidden bg-gradient-to-br from-slate-50 via-white to-slate-100">
      {/* Background decoration */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -right-40 -top-40 h-96 w-96 rounded-full bg-gradient-to-br from-emerald-200/40 to-teal-200/40 blur-3xl" />
        <div className="absolute -bottom-40 -left-40 h-96 w-96 rounded-full bg-gradient-to-br from-sky-200/40 to-blue-200/40 blur-3xl" />
      </div>

      <div className="relative z-10 mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
        <header className="mb-12 text-center">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-emerald-100 px-4 py-1.5 text-sm font-medium text-emerald-700">
            <Sparkles className="h-4 w-4" />
            Coworking & Meeting Room
          </div>
          <h1 className="mb-3 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
            Eco Office
          </h1>
          <p className="mx-auto max-w-2xl text-lg text-slate-600">
            Válaszd ki a neked megfelelő jegyet vagy bérletet.
          </p>
        </header>

        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-emerald-200 border-t-emerald-600" />
            <p className="mt-4 text-sm text-slate-500">Jegyek betöltése...</p>
          </div>
        ) : !tickets || tickets.length === 0 ? (
          <div className="rounded-2xl bg-white/60 p-12 text-center shadow-sm backdrop-blur-sm">
            <p className="text-slate-500">Jelenleg nincs elérhető jegy.</p>
          </div>
        ) : (
          <div className="space-y-16">
            {(() => {
              // Group tickets by section
              const ticketsBySection = tickets.reduce<Record<string, typeof tickets>>((acc, t) => {
                const key = t.sectionTitle || "";
                if (!acc[key]) acc[key] = [];
                acc[key].push(t);
                return acc;
              }, {});

              // Sort tickets within each section by sortOrder
              Object.keys(ticketsBySection).forEach((key) => {
                ticketsBySection[key].sort((a, b) => a.sortOrder - b.sortOrder);
              });

              // Get ordered section names from sections collection
              const orderedSectionNames = sections
                ?.slice()
                .sort((a, b) => a.sortOrder - b.sortOrder)
                .map((s) => s.name) ?? [];

              // Add any sections that exist in tickets but not in sections collection
              const allSectionNames = Object.keys(ticketsBySection);
              const missingSections = allSectionNames.filter(
                (name) => name && !orderedSectionNames.includes(name)
              );
              const finalOrder = [...orderedSectionNames, ...missingSections];

              return finalOrder
                .filter((name) => ticketsBySection[name])
                .map((sectionTitle) => {
                  const sectionTickets = ticketsBySection[sectionTitle];
                  const sectionData = sections?.find((s) => s.name === sectionTitle);
                  const columns = sectionData?.columns ?? 3;

                  const gridClasses = {
                    2: "grid-cols-1 sm:grid-cols-2 gap-8 max-w-2xl",
                    3: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 max-w-4xl",
                    4: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 max-w-5xl",
                  };

                  return (
                    <section key={sectionTitle || "default"}>
                      {sectionTitle && (
                        <div className="mb-8 flex items-center gap-4">
                          <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">
                            {sectionTitle}
                          </h2>
                          <div className="h-px flex-1 bg-gradient-to-r from-slate-200 to-transparent" />
                        </div>
                      )}
                      <div className={`mx-auto grid ${gridClasses[columns]}`}>
                  {sectionTickets.map((ticket) => {
                    const color =
                      COLOR_STYLES[ticket.color] ?? COLOR_STYLES.default;
                    const hasRibbon = !!ticket.ribbonText;

                    return (
                      <article
                        key={ticket.id}
                        className={`group relative flex flex-col overflow-hidden rounded-3xl bg-white shadow-lg shadow-slate-200/50 ring-1 ring-slate-200/60 transition-all duration-300 hover:-translate-y-2 hover:shadow-xl hover:shadow-slate-300/50 hover:ring-2 ${hasRibbon ? color.ring : "hover:ring-slate-300"}`}
                      >
                        {/* Ribbon badge */}
                        {hasRibbon && (
                          <div
                            className={`absolute -right-8 top-4 z-20 rotate-45 bg-gradient-to-r ${color.ribbon} px-10 py-1 text-[10px] font-bold uppercase tracking-wider text-white shadow-md`}
                          >
                            {ticket.ribbonText}
                          </div>
                        )}

                        {/* Gradient header */}
                        <div
                          className={`relative bg-gradient-to-r ${color.gradient} px-6 pb-8 pt-6`}
                        >
                          <div className="absolute inset-0 bg-[url('/grid.svg')] opacity-10" />
                          <div className="relative">
                            <h3 className="text-lg font-bold text-white">
                              {ticket.title}
                            </h3>
                            <div className="mt-4">
                              <div className="flex items-baseline gap-1">
                                <span className="text-4xl font-extrabold tracking-tight text-white">
                                  {ticket.price.toLocaleString("hu-HU")}
                                </span>
                                <span className="ml-1 text-lg font-medium text-white/80">
                                  {ticket.currency}
                                </span>
                              </div>
                              {ticket.unitLabel && (
                                <p className="mt-1 text-sm text-white/70">
                                  {ticket.unitLabel}
                                </p>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Card body */}
                        <div className="flex flex-1 flex-col justify-between p-6">
                          <div className="space-y-3">
                            {ticket.featuresIncluded?.length ? (
                              <ul className="space-y-2.5">
                                {ticket.featuresIncluded.map((f) => (
                                  <li
                                    key={f}
                                    className="flex items-start gap-3 text-sm text-slate-700"
                                  >
                                    <span
                                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${color.iconBg}`}
                                    >
                                      <Check className="h-3 w-3" strokeWidth={3} />
                                    </span>
                                    {f}
                                  </li>
                                ))}
                              </ul>
                            ) : null}

                            {ticket.featuresExcluded?.length ? (
                              <ul className="space-y-2 border-t border-slate-100 pt-3">
                                {ticket.featuresExcluded.map((f) => (
                                  <li
                                    key={f}
                                    className="flex items-start gap-3 text-sm text-slate-400"
                                  >
                                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                                      <X className="h-3 w-3" strokeWidth={3} />
                                    </span>
                                    <span className="line-through">{f}</span>
                                  </li>
                                ))}
                              </ul>
                            ) : null}
                          </div>

                          {/* Action buttons */}
                          <div className="mt-6 flex flex-col gap-2">
                            {ticket.bookingRequired && ticket.spaceId && (
                              <Button
                                variant="outline"
                                className="w-full gap-2 border-slate-200 text-slate-700 hover:bg-slate-50"
                                onClick={() => handleAvailabilityClick(ticket)}
                              >
                                <Calendar className="h-4 w-4" />
                                Elérhetőség
                              </Button>
                            )}
                            <Button
                              className={`w-full gap-2 bg-gradient-to-r ${color.gradient} text-white shadow-md transition-all hover:shadow-lg hover:brightness-110`}
                              asChild={!ticket.bookingRequired}
                            >
                              {ticket.bookingRequired ? (
                                <>
                                  <ShoppingCart className="h-4 w-4" />
                                  Kosárba
                                </>
                              ) : (
                                <Link href={`/payment/buy/${ticket.id}`} className="flex w-full items-center justify-center gap-2">
                                  <ShoppingCart className="h-4 w-4" />
                                  Kosárba
                                </Link>
                              )}
                            </Button>
                          </div>
                        </div>

                        {/* Bottom accent line */}
                        <div
                          className={`h-1 w-full bg-gradient-to-r ${color.gradient} opacity-0 transition-opacity duration-300 group-hover:opacity-100`}
                        />
                      </article>
                    );
                  })}
                      </div>
                    </section>
                  );
                });
            })()}
          </div>
        )}
      </div>

      {/* Availability Modal */}
      {selectedSpace && (
        <AvailabilityModal
          space={selectedSpace}
          ticketTitle={selectedTicket?.title}
          isOpen={isModalOpen}
          onClose={() => {
            setIsModalOpen(false);
            setSelectedTicket(null);
            setSelectedSpace(null);
          }}
          onSelectSlot={(date, time) => {
            console.log("Selected slot:", date, time);
            // TODO: Handle slot selection for checkout
          }}
        />
      )}
    </main>
  );
}
