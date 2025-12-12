"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  Ticket,
  TicketInput,
  fetchTickets,
  createTicket,
  updateTicket,
  deleteTicket,
} from "@/lib/tickets";
import {
  Section,
  SectionInput,
  fetchSections,
  createSection,
  updateSection,
  deleteSection,
} from "@/lib/sections";
import { Space, fetchSpaces } from "@/lib/spaces";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/components/AuthProvider";
import { Plus, Pencil, Trash2, GripVertical } from "lucide-react";

const sectionSchema = z.object({
  name: z.string().min(1, "Required"),
  columns: z.enum(["2", "3", "4"]),
});

type SectionFormValues = z.infer<typeof sectionSchema>;

const ticketSchema = z.object({
  sectionId: z.string().min(1, "Select a section"),
  title: z.string().min(1, "Required"),
  price: z
    .string()
    .min(1, "Required")
    .refine((v) => {
      const n = Number(v.replace(",", "."));
      return !Number.isNaN(n) && n >= 0;
    }, "Must be a valid number"),
  currency: z.string().min(1, "Required"),
  unitLabel: z.string().min(1, "Required"),
  featuresIncludedText: z.string(),
  featuresExcludedText: z.string(),
  ribbonText: z.string().optional().nullable(),
  bookingRequired: z.boolean(),
  spaceId: z.string().optional().nullable(),
  color: z.string().min(1, "Required"),
  isActive: z.boolean(),
});

type TicketFormValues = z.infer<typeof ticketSchema>;

const COLOR_OPTIONS: { value: string; label: string }[] = [
  { value: "emerald", label: "Emerald" },
  { value: "sky", label: "Sky" },
  { value: "amber", label: "Amber" },
  { value: "rose", label: "Rose" },
  { value: "slate", label: "Slate" },
];

function SortableSectionItem({
  section,
  onEdit,
  onDelete,
  isDeleting,
}: {
  section: Section;
  onEdit: (section: Section) => void;
  onDelete: (id: string) => void;
  isDeleting: boolean;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: section.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <li
      ref={setNodeRef}
      style={style}
      className="group flex items-center gap-2 rounded-lg border border-slate-100 bg-slate-50 px-3 py-2"
    >
      <button
        type="button"
        className="cursor-grab text-slate-300 hover:text-slate-500 active:cursor-grabbing"
        {...attributes}
        {...listeners}
      >
        <GripVertical className="h-4 w-4" />
      </button>
      <div className="flex-1">
        <p className="text-sm font-medium text-slate-800">{section.name}</p>
        <p className="text-xs text-slate-400">{section.columns} cards/row</p>
      </div>
      <div className="flex gap-1 opacity-0 transition-opacity group-hover:opacity-100">
        <button
          type="button"
          className="rounded p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-600"
          onClick={() => onEdit(section)}
        >
          <Pencil className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          className="rounded p-1 text-slate-400 hover:bg-red-100 hover:text-red-600"
          disabled={isDeleting}
          onClick={() => onDelete(section.id)}
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </li>
  );
}

function SortableTicketItem({
  ticket,
  onEdit,
  onDelete,
  isDeleting,
}: {
  ticket: Ticket;
  onEdit: (ticket: Ticket) => void;
  onDelete: (id: string) => void;
  isDeleting: boolean;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: ticket.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <li
      ref={setNodeRef}
      style={style}
      className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
    >
      <div className="flex items-center gap-3">
        <button
          type="button"
          className="cursor-grab text-slate-300 hover:text-slate-500 active:cursor-grabbing"
          {...attributes}
          {...listeners}
        >
          <GripVertical className="h-4 w-4" />
        </button>
        <div
          className={`h-3 w-3 rounded-full bg-${ticket.color}-500`}
        />
        <div>
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-slate-900">
              {ticket.title}
            </span>
            <span className="text-xs text-slate-500">
              {ticket.price.toLocaleString("hu-HU")} {ticket.currency}{" "}
              {ticket.unitLabel}
            </span>
            {!ticket.isActive && (
              <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
                inactive
              </span>
            )}
            {ticket.ribbonText && (
              <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-medium text-rose-600">
                {ticket.ribbonText}
              </span>
            )}
          </div>
        </div>
      </div>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" onClick={() => onEdit(ticket)}>
          <Pencil className="mr-1 h-3 w-3" />
          Edit
        </Button>
        <Button
          variant="outline"
          size="sm"
          className="border-red-200 text-red-600 hover:bg-red-50"
          disabled={isDeleting}
          onClick={() => onDelete(ticket.id)}
        >
          <Trash2 className="mr-1 h-3 w-3" />
          Delete
        </Button>
      </div>
    </li>
  );
}

function mapTicketToForm(
  ticket: Ticket,
  sections: Section[]
): TicketFormValues {
  const matchingSection = sections.find((s) => s.name === ticket.sectionTitle);
  return {
    sectionId: matchingSection?.id ?? "",
    title: ticket.title,
    price: String(ticket.price),
    currency: ticket.currency,
    unitLabel: ticket.unitLabel,
    featuresIncludedText: (ticket.featuresIncluded ?? []).join("\n"),
    featuresExcludedText: (ticket.featuresExcluded ?? []).join("\n"),
    ribbonText: ticket.ribbonText ?? "",
    bookingRequired: ticket.bookingRequired,
    spaceId: ticket.spaceId ?? "",
    color: ticket.color,
    isActive: ticket.isActive,
  };
}

function mapFormToInput(
  values: TicketFormValues,
  sections: Section[],
  sortOrder: number
): TicketInput {
  const featuresIncluded = values.featuresIncludedText
    .split("\n")
    .map((v) => v.trim())
    .filter(Boolean);
  const featuresExcluded = values.featuresExcludedText
    .split("\n")
    .map((v) => v.trim())
    .filter(Boolean);

  const selectedSection = sections.find((s) => s.id === values.sectionId);

  return {
    sectionTitle: selectedSection?.name ?? "",
    title: values.title,
    price: Number(values.price.replace(",", ".")),
    currency: values.currency,
    unitLabel: values.unitLabel,
    featuresIncluded,
    featuresExcluded,
    ribbonText: values.ribbonText || null,
    bookingRequired: values.bookingRequired,
    spaceId: values.bookingRequired ? (values.spaceId || null) : null,
    color: values.color,
    isActive: values.isActive,
    sortOrder,
  };
}

export default function NovaTicketsPage() {
  const { user, loading: authLoading } = useAuth();
  const [editingTicketId, setEditingTicketId] = useState<string | null>(null);
  const [editingSectionId, setEditingSectionId] = useState<string | null>(null);
  const [showSectionForm, setShowSectionForm] = useState(false);
  const queryClient = useQueryClient();

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const { data: sections, isLoading: sectionsLoading } = useQuery({
    queryKey: ["sections"],
    queryFn: fetchSections,
  });

  const { data: tickets, isLoading: ticketsLoading } = useQuery({
    queryKey: ["tickets", { includeInactive: true }],
    queryFn: () => fetchTickets(true),
  });

  const { data: spaces } = useQuery({
    queryKey: ["spaces"],
    queryFn: fetchSpaces,
  });

  const createSectionMutation = useMutation({
    mutationFn: (input: SectionInput) => createSection(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sections"] });
      setShowSectionForm(false);
      sectionForm.reset({ name: "" });
    },
  });

  const updateSectionMutation = useMutation({
    mutationFn: ({ id, input }: { id: string; input: Partial<SectionInput> }) =>
      updateSection(id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sections"] });
      setEditingSectionId(null);
      setShowSectionForm(false);
      sectionForm.reset({ name: "" });
    },
  });

  const deleteSectionMutation = useMutation({
    mutationFn: (id: string) => deleteSection(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sections"] });
    },
  });

  const createTicketMutation = useMutation({
    mutationFn: (input: TicketInput) => createTicket(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tickets"] });
    },
  });

  const updateTicketMutation = useMutation({
    mutationFn: ({ id, input }: { id: string; input: Partial<TicketInput> }) =>
      updateTicket(id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tickets"] });
    },
  });

  const deleteTicketMutation = useMutation({
    mutationFn: (id: string) => deleteTicket(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tickets"] });
    },
  });

  const sectionForm = useForm<SectionFormValues>({
    resolver: zodResolver(sectionSchema),
    defaultValues: {
      name: "",
      columns: "3",
    },
  });

  const ticketForm = useForm<TicketFormValues>({
    resolver: zodResolver(ticketSchema),
    defaultValues: {
      sectionId: "",
      title: "",
      price: "0",
      currency: "Ft",
      unitLabel: "/ alkalom",
      featuresIncludedText: "",
      featuresExcludedText: "",
      ribbonText: "",
      bookingRequired: false,
      spaceId: "",
      color: "emerald",
      isActive: true,
    },
  });

  const handleSectionDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id || !sections) return;

    const oldIndex = sections.findIndex((s) => s.id === active.id);
    const newIndex = sections.findIndex((s) => s.id === over.id);

    const reordered = arrayMove(sections, oldIndex, newIndex);

    // Optimistically update the cache
    queryClient.setQueryData(["sections"], reordered);

    // Update sortOrder for all affected items
    const updates = reordered.map((section, index) => ({
      id: section.id,
      sortOrder: index,
    }));

    // Batch update all sections
    await Promise.all(
      updates.map(({ id, sortOrder }) =>
        updateSectionMutation.mutateAsync({ id, input: { sortOrder } })
      )
    );
  };

  const handleTicketDragEnd = async (
    event: DragEndEvent,
    sectionTickets: Ticket[]
  ) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = sectionTickets.findIndex((t) => t.id === active.id);
    const newIndex = sectionTickets.findIndex((t) => t.id === over.id);

    const reordered = arrayMove(sectionTickets, oldIndex, newIndex);

    // Update sortOrder for all tickets in this section
    await Promise.all(
      reordered.map((ticket, index) =>
        updateTicketMutation.mutateAsync({
          id: ticket.id,
          input: { sortOrder: index },
        })
      )
    );

    queryClient.invalidateQueries({ queryKey: ["tickets"] });
  };

  const onSectionSubmit = async (values: SectionFormValues) => {
    const nextSortOrder = sections?.length ?? 0;
    const input: SectionInput = {
      name: values.name,
      sortOrder: editingSectionId
        ? sections?.find((s) => s.id === editingSectionId)?.sortOrder ?? 0
        : nextSortOrder,
      columns: Number(values.columns) as 2 | 3 | 4,
    };

    if (editingSectionId) {
      await updateSectionMutation.mutateAsync({ id: editingSectionId, input });
    } else {
      await createSectionMutation.mutateAsync(input);
    }
  };

  const onTicketSubmit = async (values: TicketFormValues) => {
    const sectionName =
      sections?.find((s) => s.id === values.sectionId)?.name ?? "";
    const sectionTickets =
      tickets?.filter((t) => t.sectionTitle === sectionName) ?? [];

    let sortOrder: number;
    if (editingTicketId) {
      sortOrder =
        tickets?.find((t) => t.id === editingTicketId)?.sortOrder ?? 0;
    } else {
      sortOrder = sectionTickets.length;
    }

    const input = mapFormToInput(values, sections ?? [], sortOrder);

    if (editingTicketId) {
      await updateTicketMutation.mutateAsync({ id: editingTicketId, input });
    } else {
      await createTicketMutation.mutateAsync(input);
    }

    setEditingTicketId(null);
    ticketForm.reset({
      sectionId: "",
      title: "",
      price: "0",
      currency: "Ft",
      unitLabel: "/ alkalom",
      featuresIncludedText: "",
      featuresExcludedText: "",
      ribbonText: "",
      bookingRequired: false,
      spaceId: "",
      color: "emerald",
      isActive: true,
    });
  };

  const handleEditSection = (section: Section) => {
    setEditingSectionId(section.id);
    setShowSectionForm(true);
    sectionForm.reset({ name: section.name, columns: String(section.columns) as "2" | "3" | "4" });
  };

  const handleCancelSectionEdit = () => {
    setEditingSectionId(null);
    setShowSectionForm(false);
    sectionForm.reset({ name: "", columns: "3" });
  };

  const handleEditTicket = (ticket: Ticket) => {
    setEditingTicketId(ticket.id);
    ticketForm.reset(mapTicketToForm(ticket, sections ?? []));
  };

  const handleCancelTicketEdit = () => {
    setEditingTicketId(null);
    ticketForm.reset({
      sectionId: "",
      title: "",
      price: "0",
      currency: "Ft",
      unitLabel: "/ alkalom",
      featuresIncludedText: "",
      featuresExcludedText: "",
      ribbonText: "",
      bookingRequired: false,
      spaceId: "",
      color: "emerald",
      isActive: true,
    });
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
            You must be signed in to manage tickets.
          </p>
        </div>
      </main>
    );
  }

  const ticketsBySection = tickets?.reduce<Record<string, Ticket[]>>(
    (acc, t) => {
      const key = t.sectionTitle || "Uncategorized";
      if (!acc[key]) acc[key] = [];
      acc[key].push(t);
      return acc;
    },
    {}
  );

  // Sort tickets within each section by sortOrder
  if (ticketsBySection) {
    Object.keys(ticketsBySection).forEach((key) => {
      ticketsBySection[key].sort((a, b) => a.sortOrder - b.sortOrder);
    });
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 md:px-10">
      <header className="mb-8 flex flex-col gap-2 border-b border-slate-200 pb-4">
        <h1 className="text-2xl font-semibold text-slate-900">Tickets Admin</h1>
        <p className="text-sm text-slate-500">
          Drag items to reorder. Changes are saved automatically.
        </p>
      </header>

      <div className="grid gap-8 lg:grid-cols-[300px,1fr]">
        {/* Sections Panel */}
        <aside className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
                Sections
              </h2>
              <Button
                size="sm"
                variant="outline"
                className="gap-1"
                onClick={() => {
                  setShowSectionForm(true);
                  setEditingSectionId(null);
                  sectionForm.reset({ name: "" });
                }}
              >
                <Plus className="h-3 w-3" />
                Add
              </Button>
            </div>

            {sectionsLoading ? (
              <p className="text-sm text-slate-500">Loading...</p>
            ) : !sections || sections.length === 0 ? (
              <p className="text-sm text-slate-500">No sections yet.</p>
            ) : (
              <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragEnd={handleSectionDragEnd}
              >
                <SortableContext
                  items={sections.map((s) => s.id)}
                  strategy={verticalListSortingStrategy}
                >
                  <ul className="space-y-2">
                    {sections.map((section) => (
                      <SortableSectionItem
                        key={section.id}
                        section={section}
                        onEdit={handleEditSection}
                        onDelete={(id) => deleteSectionMutation.mutate(id)}
                        isDeleting={deleteSectionMutation.isPending}
                      />
                    ))}
                  </ul>
                </SortableContext>
              </DndContext>
            )}

            {showSectionForm && (
              <form
                className="mt-4 space-y-3 border-t border-slate-100 pt-4"
                onSubmit={sectionForm.handleSubmit(onSectionSubmit)}
              >
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Section name
                  </label>
                  <input
                    type="text"
                    className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm shadow-sm focus:border-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-400"
                    placeholder="e.g. Coworking napi jegy árak"
                    {...sectionForm.register("name")}
                  />
                  {sectionForm.formState.errors.name && (
                    <p className="mt-1 text-xs text-red-500">
                      {sectionForm.formState.errors.name.message}
                    </p>
                  )}
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Cards per row
                  </label>
                  <select
                    className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm shadow-sm focus:border-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-400"
                    {...sectionForm.register("columns")}
                  >
                    <option value="2">2 cards</option>
                    <option value="3">3 cards</option>
                    <option value="4">4 cards</option>
                  </select>
                </div>

                <div className="flex gap-2">
                  <Button
                    type="submit"
                    size="sm"
                    disabled={
                      createSectionMutation.isPending ||
                      updateSectionMutation.isPending
                    }
                  >
                    {editingSectionId ? "Update" : "Create"}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={handleCancelSectionEdit}
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            )}
          </div>
        </aside>

        {/* Tickets Panel */}
        <div className="space-y-6">
          {/* Ticket Form */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="mb-1 text-base font-semibold text-slate-900">
              {editingTicketId ? "Edit ticket" : "New ticket"}
            </h2>
            <p className="mb-4 text-xs text-slate-500">
              {editingTicketId
                ? "Updating an existing ticket."
                : "Create a new ticket card."}
            </p>

            <form
              className="space-y-4"
              onSubmit={ticketForm.handleSubmit(onTicketSubmit)}
            >
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Section
                  </label>
                  <select
                    className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm shadow-sm focus:border-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-400"
                    {...ticketForm.register("sectionId")}
                  >
                    <option value="">Select a section...</option>
                    {sections?.map((section) => (
                      <option key={section.id} value={section.id}>
                        {section.name}
                      </option>
                    ))}
                  </select>
                  {ticketForm.formState.errors.sectionId && (
                    <p className="mt-1 text-xs text-red-500">
                      {ticketForm.formState.errors.sectionId.message}
                    </p>
                  )}
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Ticket name
                  </label>
                  <input
                    type="text"
                    className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm shadow-sm focus:border-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-400"
                    placeholder="10 órás jegy"
                    {...ticketForm.register("title")}
                  />
                  {ticketForm.formState.errors.title && (
                    <p className="mt-1 text-xs text-red-500">
                      {ticketForm.formState.errors.title.message}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Price
                  </label>
                  <input
                    type="text"
                    className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm shadow-sm focus:border-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-400"
                    {...ticketForm.register("price")}
                  />
                  {ticketForm.formState.errors.price && (
                    <p className="mt-1 text-xs text-red-500">
                      {ticketForm.formState.errors.price.message}
                    </p>
                  )}
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Currency
                  </label>
                  <input
                    type="text"
                    className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm shadow-sm focus:border-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-400"
                    {...ticketForm.register("currency")}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Unit label
                  </label>
                  <input
                    type="text"
                    className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm shadow-sm focus:border-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-400"
                    placeholder="/ alkalom"
                    {...ticketForm.register("unitLabel")}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Color
                  </label>
                  <select
                    className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm shadow-sm focus:border-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-400"
                    {...ticketForm.register("color")}
                  >
                    {COLOR_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Included features (one per line)
                  </label>
                  <textarea
                    rows={4}
                    className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm shadow-sm focus:border-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-400"
                    {...ticketForm.register("featuresIncludedText")}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    NOT included features (one per line)
                  </label>
                  <textarea
                    rows={4}
                    className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm shadow-sm focus:border-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-400"
                    {...ticketForm.register("featuresExcludedText")}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Ribbon text
                  </label>
                  <input
                    type="text"
                    className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm shadow-sm focus:border-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-400"
                    placeholder="SALE!"
                    {...ticketForm.register("ribbonText")}
                  />
                </div>

                <div className="flex items-end gap-4 md:col-span-3">
                  <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                    <input
                      type="checkbox"
                      className="h-4 w-4 rounded border-slate-300"
                      {...ticketForm.register("bookingRequired")}
                    />
                    Booking required
                  </label>

                  <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                    <input
                      type="checkbox"
                      className="h-4 w-4 rounded border-slate-300"
                      {...ticketForm.register("isActive")}
                    />
                    Active
                  </label>
                </div>
              </div>

              {ticketForm.watch("bookingRequired") && (
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Bookable Space
                  </label>
                  <select
                    className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm shadow-sm focus:border-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-400"
                    {...ticketForm.register("spaceId")}
                  >
                    <option value="">Select a space...</option>
                    {spaces?.map((space) => (
                      <option key={space.id} value={space.id}>
                        {space.name}
                        {space.studio69Involved ? " (Studio69)" : ""}
                      </option>
                    ))}
                  </select>
                  <p className="mt-1 text-xs text-slate-500">
                    Select which space this ticket can be booked for.
                  </p>
                </div>
              )}

              <div className="flex gap-2 border-t border-slate-100 pt-4">
                <Button
                  type="submit"
                  disabled={
                    createTicketMutation.isPending ||
                    updateTicketMutation.isPending
                  }
                >
                  {editingTicketId ? "Save changes" : "Create ticket"}
                </Button>
                {editingTicketId && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleCancelTicketEdit}
                  >
                    Cancel
                  </Button>
                )}
              </div>
            </form>
          </div>

          {/* Existing Tickets List */}
          <div>
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">
              Existing tickets
            </h2>

            {ticketsLoading ? (
              <p className="text-sm text-slate-500">Loading tickets...</p>
            ) : !tickets || tickets.length === 0 ? (
              <p className="text-sm text-slate-500">No tickets yet.</p>
            ) : (
              <div className="space-y-6">
                {sections
                  ?.filter((section) => ticketsBySection?.[section.name])
                  .map((section) => {
                    const sectionTickets = ticketsBySection![section.name];
                    return (
                      <div key={section.id}>
                        <h3 className="mb-2 text-xs font-medium text-slate-400">
                          {section.name}
                        </h3>
                        <DndContext
                          sensors={sensors}
                          collisionDetection={closestCenter}
                          onDragEnd={(e) =>
                            handleTicketDragEnd(e, sectionTickets)
                          }
                        >
                          <SortableContext
                            items={sectionTickets.map((t) => t.id)}
                            strategy={verticalListSortingStrategy}
                          >
                            <ul className="space-y-2">
                              {sectionTickets.map((ticket) => (
                                <SortableTicketItem
                                  key={ticket.id}
                                  ticket={ticket}
                                  onEdit={handleEditTicket}
                                  onDelete={(id) =>
                                    deleteTicketMutation.mutate(id)
                                  }
                                  isDeleting={deleteTicketMutation.isPending}
                                />
                              ))}
                            </ul>
                          </SortableContext>
                        </DndContext>
                      </div>
                    );
                  })}

                {/* Uncategorized tickets */}
                {ticketsBySection?.["Uncategorized"] && (
                  <div>
                    <h3 className="mb-2 text-xs font-medium text-slate-400">
                      Uncategorized
                    </h3>
                    <ul className="space-y-2">
                      {ticketsBySection["Uncategorized"].map((ticket) => (
                        <SortableTicketItem
                          key={ticket.id}
                          ticket={ticket}
                          onEdit={handleEditTicket}
                          onDelete={(id) => deleteTicketMutation.mutate(id)}
                          isDeleting={deleteTicketMutation.isPending}
                        />
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
