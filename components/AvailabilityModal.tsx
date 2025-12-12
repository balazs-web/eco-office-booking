"use client";

import { useEffect } from "react";
import { X, Building2 } from "lucide-react";
import { Space } from "@/lib/spaces";
import { BookingCalendar } from "./BookingCalendar";

interface AvailabilityModalProps {
  space: Space;
  ticketTitle?: string;
  isOpen: boolean;
  onClose: () => void;
  onSelectSlot?: (date: Date, time: string) => void;
}

export function AvailabilityModal({
  space,
  ticketTitle,
  isOpen,
  onClose,
  onSelectSlot,
}: AvailabilityModalProps) {
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (isOpen) {
      window.addEventListener("keydown", handleEscape);
    }
    return () => window.removeEventListener("keydown", handleEscape);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative z-10 w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl">
        {/* Header */}
        <div className="border-b border-slate-200 bg-gradient-to-r from-emerald-500 to-teal-600 px-6 py-4">
          <div className="flex items-start justify-between">
            <div className="text-white">
              <div className="flex items-center gap-2">
                <Building2 className="h-5 w-5" />
                <h2 className="text-lg font-semibold">{space.name}</h2>
              </div>
              {ticketTitle && (
                <p className="mt-1 text-sm text-white/80">{ticketTitle}</p>
              )}
            </div>
            <button
              onClick={onClose}
              className="rounded-lg p-1 text-white/80 transition-colors hover:bg-white/20 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="max-h-[70vh] overflow-y-auto p-6">
          <BookingCalendar
            space={space}
            onSelectSlot={(date, time) => {
              onSelectSlot?.(date, time);
            }}
          />
        </div>

        {/* Footer */}
        <div className="border-t border-slate-200 bg-slate-50 px-6 py-3">
          <p className="text-center text-xs text-slate-500">
            Válassz egy időpontot a foglaláshoz. A véglegesítéshez be kell
            jelentkezned.
          </p>
        </div>
      </div>
    </div>
  );
}
