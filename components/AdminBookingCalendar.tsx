"use client";

import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { hu } from "date-fns/locale";
import { Plus, X, Clock, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Space, OpeningHours } from "@/lib/spaces";
import {
  BookingInput,
  fetchBookings,
  createBooking,
  deleteBooking,
} from "@/lib/bookings";

interface AdminBookingCalendarProps {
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

function generateTimeSlots(
  openTime: string,
  closeTime: string,
  slotDuration: number
): string[] {
  const slots: string[] = [];
  const [openHour, openMin] = openTime.split(":").map(Number);
  const [closeHour, closeMin] = closeTime.split(":").map(Number);

  let currentMinutes = openHour * 60 + openMin;
  const endMinutes = closeHour * 60 + closeMin;

  while (currentMinutes + slotDuration <= endMinutes) {
    const hours = Math.floor(currentMinutes / 60);
    const mins = currentMinutes % 60;
    slots.push(
      `${hours.toString().padStart(2, "0")}:${mins.toString().padStart(2, "0")}`
    );
    currentMinutes += slotDuration;
  }

  return slots;
}

function addMinutesToTime(time: string, minutes: number): string {
  const [h, m] = time.split(":").map(Number);
  const totalMinutes = h * 60 + m + minutes;
  const newHours = Math.floor(totalMinutes / 60);
  const newMins = totalMinutes % 60;
  return `${newHours.toString().padStart(2, "0")}:${newMins.toString().padStart(2, "0")}`;
}

export function AdminBookingCalendar({ space }: AdminBookingCalendarProps) {
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newBooking, setNewBooking] = useState({
    title: "",
    startTime: "",
    customerName: "",
    notes: "",
  });

  const queryClient = useQueryClient();

  const { data: bookings = [] } = useQuery({
    queryKey: ["bookings", space.id],
    queryFn: () => fetchBookings(space.id),
  });

  const createBookingMutation = useMutation({
    mutationFn: (input: BookingInput) => createBooking(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bookings", space.id] });
      setShowAddForm(false);
      setNewBooking({ title: "", startTime: "", customerName: "", notes: "" });
    },
  });

  const deleteBookingMutation = useMutation({
    mutationFn: (id: string) => deleteBooking(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bookings", space.id] });
    },
  });

  const getBookingsForDate = (date: Date) => {
    return bookings.filter((b) => {
      const bookingDate = new Date(b.date);
      return (
        bookingDate.getFullYear() === date.getFullYear() &&
        bookingDate.getMonth() === date.getMonth() &&
        bookingDate.getDate() === date.getDate()
      );
    });
  };

  const selectedDayKey = selectedDate ? DAY_KEYS[selectedDate.getDay()] : null;
  const selectedDayHours = selectedDayKey
    ? space.openingHours[selectedDayKey]
    : null;

  const timeSlots = useMemo(() => {
    if (!selectedDayHours || selectedDayHours.closed) return [];
    return generateTimeSlots(
      selectedDayHours.open,
      selectedDayHours.close,
      space.slotDurationMinutes
    );
  }, [selectedDayHours, space.slotDurationMinutes]);

  const selectedDateBookings = selectedDate
    ? getBookingsForDate(selectedDate)
    : [];

  const handleAddBooking = () => {
    if (!selectedDate || !newBooking.title || !newBooking.startTime) return;

    const endTime = addMinutesToTime(
      newBooking.startTime,
      space.slotDurationMinutes
    );

    const dateString = selectedDate.toISOString().split("T")[0];

    createBookingMutation.mutate({
      spaceId: space.id,
      spaceName: space.name,
      date: dateString,
      startTime: newBooking.startTime,
      endTime,
      title: newBooking.title,
      customerName: newBooking.customerName || undefined,
      notes: newBooking.notes || undefined,
      source: "admin",
      status: "confirmed",
    });
  };

  const isSlotBooked = (time: string) => {
    return selectedDateBookings.some((b) => b.startTime === time);
  };

  const hasBookingsOnDate = (date: Date) => {
    return getBookingsForDate(date).length > 0;
  };

  return (
    <div className="space-y-4">
      <Calendar
        mode="single"
        selected={selectedDate}
        onSelect={(date) => {
          setSelectedDate(date);
          setShowAddForm(false);
        }}
        locale={hu}
        modifiers={{
          hasBookings: (date) => hasBookingsOnDate(date),
        }}
        modifiersClassNames={{
          hasBookings: "ring-2 ring-emerald-500 ring-offset-1",
        }}
        className="rounded-md border"
      />

      {/* Selected Date Details */}
      {selectedDate && (
        <div className="rounded-xl border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <h4 className="font-semibold text-slate-900">
              {selectedDate.toLocaleDateString("hu-HU", {
                weekday: "long",
                month: "long",
                day: "numeric",
              })}
            </h4>
            {!selectedDayHours?.closed && (
              <Button
                size="sm"
                variant="outline"
                className="gap-1"
                onClick={() => setShowAddForm(true)}
              >
                <Plus className="h-3 w-3" />
                Add Booking
              </Button>
            )}
          </div>

          {selectedDayHours?.closed ? (
            <div className="p-4 text-center text-sm text-slate-500">
              Closed on this day
            </div>
          ) : (
            <div className="p-4">
              {/* Existing Bookings */}
              {selectedDateBookings.length > 0 ? (
                <div className="mb-4 space-y-2">
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                    Bookings ({selectedDateBookings.length})
                  </p>
                  {selectedDateBookings.map((booking) => (
                    <div
                      key={booking.id}
                      className="flex items-center gap-3 rounded-lg bg-emerald-50 p-3"
                    >
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-100">
                        <Clock className="h-5 w-5 text-emerald-600" />
                      </div>
                      <div className="flex-1">
                        <p className="font-medium text-slate-900">
                          {booking.title}
                        </p>
                        <p className="text-sm text-slate-600">
                          {booking.startTime} - {booking.endTime}
                          {booking.customerName && (
                            <span className="ml-2 text-slate-400">
                              • {booking.customerName}
                            </span>
                          )}
                        </p>
                      </div>
                      <button
                        onClick={() => deleteBookingMutation.mutate(booking.id)}
                        className="rounded p-1.5 text-slate-400 hover:bg-red-100 hover:text-red-600"
                        disabled={deleteBookingMutation.isPending}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mb-4 text-sm text-slate-500">
                  No bookings for this day.
                </p>
              )}

              {/* Add Booking Form */}
              {showAddForm && (
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <p className="text-sm font-semibold text-slate-700">
                      New Booking
                    </p>
                    <button
                      onClick={() => setShowAddForm(false)}
                      className="text-slate-400 hover:text-slate-600"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-600">
                        Title *
                      </label>
                      <input
                        type="text"
                        value={newBooking.title}
                        onChange={(e) =>
                          setNewBooking({ ...newBooking, title: e.target.value })
                        }
                        placeholder="e.g. Meeting, Workshop, Private event"
                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/20"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-600">
                        Time slot *
                      </label>
                      <select
                        value={newBooking.startTime}
                        onChange={(e) =>
                          setNewBooking({
                            ...newBooking,
                            startTime: e.target.value,
                          })
                        }
                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/20"
                      >
                        <option value="">Select time...</option>
                        {timeSlots.map((time) => (
                          <option
                            key={time}
                            value={time}
                            disabled={isSlotBooked(time)}
                          >
                            {time}
                            {isSlotBooked(time) ? " (booked)" : ""}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-600">
                        Customer name
                      </label>
                      <input
                        type="text"
                        value={newBooking.customerName}
                        onChange={(e) =>
                          setNewBooking({
                            ...newBooking,
                            customerName: e.target.value,
                          })
                        }
                        placeholder="Optional"
                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/20"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-600">
                        Notes
                      </label>
                      <textarea
                        value={newBooking.notes}
                        onChange={(e) =>
                          setNewBooking({ ...newBooking, notes: e.target.value })
                        }
                        placeholder="Optional notes..."
                        rows={2}
                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/20"
                      />
                    </div>

                    <Button
                      onClick={handleAddBooking}
                      disabled={
                        !newBooking.title ||
                        !newBooking.startTime ||
                        createBookingMutation.isPending
                      }
                      className="w-full"
                    >
                      {createBookingMutation.isPending
                        ? "Adding..."
                        : "Add Booking"}
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {!selectedDate && (
        <p className="text-center text-sm text-slate-500">
          Select a date to view and manage bookings.
        </p>
      )}
    </div>
  );
}
