import {
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  getDocs,
  getDoc,
  doc,
  query,
  where,
  orderBy,
  Timestamp,
} from "firebase/firestore";
import { db } from "./firestore";

export interface Ticket {
  id: string;
  sectionTitle: string; // e.g. "Coworking napi jegy árak"
  title: string; // ticket name, e.g. "10 órás jegy"
  price: number;
  currency: string; // e.g. "Ft" or "HUF"
  unitLabel: string; // free text, e.g. "/ alkalom" or "2 óra / fő"
  featuresIncluded: string[];
  featuresExcluded: string[];
  ribbonText?: string | null; // optional badge text like "SALE!"
  bookingRequired: boolean;
  spaceId?: string | null; // linked space for booking
  color: string;
  isActive: boolean;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

const ticketsCol = collection(db, "tickets");

export async function fetchTickets(includeInactive = true): Promise<Ticket[]> {
  const q = includeInactive
    ? query(ticketsCol, orderBy("sortOrder", "asc"))
    : query(ticketsCol, where("isActive", "==", true));
  const snap = await getDocs(q);
  return snap.docs.map((d) => {
    const data = d.data() as any;
    return {
      id: d.id,
      sectionTitle: data.sectionTitle ?? "",
      title: data.title,
      price: data.price,
      currency: data.currency,
      unitLabel: data.unitLabel ?? "",
      featuresIncluded: data.featuresIncluded ?? [],
      featuresExcluded: data.featuresExcluded ?? [],
      ribbonText: data.ribbonText ?? null,
      bookingRequired: data.bookingRequired ?? false,
      spaceId: data.spaceId ?? null,
      color: data.color,
      isActive: data.isActive,
      sortOrder: data.sortOrder ?? 0,
      createdAt: data.createdAt?.toDate?.() ?? new Date(),
      updatedAt: data.updatedAt?.toDate?.() ?? new Date(),
    } satisfies Ticket;
  });
}

export async function fetchTicket(id: string): Promise<Ticket | null> {
  const ref = doc(db, "tickets", id);
  const snap = await getDoc(ref);

  if (!snap.exists()) return null;

  const data = snap.data() as any;

  return {
    id: snap.id,
    sectionTitle: data.sectionTitle ?? "",
    title: data.title,
    price: data.price,
    currency: data.currency,
    unitLabel: data.unitLabel ?? "",
    featuresIncluded: data.featuresIncluded ?? [],
    featuresExcluded: data.featuresExcluded ?? [],
    ribbonText: data.ribbonText ?? null,
    bookingRequired: data.bookingRequired ?? false,
    spaceId: data.spaceId ?? null,
    color: data.color,
    isActive: data.isActive,
    sortOrder: data.sortOrder ?? 0,
    createdAt: data.createdAt?.toDate?.() ?? new Date(),
    updatedAt: data.updatedAt?.toDate?.() ?? new Date(),
  } satisfies Ticket;
}

export interface TicketInput {
  sectionTitle: string;
  title: string;
  price: number;
  currency: string;
  unitLabel: string;
  featuresIncluded: string[];
  featuresExcluded: string[];
  ribbonText?: string | null;
  bookingRequired: boolean;
  spaceId?: string | null;
  color: string;
  isActive: boolean;
  sortOrder: number;
}

export async function createTicket(input: TicketInput) {
  const now = Timestamp.now();
  const docRef = await addDoc(ticketsCol, {
    ...input,
    createdAt: now,
    updatedAt: now,
  });
  return docRef.id;
}

export async function updateTicket(id: string, input: Partial<TicketInput>) {
  const ref = doc(ticketsCol, id);
  await updateDoc(ref, {
    ...input,
    updatedAt: Timestamp.now(),
  });
}

export async function deleteTicket(id: string) {
  const ref = doc(ticketsCol, id);
  await deleteDoc(ref);
}
