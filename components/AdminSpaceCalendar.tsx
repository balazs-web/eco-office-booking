"use client";

import { useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import timeGridPlugin from "@fullcalendar/timegrid";
import interactionPlugin from "@fullcalendar/interaction";
import { X, Plus, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Space, OpeningHours } from "@/lib/spaces";
import {
  Booking,
  BookingInput,
  fetchBookings,
  createBooking,
  updateBooking,
  deleteBooking,
} from "@/lib/bookings";

interface AdminSpaceCalendarProps {
  space: Space;
  customerSearch?: string;
}

const DAY_KEYS: (keyof OpeningHours)[] = [
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
];

function getBusinessHours(openingHours: OpeningHours) {
  const businessHours: {
    daysOfWeek: number[];
    startTime: string;
    endTime: string;
  }[] = [];

  DAY_KEYS.forEach((day, index) => {
    const hours = openingHours[day];
    if (!hours.closed) {
      businessHours.push({
        daysOfWeek: [index],
        startTime: hours.open,
        endTime: hours.close,
      });
    }
  });

  return businessHours;
}

function getTodayDateString() {
  const today = new Date();
  return today.toISOString().split("T")[0];
}

export function AdminSpaceCalendar({ space, customerSearch }: AdminSpaceCalendarProps) {
  const [showForm, setShowForm] = useState(false);
  const [editingBooking, setEditingBooking] = useState<Booking | null>(null);
  const [activePanel, setActivePanel] = useState<"calendar" | "list">("calendar");
  const [listFrom, setListFrom] = useState<string>("");
  const [listTo, setListTo] = useState<string>("");
  const [formData, setFormData] = useState({
    title: "",
    date: getTodayDateString(),
    startTime: "09:00",
    endTime: "10:00",
    customerName: "",
    notes: "",
  });

  const queryClient = useQueryClient();

  const normalizedCustomerSearch = useMemo(() => {
    const value = customerSearch ?? "";
    return value
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/\s+/g, " ")
      .trim();
  }, [customerSearch]);

  const searchModeEnabled = normalizedCustomerSearch.length > 0;

  const { data: spaceBookings = [] } = useQuery({
    queryKey: ["bookings", space.id],
    queryFn: () => fetchBookings(space.id),
    enabled: !searchModeEnabled,
  });

  const { data: allBookings = [] } = useQuery({
    queryKey: ["bookings"],
    queryFn: () => fetchBookings(),
    enabled: searchModeEnabled,
  });

  const bookings = useMemo(() => {
    const base = searchModeEnabled ? allBookings : spaceBookings;
    if (!searchModeEnabled) return base;

    return base.filter((booking) => {
      const name = booking.customerName ?? "";
      const normalizedName = name
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/\s+/g, " ")
        .trim();
      return normalizedName.includes(normalizedCustomerSearch);
    });
  }, [allBookings, normalizedCustomerSearch, searchModeEnabled, spaceBookings]);

  const resetForm = () => {
    setFormData({
      title: "",
      date: getTodayDateString(),
      startTime: "09:00",
      endTime: "10:00",
      customerName: "",
      notes: "",
    });
    setEditingBooking(null);
    setShowForm(false);
  };

  const createBookingMutation = useMutation({
    mutationFn: (input: BookingInput) => createBooking(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bookings", space.id] });
      queryClient.invalidateQueries({ queryKey: ["bookings"] });
      resetForm();
    },
    onError: (error) => {
      console.error("Booking error:", error);
      alert("Hiba történt a foglalás mentésekor.");
    },
  });

  const updateBookingMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<BookingInput> }) =>
      updateBooking(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bookings", space.id] });
      queryClient.invalidateQueries({ queryKey: ["bookings"] });
      resetForm();
    },
    onError: (error) => {
      console.error("Update error:", error);
      alert("Hiba történt a foglalás módosításakor.");
    },
  });

  const deleteBookingMutation = useMutation({
    mutationFn: (id: string) => deleteBooking(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bookings", space.id] });
      queryClient.invalidateQueries({ queryKey: ["bookings"] });
    },
  });

  const handleEditBooking = (booking: Booking) => {
    setEditingBooking(booking);
    setFormData({
      title: booking.title,
      date: booking.date, // Already in YYYY-MM-DD format
      startTime: booking.startTime,
      endTime: booking.endTime,
      customerName: booking.customerName || "",
      notes: booking.notes || "",
    });
    setShowForm(true);
  };

  const handleDeleteBooking = (id: string) => {
    if (confirm("Törlöd ezt a foglalást?")) {
      deleteBookingMutation.mutate(id);
    }
  };

  const calendarEvents = bookings.map((booking) => {
    // Parse YYYY-MM-DD string to date parts
    const [year, month, day] = booking.date.split("-").map(Number);
    const [startH, startM] = booking.startTime.split(":").map(Number);
    const [endH, endM] = booking.endTime.split(":").map(Number);

    const start = new Date(year, month - 1, day, startH, startM, 0);
    const end = new Date(year, month - 1, day, endH, endM, 0);

    return {
      id: booking.id,
      title: booking.title,
      start,
      end,
      backgroundColor: booking.source === "checkout" ? "#0ea5e9" : "#10b981",
      borderColor: booking.source === "checkout" ? "#0284c7" : "#059669",
      extendedProps: {
        customerName: booking.customerName,
        spaceName: booking.spaceName,
        notes: booking.notes,
        source: booking.source,
      },
    };
  });

  const businessHours = getBusinessHours(space.openingHours);
  const resolvedBusinessHours = searchModeEnabled ? undefined : businessHours;

  const handleEventClick = (clickInfo: { event: { id: string } }) => {
    if (confirm("Törlöd ezt a foglalást?")) {
      deleteBookingMutation.mutate(clickInfo.event.id);
    }
  };

  const handleSubmitBooking = () => {
    if (!formData.title || !formData.date || !formData.startTime || !formData.endTime) {
      return;
    }

    const resolvedSpaceId = editingBooking ? editingBooking.spaceId : space.id;
    const resolvedSpaceName = editingBooking ? editingBooking.spaceName : space.name;

    const bookingData: BookingInput = {
      spaceId: resolvedSpaceId,
      spaceName: resolvedSpaceName, // Store space name for easier data reading
      date: formData.date, // Already in YYYY-MM-DD format
      startTime: formData.startTime,
      endTime: formData.endTime,
      title: formData.title,
      source: "admin",
      status: "confirmed",
    };

    // Only add optional fields if they have values (Firebase doesn't accept undefined)
    if (formData.customerName) {
      bookingData.customerName = formData.customerName;
    }
    if (formData.notes) {
      bookingData.notes = formData.notes;
    }

    if (editingBooking) {
      // Update existing booking
      updateBookingMutation.mutate({ id: editingBooking.id, data: bookingData });
    } else {
      // Create new booking
      createBookingMutation.mutate(bookingData);
    }
  };

  // Sort bookings by date and time (already sorted from fetch, but ensure consistency)
  const sortedBookings = useMemo(() => {
    return [...bookings].sort((a, b) => {
      if (a.date !== b.date) return a.date.localeCompare(b.date);
      return a.startTime.localeCompare(b.startTime);
    });
  }, [bookings]);

  const filteredBookings = useMemo(() => {
    if (!listFrom && !listTo) return sortedBookings;

    return sortedBookings.filter((booking) => {
      if (listFrom && booking.date < listFrom) return false;
      if (listTo && booking.date > listTo) return false;
      return true;
    });
  }, [listFrom, listTo, sortedBookings]);

  return (
    <div className="space-y-4">
      {/* Add Booking Button & Form */}
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-medium text-slate-700">Foglalások</h4>
        <div className="flex items-center gap-2">
          <div className="flex rounded-lg border border-slate-200 bg-white p-1">
            <button
              type="button"
              onClick={() => setActivePanel("calendar")}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                activePanel === "calendar"
                  ? "bg-emerald-600 text-white"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              Naptár
            </button>
            <button
              type="button"
              onClick={() => setActivePanel("list")}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                activePanel === "list"
                  ? "bg-emerald-600 text-white"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              Lista
            </button>
          </div>

          <Button
            size="sm"
            variant={showForm ? "outline" : "default"}
            onClick={() => setShowForm(!showForm)}
            className="gap-1"
          >
            {showForm ? (
              <>
                <X className="h-3 w-3" />
                Bezár
              </>
            ) : (
              <>
                <Plus className="h-3 w-3" />
                Új foglalás
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Add/Edit Booking Form */}
      {showForm && (
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
          <div className="mb-3 flex items-center justify-between">
            <h5 className="text-sm font-medium text-slate-700">
              {editingBooking ? "Foglalás szerkesztése" : "Új foglalás"}
            </h5>
            {editingBooking && (
              <button
                onClick={resetForm}
                className="text-xs text-slate-500 hover:text-slate-700"
              >
                Mégsem
              </button>
            )}
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-600">
                Megnevezés *
              </label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) =>
                  setFormData({ ...formData, title: e.target.value })
                }
                placeholder="pl. Meeting, Workshop, Esemény"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/20"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">
                Dátum *
              </label>
              <input
                type="date"
                value={formData.date}
                onChange={(e) =>
                  setFormData({ ...formData, date: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/20"
              />
            </div>

            <div className="flex gap-2">
              <div className="flex-1">
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Kezdés *
                </label>
                <input
                  type="time"
                  value={formData.startTime}
                  onChange={(e) =>
                    setFormData({ ...formData, startTime: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/20"
                />
              </div>
              <div className="flex-1">
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Befejezés *
                </label>
                <input
                  type="time"
                  value={formData.endTime}
                  onChange={(e) =>
                    setFormData({ ...formData, endTime: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/20"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">
                Ügyfél neve
              </label>
              <input
                type="text"
                value={formData.customerName}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    customerName: e.target.value,
                  })
                }
                placeholder="Opcionális"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/20"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">
                Megjegyzés
              </label>
              <input
                type="text"
                value={formData.notes}
                onChange={(e) =>
                  setFormData({ ...formData, notes: e.target.value })
                }
                placeholder="Opcionális"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/20"
              />
            </div>

            <div className="sm:col-span-2">
              <Button
                onClick={handleSubmitBooking}
                disabled={
                  !formData.title ||
                  !formData.date ||
                  !formData.startTime ||
                  !formData.endTime ||
                  createBookingMutation.isPending ||
                  updateBookingMutation.isPending
                }
                className="w-full"
              >
                {createBookingMutation.isPending || updateBookingMutation.isPending
                  ? "Mentés..."
                  : editingBooking
                  ? "Módosítás mentése"
                  : "Foglalás mentése"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {activePanel === "list" ? (
        <div className="space-y-3">
          <div className="flex flex-col gap-2 rounded-lg border border-slate-200 bg-white p-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h5 className="text-sm font-semibold text-slate-900">Foglalások listája</h5>
              <p className="text-xs text-slate-500">
                Szűrés dátum alapján (from-to).
              </p>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="flex items-center gap-2">
                <label className="text-xs font-medium text-slate-600">From</label>
                <input
                  type="date"
                  value={listFrom}
                  onChange={(e) => setListFrom(e.target.value)}
                  className="h-9 rounded-md border border-slate-200 bg-white px-2 text-sm"
                />
              </div>
              <div className="flex items-center gap-2">
                <label className="text-xs font-medium text-slate-600">To</label>
                <input
                  type="date"
                  value={listTo}
                  onChange={(e) => setListTo(e.target.value)}
                  className="h-9 rounded-md border border-slate-200 bg-white px-2 text-sm"
                />
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  setListFrom("");
                  setListTo("");
                }}
              >
                Reset
              </Button>
            </div>
          </div>

          {filteredBookings.length > 0 ? (
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
              <div className="grid grid-cols-[120px,120px,1fr,120px] gap-3 border-b border-slate-100 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-600">
                <div>Dátum</div>
                <div>Idő</div>
                <div>Megnevezés</div>
                <div className="text-right">Műveletek</div>
              </div>
              <div className="max-h-[360px] overflow-y-auto">
                {filteredBookings.map((booking) => (
                  <div
                    key={booking.id}
                    className="grid grid-cols-[120px,140px,1fr,120px] gap-3 border-b border-slate-100 px-4 py-4 text-base last:border-b-0"
                  >
                    <div className="text-slate-700">
                      {(() => {
                        const [y, m, d] = booking.date.split("-").map(Number);
                        return new Date(y, m - 1, d).toLocaleDateString("hu-HU", {
                          year: "numeric",
                          month: "short",
                          day: "2-digit",
                        });
                      })()}
                    </div>
                    <div className="text-slate-700">
                      {booking.startTime}–{booking.endTime}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-start gap-3">
                        <span
                          className={`mt-2 h-3 w-3 rounded-full ${
                            booking.source === "checkout" ? "bg-sky-500" : "bg-emerald-500"
                          }`}
                        />
                        <div className="min-w-0">
                          <div className="truncate text-lg font-semibold leading-tight text-slate-900">
                            {booking.customerName ? booking.customerName : "(No customer name)"}
                          </div>
                          <div className="mt-0.5 truncate text-sm text-slate-600">
                            {searchModeEnabled ? `${booking.spaceName} • ` : ""}
                            {booking.title}
                            {booking.notes ? ` • ${booking.notes}` : ""}
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => handleEditBooking(booking)}
                        className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                        title="Szerkesztés"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteBooking(booking.id)}
                        className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                        title="Törlés"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-6 text-center">
              <p className="text-sm text-slate-500">Nincs foglalás ebben az időszakban.</p>
            </div>
          )}
        </div>
      ) : (
        <div className="fc-custom">
          <FullCalendar
            plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
            initialView="timeGridWeek"
            headerToolbar={{
              left: "prev,next today",
              center: "title",
              right: "dayGridMonth,timeGridWeek,timeGridDay",
            }}
            locale="hu"
            firstDay={1}
            slotMinTime="06:00:00"
            slotMaxTime="22:00:00"
            slotDuration="00:30:00"
            slotLabelInterval="01:00:00"
            slotLabelFormat={{
              hour: "2-digit",
              minute: "2-digit",
              hour12: false,
            }}
            eventTimeFormat={{
              hour: "2-digit",
              minute: "2-digit",
              hour12: false,
            }}
            allDaySlot={false}
            selectable={false}
            eventClick={handleEventClick}
            events={calendarEvents}
            businessHours={resolvedBusinessHours}
            height="auto"
            aspectRatio={1.5}
            buttonText={{
              today: "Ma",
              month: "Hónap",
              week: "Hét",
              day: "Nap",
            }}
            nowIndicator={true}
            eventContent={(eventInfo) => (
              <div className="overflow-hidden p-1">
                <div className="truncate text-[11px] font-semibold leading-tight">
                  {eventInfo.event.extendedProps.customerName
                    ? eventInfo.event.extendedProps.customerName
                    : "(No customer name)"}
                </div>
                <div className="truncate text-[10px] opacity-80">
                  {searchModeEnabled && eventInfo.event.extendedProps.spaceName
                    ? `${eventInfo.event.extendedProps.spaceName} • ${eventInfo.event.title}`
                    : eventInfo.event.title}
                </div>
              </div>
            )}
          />
        </div>
      )}

      <style jsx global>{`
        .fc-custom .fc {
          font-family: inherit;
        }
        .fc-custom .fc-toolbar-title {
          font-size: 1.05rem !important;
          font-weight: 600;
        }
        .fc-custom .fc-button {
          padding: 0.375rem 0.75rem !important;
          font-size: 0.8rem !important;
          font-weight: 500 !important;
          border-radius: 0.5rem !important;
        }
        .fc-custom .fc-button-primary {
          background-color: #f1f5f9 !important;
          border-color: #e2e8f0 !important;
          color: #475569 !important;
        }
        .fc-custom .fc-button-primary:hover {
          background-color: #e2e8f0 !important;
        }
        .fc-custom .fc-button-primary:not(:disabled).fc-button-active {
          background-color: #10b981 !important;
          border-color: #10b981 !important;
          color: white !important;
        }
        .fc-custom .fc-col-header-cell {
          padding: 0.5rem 0;
          font-size: 0.8rem;
          font-weight: 500;
          color: #64748b;
        }
        .fc-custom .fc-timegrid-slot {
          height: 2rem !important;
        }
        .fc-custom .fc-timegrid-slot-label {
          font-size: 0.8rem;
          color: #94a3b8;
        }
        .fc-custom .fc-event-title,
        .fc-custom .fc-event-time {
          font-size: 0.8rem;
        }
        .fc-custom .fc-event {
          border-radius: 0.375rem !important;
          border-width: 0 !important;
          border-left-width: 3px !important;
        }
        .fc-custom .fc-non-business {
          background-color: #f8fafc !important;
        }
        .fc-custom .fc-highlight {
          background-color: rgba(16, 185, 129, 0.15) !important;
        }
        .fc-custom .fc-daygrid-day-number {
          font-size: 0.95rem;
          padding: 0.5rem;
        }
        .fc-custom .fc-scrollgrid {
          border-radius: 0.5rem;
          overflow: hidden;
        }
      `}</style>
    </div>
  );
}
