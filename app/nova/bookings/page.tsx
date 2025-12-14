"use client";

import { useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Booking,
  BookingInput,
  fetchBookings,
  updateBooking,
  deleteBooking,
} from "@/lib/bookings";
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
  const [showForm, setShowForm] = useState(false);
  const [openingHours, setOpeningHours] = useState<OpeningHours>(DEFAULT_OPENING_HOURS);
  const [activeSpaceId, setActiveSpaceId] = useState<string | null>(null);
  const [customerSearch, setCustomerSearch] = useState<string>("");
  const [editingSearchBooking, setEditingSearchBooking] = useState<Booking | null>(null);
  const [searchEditForm, setSearchEditForm] = useState({
    title: "",
    date: "",
    startTime: "",
    endTime: "",
    customerName: "",
    notes: "",
  });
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

  const activeSpace = spaces?.find((s) => s.id === activeSpaceId) ?? spaces?.[0] ?? null;
  const resolvedActiveSpaceId = activeSpace?.id ?? null;

  const normalizeText = (value: string) =>
    value
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/\s+/g, " ")
      .trim();

  const normalizedCustomerSearch = useMemo(
    () => normalizeText(customerSearch),
    [customerSearch]
  );

  const searchModeEnabled = normalizedCustomerSearch.length > 0;

  const { data: searchBookings = [] } = useQuery({
    queryKey: ["bookings"],
    queryFn: () => fetchBookings(),
    enabled: searchModeEnabled,
  });

  const filteredSearchBookings = useMemo(() => {
    if (!searchModeEnabled) return [];

    return searchBookings
      .filter((booking) => {
        const normalizedName = normalizeText(booking.customerName ?? "");
        return normalizedName.includes(normalizedCustomerSearch);
      })
      .slice(0, 20);
  }, [normalizedCustomerSearch, searchBookings, searchModeEnabled]);

  const updateSearchBookingMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<BookingInput> }) =>
      updateBooking(id, data),
    onSuccess: (_result, variables) => {
      queryClient.invalidateQueries({ queryKey: ["bookings"] });
      const updated = searchBookings.find((b) => b.id === variables.id);
      if (updated?.spaceId) {
        queryClient.invalidateQueries({ queryKey: ["bookings", updated.spaceId] });
      }
      setEditingSearchBooking(null);
    },
  });

  const deleteSearchBookingMutation = useMutation({
    mutationFn: (id: string) => deleteBooking(id),
    onSuccess: (_result, id) => {
      queryClient.invalidateQueries({ queryKey: ["bookings"] });
      const deleted = searchBookings.find((b) => b.id === id);
      if (deleted?.spaceId) {
        queryClient.invalidateQueries({ queryKey: ["bookings", deleted.spaceId] });
      }
      if (editingSearchBooking?.id === id) {
        setEditingSearchBooking(null);
      }
    },
  });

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
        {/* Dashboard */}
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="mb-3 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Calendar</h2>
                <p className="text-sm text-slate-500">
                  Pick a space to view and manage its bookings.
                </p>
              </div>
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
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 text-center">
                <p className="text-sm text-slate-500">Loading spaces...</p>
              </div>
            ) : !spaces || spaces.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
                <Building2 className="mx-auto h-10 w-10 text-slate-300" />
                <p className="mt-2 text-sm text-slate-500">No spaces yet.</p>
                <p className="text-xs text-slate-400">
                  Add your first bookable space to get started.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-600">Search customers</label>
                  <input
                    type="text"
                    value={customerSearch}
                    onChange={(e) => setCustomerSearch(e.target.value)}
                    placeholder="Search by customer name across all spaces..."
                    className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm shadow-sm focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/20"
                  />
                </div>

                {searchModeEnabled ? (
                  <div className="rounded-xl border border-slate-200 bg-white p-3">
                    <div className="mb-2 flex items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-slate-900">Search results</p>
                        <p className="text-xs text-slate-500">
                          Showing up to 20 bookings across all spaces.
                        </p>
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setCustomerSearch("");
                          setEditingSearchBooking(null);
                        }}
                      >
                        Clear
                      </Button>
                    </div>

                    {filteredSearchBookings.length === 0 ? (
                      <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50 p-4 text-center">
                        <p className="text-sm text-slate-500">No bookings match this customer.</p>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {filteredSearchBookings.map((booking) => {
                          const isEditing = editingSearchBooking?.id === booking.id;

                          return (
                            <div
                              key={booking.id}
                              className="rounded-lg border border-slate-200 bg-white p-3"
                            >
                              <div className="flex flex-wrap items-start justify-between gap-3">
                                <div className="min-w-0">
                                  <div className="truncate text-base font-semibold text-slate-900">
                                    {booking.customerName ? booking.customerName : "(No customer name)"}
                                  </div>
                                  <div className="mt-0.5 text-sm text-slate-600">
                                    {booking.spaceName} • {booking.date} • {booking.startTime}–{booking.endTime}
                                  </div>
                                  <div className="mt-0.5 truncate text-sm text-slate-500">
                                    {booking.title}
                                    {booking.notes ? ` • ${booking.notes}` : ""}
                                  </div>
                                </div>

                                <div className="flex items-center gap-2">
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    onClick={() => {
                                      setActiveSpaceId(booking.spaceId);
                                      setEditingSearchBooking(booking);
                                      setSearchEditForm({
                                        title: booking.title,
                                        date: booking.date,
                                        startTime: booking.startTime,
                                        endTime: booking.endTime,
                                        customerName: booking.customerName ?? "",
                                        notes: booking.notes ?? "",
                                      });
                                    }}
                                  >
                                    Modify
                                  </Button>
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    disabled={deleteSearchBookingMutation.isPending}
                                    onClick={() => {
                                      if (confirm("Törlöd ezt a foglalást?")) {
                                        deleteSearchBookingMutation.mutate(booking.id);
                                      }
                                    }}
                                  >
                                    Delete
                                  </Button>
                                </div>
                              </div>

                              {isEditing ? (
                                <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
                                  <div className="grid gap-3 sm:grid-cols-2">
                                    <div className="sm:col-span-2">
                                      <label className="mb-1 block text-xs font-medium text-slate-600">
                                        Ticket name
                                      </label>
                                      <input
                                        type="text"
                                        value={searchEditForm.title}
                                        onChange={(e) =>
                                          setSearchEditForm((prev) => ({
                                            ...prev,
                                            title: e.target.value,
                                          }))
                                        }
                                        className="h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm"
                                      />
                                    </div>

                                    <div>
                                      <label className="mb-1 block text-xs font-medium text-slate-600">
                                        Date
                                      </label>
                                      <input
                                        type="date"
                                        value={searchEditForm.date}
                                        onChange={(e) =>
                                          setSearchEditForm((prev) => ({
                                            ...prev,
                                            date: e.target.value,
                                          }))
                                        }
                                        className="h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm"
                                      />
                                    </div>

                                    <div className="flex gap-2">
                                      <div className="flex-1">
                                        <label className="mb-1 block text-xs font-medium text-slate-600">
                                          Start
                                        </label>
                                        <input
                                          type="time"
                                          value={searchEditForm.startTime}
                                          onChange={(e) =>
                                            setSearchEditForm((prev) => ({
                                              ...prev,
                                              startTime: e.target.value,
                                            }))
                                          }
                                          className="h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm"
                                        />
                                      </div>
                                      <div className="flex-1">
                                        <label className="mb-1 block text-xs font-medium text-slate-600">
                                          End
                                        </label>
                                        <input
                                          type="time"
                                          value={searchEditForm.endTime}
                                          onChange={(e) =>
                                            setSearchEditForm((prev) => ({
                                              ...prev,
                                              endTime: e.target.value,
                                            }))
                                          }
                                          className="h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm"
                                        />
                                      </div>
                                    </div>

                                    <div>
                                      <label className="mb-1 block text-xs font-medium text-slate-600">
                                        Customer name
                                      </label>
                                      <input
                                        type="text"
                                        value={searchEditForm.customerName}
                                        onChange={(e) =>
                                          setSearchEditForm((prev) => ({
                                            ...prev,
                                            customerName: e.target.value,
                                          }))
                                        }
                                        className="h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm"
                                      />
                                    </div>

                                    <div>
                                      <label className="mb-1 block text-xs font-medium text-slate-600">
                                        Notes
                                      </label>
                                      <input
                                        type="text"
                                        value={searchEditForm.notes}
                                        onChange={(e) =>
                                          setSearchEditForm((prev) => ({
                                            ...prev,
                                            notes: e.target.value,
                                          }))
                                        }
                                        className="h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm"
                                      />
                                    </div>

                                    <div className="sm:col-span-2 flex gap-2">
                                      <Button
                                        type="button"
                                        className="flex-1"
                                        disabled={
                                          updateSearchBookingMutation.isPending ||
                                          !searchEditForm.title ||
                                          !searchEditForm.date ||
                                          !searchEditForm.startTime ||
                                          !searchEditForm.endTime
                                        }
                                        onClick={() => {
                                          updateSearchBookingMutation.mutate({
                                            id: booking.id,
                                            data: {
                                              spaceId: booking.spaceId,
                                              spaceName: booking.spaceName,
                                              title: searchEditForm.title,
                                              date: searchEditForm.date,
                                              startTime: searchEditForm.startTime,
                                              endTime: searchEditForm.endTime,
                                              customerName: searchEditForm.customerName
                                                ? searchEditForm.customerName
                                                : undefined,
                                              notes: searchEditForm.notes ? searchEditForm.notes : undefined,
                                            },
                                          });
                                        }}
                                      >
                                        {updateSearchBookingMutation.isPending ? "Saving..." : "Save"}
                                      </Button>
                                      <Button
                                        type="button"
                                        variant="outline"
                                        onClick={() => setEditingSearchBooking(null)}
                                      >
                                        Cancel
                                      </Button>
                                    </div>
                                  </div>
                                </div>
                              ) : null}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ) : null}

                <div className="flex flex-wrap gap-2">
                  {(spaces ?? []).map((space) => {
                    const isActive = resolvedActiveSpaceId === space.id;
                    return (
                      <Button
                        key={space.id}
                        type="button"
                        size="sm"
                        variant={isActive ? "default" : "outline"}
                        className="h-9 justify-start gap-2 px-3"
                        onClick={() => setActiveSpaceId(space.id)}
                      >
                        <Building2 className="h-4 w-4" />
                        <span className="max-w-[200px] truncate">{space.name}</span>
                      </Button>
                    );
                  })}
                </div>

                {activeSpace ? (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {activeSpace.name}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-xs text-slate-600 shadow-sm">
                            <Clock className="h-3 w-3" />
                            {formatHours(activeSpace.openingHours)}
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-xs text-slate-600 shadow-sm">
                            <Calendar className="h-3 w-3" />
                            {activeSpace.slotDurationMinutes} min slots
                          </span>
                          {activeSpace.studio69Involved && (
                            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-700">
                              Studio69
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="gap-1"
                          onClick={() => handleEdit(activeSpace)}
                        >
                          <Settings className="h-4 w-4" />
                          Edit
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="gap-1"
                          disabled={deleteSpaceMutation.isPending}
                          onClick={() => deleteSpaceMutation.mutate(activeSpace.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                          Delete
                        </Button>
                      </div>
                    </div>

                    <AdminSpaceCalendar space={activeSpace} customerSearch={customerSearch} />
                  </div>
                ) : null}
              </div>
            )}
          </div>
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
              Select a space above to view its calendar, or use Edit to change settings.
            </p>
          </div>
        )}
      </div>
    </main>
  );
}
