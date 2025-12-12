"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Space,
  SpaceInput,
  OpeningHours,
  DEFAULT_OPENING_HOURS,
  fetchSpaces,
  createSpace,
  updateSpace,
  deleteSpace,
} from "@/lib/spaces";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/components/AuthProvider";
import {
  Plus,
  Trash2,
  Building2,
  Clock,
  Calendar,
  Settings,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { AdminSpaceCalendar } from "@/components/AdminSpaceCalendar";

const DAYS = [
  { key: "monday", label: "Monday" },
  { key: "tuesday", label: "Tuesday" },
  { key: "wednesday", label: "Wednesday" },
  { key: "thursday", label: "Thursday" },
  { key: "friday", label: "Friday" },
  { key: "saturday", label: "Saturday" },
  { key: "sunday", label: "Sunday" },
] as const;

const spaceSchema = z.object({
  name: z.string().min(1, "Required"),
  studio69Involved: z.boolean(),
  slotDurationMinutes: z.string(),
});

type SpaceFormValues = z.infer<typeof spaceSchema>;

export default function NovaBookingsPage() {
  const { user, loading: authLoading } = useAuth();
  const [editingSpaceId, setEditingSpaceId] = useState<string | null>(null);
  const [expandedSpaceId, setExpandedSpaceId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [openingHours, setOpeningHours] = useState<OpeningHours>(DEFAULT_OPENING_HOURS);
  const queryClient = useQueryClient();

  const { data: spaces, isLoading: spacesLoading } = useQuery({
    queryKey: ["spaces"],
    queryFn: fetchSpaces,
  });

  const createSpaceMutation = useMutation({
    mutationFn: (input: SpaceInput) => createSpace(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["spaces"] });
      setShowForm(false);
      setOpeningHours(DEFAULT_OPENING_HOURS);
      form.reset({ name: "", studio69Involved: false, slotDurationMinutes: "60" });
    },
  });

  const updateSpaceMutation = useMutation({
    mutationFn: ({ id, input }: { id: string; input: Partial<SpaceInput> }) =>
      updateSpace(id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["spaces"] });
      setEditingSpaceId(null);
      setShowForm(false);
      setOpeningHours(DEFAULT_OPENING_HOURS);
      form.reset({ name: "", studio69Involved: false, slotDurationMinutes: "60" });
    },
  });

  const deleteSpaceMutation = useMutation({
    mutationFn: (id: string) => deleteSpace(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["spaces"] });
    },
  });

  const form = useForm<SpaceFormValues>({
    resolver: zodResolver(spaceSchema),
    defaultValues: {
      name: "",
      studio69Involved: false,
      slotDurationMinutes: "60",
    },
  });

  const onSubmit = async (values: SpaceFormValues) => {
    const input: SpaceInput = {
      name: values.name,
      studio69Involved: values.studio69Involved,
      slotDurationMinutes: Number(values.slotDurationMinutes),
      openingHours,
    };

    if (editingSpaceId) {
      await updateSpaceMutation.mutateAsync({ id: editingSpaceId, input });
    } else {
      await createSpaceMutation.mutateAsync(input);
    }
  };

  const handleEdit = (space: Space) => {
    setEditingSpaceId(space.id);
    setShowForm(true);
    setOpeningHours(space.openingHours);
    form.reset({
      name: space.name,
      studio69Involved: space.studio69Involved,
      slotDurationMinutes: String(space.slotDurationMinutes),
    });
  };

  const handleCancel = () => {
    setEditingSpaceId(null);
    setShowForm(false);
    setOpeningHours(DEFAULT_OPENING_HOURS);
    form.reset({ name: "", studio69Involved: false, slotDurationMinutes: "60" });
  };

  const updateDayHours = (
    day: keyof OpeningHours,
    field: "open" | "close" | "closed",
    value: string | boolean
  ) => {
    setOpeningHours((prev) => ({
      ...prev,
      [day]: {
        ...prev[day],
        [field]: value,
      },
    }));
  };

  const formatHours = (hours: OpeningHours) => {
    const open24 = DAYS.every(
      (d) =>
        !hours[d.key].closed &&
        hours[d.key].open === "00:00" &&
        hours[d.key].close === "23:59"
    );
    if (open24) return "24/7";

    const closedDays = DAYS.filter((d) => hours[d.key].closed).length;
    if (closedDays === 7) return "Closed";

    return `${7 - closedDays} days/week`;
  };

  if (authLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="rounded-2xl bg-white px-8 py-6 shadow-md">
          <p className="text-sm text-slate-600">Checking your session...</p>
        </div>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="rounded-2xl bg-white px-8 py-6 shadow-md">
          <p className="text-sm text-slate-600">
            You must be signed in to manage bookings.
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 md:px-10">
      <header className="mb-8 flex flex-col gap-2 border-b border-slate-200 pb-4">
        <h1 className="text-2xl font-semibold text-slate-900">
          Bookings Admin
        </h1>
        <p className="text-sm text-slate-500">
          Manage bookable spaces, opening hours, and availability calendars.
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[1fr,400px]">
        {/* Spaces List */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-slate-500">
              <Building2 className="h-4 w-4" />
              Bookable Spaces
            </h2>
            <Button
              size="sm"
              className="gap-1"
              onClick={() => {
                setShowForm(true);
                setEditingSpaceId(null);
                setOpeningHours(DEFAULT_OPENING_HOURS);
                form.reset({ name: "", studio69Involved: false, slotDurationMinutes: "60" });
              }}
            >
              <Plus className="h-3 w-3" />
              Add Space
            </Button>
          </div>

          {spacesLoading ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
              <p className="text-sm text-slate-500">Loading spaces...</p>
            </div>
          ) : !spaces || spaces.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
              <Building2 className="mx-auto h-10 w-10 text-slate-300" />
              <p className="mt-2 text-sm text-slate-500">No spaces yet.</p>
              <p className="text-xs text-slate-400">
                Add your first bookable space to get started.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {spaces.map((space) => (
                <div
                  key={space.id}
                  className="rounded-xl border border-slate-200 bg-white shadow-sm"
                >
                  <div
                    className="flex cursor-pointer items-center gap-4 p-4"
                    onClick={() =>
                      setExpandedSpaceId(
                        expandedSpaceId === space.id ? null : space.id
                      )
                    }
                  >
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md">
                      <Building2 className="h-6 w-6" />
                    </div>
                    <div className="flex-1">
                      <p className="font-semibold text-slate-900">{space.name}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
                          <Clock className="h-3 w-3" />
                          {formatHours(space.openingHours)}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
                          <Calendar className="h-3 w-3" />
                          {space.slotDurationMinutes} min slots
                        </span>
                        {space.studio69Involved && (
                          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-700">
                            Studio69
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleEdit(space);
                        }}
                        title="Edit space settings"
                      >
                        <Settings className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                        disabled={deleteSpaceMutation.isPending}
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteSpaceMutation.mutate(space.id);
                        }}
                        title="Delete space"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                      {expandedSpaceId === space.id ? (
                        <ChevronUp className="h-5 w-5 text-slate-400" />
                      ) : (
                        <ChevronDown className="h-5 w-5 text-slate-400" />
                      )}
                    </div>
                  </div>

                  {expandedSpaceId === space.id && (
                    <div className="border-t border-slate-100">
                      {/* Opening Hours Summary */}
                      <div className="border-b border-slate-100 bg-slate-50 px-4 py-3">
                        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
                          {DAYS.map((day) => {
                            const hours = space.openingHours[day.key];
                            return (
                              <span key={day.key}>
                                <span className="font-medium">{day.label.slice(0, 3)}:</span>{" "}
                                {hours.closed ? (
                                  <span className="text-slate-400">Closed</span>
                                ) : (
                                  <span>{hours.open}-{hours.close}</span>
                                )}
                              </span>
                            );
                          })}
                        </div>
                      </div>
                      {/* Calendar */}
                      <div className="p-4">
                        <AdminSpaceCalendar space={space} />
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Form Panel */}
        {showForm && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:sticky lg:top-8 lg:self-start">
            <h3 className="mb-4 text-lg font-semibold text-slate-900">
              {editingSpaceId ? "Edit Space" : "New Space"}
            </h3>

            <form className="space-y-5" onSubmit={form.handleSubmit(onSubmit)}>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Space name
                </label>
                <input
                  type="text"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm shadow-sm focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/20"
                  placeholder="e.g. Coworking tér, Meeting room"
                  {...form.register("name")}
                />
                {form.formState.errors.name && (
                  <p className="mt-1 text-xs text-red-500">
                    {form.formState.errors.name.message}
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Slot duration
                </label>
                <select
                  className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm shadow-sm focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/20"
                  {...form.register("slotDurationMinutes")}
                >
                  <option value="30">30 minutes</option>
                  <option value="60">1 hour</option>
                  <option value="90">1.5 hours</option>
                  <option value="120">2 hours</option>
                  <option value="180">3 hours</option>
                  <option value="240">4 hours</option>
                  <option value="480">Full day (8 hours)</option>
                </select>
              </div>

              <div>
                <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
                  <input
                    type="checkbox"
                    className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                    {...form.register("studio69Involved")}
                  />
                  Studio69 partnership
                </label>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Opening Hours
                </label>
                <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
                  {DAYS.map((day) => (
                    <div
                      key={day.key}
                      className="flex items-center gap-2 text-sm"
                    >
                      <span className="w-20 font-medium text-slate-600">
                        {day.label.slice(0, 3)}
                      </span>
                      <label className="flex items-center gap-1">
                        <input
                          type="checkbox"
                          checked={openingHours[day.key].closed}
                          onChange={(e) =>
                            updateDayHours(day.key, "closed", e.target.checked)
                          }
                          className="h-3.5 w-3.5 rounded border-slate-300"
                        />
                        <span className="text-xs text-slate-500">Closed</span>
                      </label>
                      {!openingHours[day.key].closed && (
                        <>
                          <input
                            type="time"
                            value={openingHours[day.key].open}
                            onChange={(e) =>
                              updateDayHours(day.key, "open", e.target.value)
                            }
                            className="rounded border border-slate-200 px-2 py-1 text-xs"
                          />
                          <span className="text-slate-400">-</span>
                          <input
                            type="time"
                            value={openingHours[day.key].close}
                            onChange={(e) =>
                              updateDayHours(day.key, "close", e.target.value)
                            }
                            className="rounded border border-slate-200 px-2 py-1 text-xs"
                          />
                        </>
                      )}
                    </div>
                  ))}
                </div>
                <p className="mt-1.5 text-xs text-slate-500">
                  Leave all days open 00:00-23:59 for 24/7 availability.
                </p>
              </div>

              <div className="flex gap-2 border-t border-slate-100 pt-4">
                <Button
                  type="submit"
                  disabled={
                    createSpaceMutation.isPending ||
                    updateSpaceMutation.isPending
                  }
                  className="flex-1"
                >
                  {editingSpaceId ? "Save Changes" : "Create Space"}
                </Button>
                <Button type="button" variant="outline" onClick={handleCancel}>
                  Cancel
                </Button>
              </div>
            </form>
          </div>
        )}

        {!showForm && (
          <div className="hidden rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center lg:block">
            <Settings className="mx-auto h-10 w-10 text-slate-300" />
            <p className="mt-2 text-sm text-slate-500">
              Click on a space to view its calendar, or use the settings icon to edit.
            </p>
          </div>
        )}
      </div>
    </main>
  );
}
