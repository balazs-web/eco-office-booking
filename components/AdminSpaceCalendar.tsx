"use client";

import { useState } from "react";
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

function formatDateString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function AdminSpaceCalendar({ space }: AdminSpaceCalendarProps) {
  const [showForm, setShowForm] = useState(false);
  const [editingBooking, setEditingBooking] = useState<Booking | null>(null);
  const [formData, setFormData] = useState({
    title: "",
    date: getTodayDateString(),
    startTime: "09:00",
    endTime: "10:00",
    customerName: "",
    notes: "",
  });

  const queryClient = useQueryClient();

  const { data: bookings = [] } = useQuery({
    queryKey: ["bookings", space.id],
    queryFn: () => fetchBookings(space.id),
  });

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
        notes: booking.notes,
        source: booking.source,
      },
    };
  });

  const businessHours = getBusinessHours(space.openingHours);

  const handleEventClick = (clickInfo: { event: { id: string } }) => {
    if (confirm("Törlöd ezt a foglalást?")) {
      deleteBookingMutation.mutate(clickInfo.event.id);
    }
  };

  const handleSubmitBooking = () => {
    if (!formData.title || !formData.date || !formData.startTime || !formData.endTime) {
      return;
    }

    const bookingData: BookingInput = {
      spaceId: space.id,
      spaceName: space.name, // Store space name for easier data reading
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
  const sortedBookings = [...bookings].sort((a, b) => {
    if (a.date !== b.date) return a.date.localeCompare(b.date);
    return a.startTime.localeCompare(b.startTime);
  });

  return (
    <div className="space-y-4">
      {/* Add Booking Button & Form */}
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-medium text-slate-700">Foglalások</h4>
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

      {/* Bookings List */}
      {sortedBookings.length > 0 && (
        <div className="space-y-2">
          <h5 className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Foglalások listája
          </h5>
          <div className="max-h-48 space-y-1 overflow-y-auto">
            {sortedBookings.map((booking) => (
              <div
                key={booking.id}
                className="flex items-center justify-between rounded-lg bg-white px-3 py-2 text-sm shadow-sm"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span
                      className={`h-2 w-2 rounded-full ${
                        booking.source === "checkout" ? "bg-sky-500" : "bg-emerald-500"
                      }`}
                    />
                    <span className="font-medium text-slate-900 truncate">
                      {booking.title}
                    </span>
                  </div>
                  <div className="mt-0.5 text-xs text-slate-500">
                    {(() => {
                      const [y, m, d] = booking.date.split("-").map(Number);
                      return new Date(y, m - 1, d).toLocaleDateString("hu-HU", {
                        month: "short",
                        day: "numeric",
                      });
                    })()}{" "}
                    • {booking.startTime}–{booking.endTime}
                    {booking.customerName && ` • ${booking.customerName}`}
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => handleEditBooking(booking)}
                    className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                    title="Szerkesztés"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => handleDeleteBooking(booking.id)}
                    className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                    title="Törlés"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* FullCalendar - View Only */}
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
          businessHours={businessHours}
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
              <div className="truncate text-xs font-medium">
                {eventInfo.event.title}
              </div>
              {eventInfo.event.extendedProps.customerName && (
                <div className="truncate text-[10px] opacity-80">
                  {eventInfo.event.extendedProps.customerName}
                </div>
              )}
            </div>
          )}
        />
      </div>

      <style jsx global>{`
        .fc-custom .fc {
          font-family: inherit;
        }
        .fc-custom .fc-toolbar-title {
          font-size: 1rem !important;
          font-weight: 600;
        }
        .fc-custom .fc-button {
          padding: 0.375rem 0.75rem !important;
          font-size: 0.75rem !important;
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
          font-size: 0.75rem;
          font-weight: 500;
          color: #64748b;
        }
        .fc-custom .fc-timegrid-slot {
          height: 2rem !important;
        }
        .fc-custom .fc-timegrid-slot-label {
          font-size: 0.7rem;
          color: #94a3b8;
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
          font-size: 0.875rem;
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
