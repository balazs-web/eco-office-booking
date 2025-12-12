"use client";

import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { hu } from "date-fns/locale";
import { Clock } from "lucide-react";
import { Space, OpeningHours } from "@/lib/spaces";
import { fetchBookings, isSlotBooked } from "@/lib/bookings";
import { Calendar } from "@/components/ui/calendar";

interface BookingCalendarProps {
  space: Space;
  onSelectSlot?: (date: Date, time: string) => void;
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
    slots.push(`${hours.toString().padStart(2, "0")}:${mins.toString().padStart(2, "0")}`);
    currentMinutes += slotDuration;
  }

  return slots;
}

export function BookingCalendar({ space, onSelectSlot }: BookingCalendarProps) {
  const today = new Date();
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined);

  const { data: bookings = [] } = useQuery({
    queryKey: ["bookings", space.id],
    queryFn: () => fetchBookings(space.id),
  });

  const isDateDisabled = (date: Date) => {
    const dayKey = DAY_KEYS[date.getDay()];
    if (space.openingHours[dayKey].closed) return true;
    if (date < new Date(today.getFullYear(), today.getMonth(), today.getDate())) return true;
    return false;
  };

  const selectedDayKey = selectedDate ? DAY_KEYS[selectedDate.getDay()] : null;
  const selectedDayHours = selectedDayKey ? space.openingHours[selectedDayKey] : null;

  const timeSlots = useMemo(() => {
    if (!selectedDayHours || selectedDayHours.closed) return [];
    return generateTimeSlots(
      selectedDayHours.open,
      selectedDayHours.close,
      space.slotDurationMinutes
    );
  }, [selectedDayHours, space.slotDurationMinutes]);

  return (
    <div className="w-full">
      <Calendar
        mode="single"
        selected={selectedDate}
        onSelect={setSelectedDate}
        locale={hu}
        disabled={isDateDisabled}
        className="rounded-md border"
      />

      {/* Time Slots */}
      {selectedDate && (
        <div className="border-t border-slate-200 pt-4">
          <h4 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-700">
            <Clock className="h-4 w-4" />
            Elérhető időpontok -{" "}
            {selectedDate.toLocaleDateString("hu-HU", {
              weekday: "long",
              month: "long",
              day: "numeric",
            })}
          </h4>
          {timeSlots.length > 0 ? (
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">
              {timeSlots.map((time) => {
                const bookedSlot = isSlotBooked(bookings, selectedDate, time);
                const isBooked = !!bookedSlot;

                return (
                  <button
                    key={time}
                    onClick={() => !isBooked && onSelectSlot?.(selectedDate, time)}
                    disabled={isBooked}
                    className={`rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${
                      isBooked
                        ? "cursor-not-allowed border-slate-100 bg-slate-50 text-slate-400 line-through"
                        : "border-slate-200 text-slate-700 hover:border-emerald-500 hover:bg-emerald-50 hover:text-emerald-700"
                    }`}
                    title={isBooked ? "Foglalt" : undefined}
                  >
                    {time}
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="text-sm text-slate-500">
              Nincs elérhető időpont ezen a napon.
            </p>
          )}
        </div>
      )}

      {!selectedDate && (
        <p className="text-center text-sm text-slate-500">
          Válassz egy napot az elérhető időpontok megtekintéséhez.
        </p>
      )}
    </div>
  );
}
