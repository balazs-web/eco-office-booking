import {
  collection,
  doc,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  serverTimestamp,
  Timestamp,
} from "firebase/firestore";
import { db } from "./firestore";

export type BookingStatus = "pending" | "confirmed" | "cancelled";
export type BookingSource = "admin" | "checkout";

export interface Booking {
  id: string;
  spaceId: string;
  spaceName: string; // For easier data understanding
  date: string; // YYYY-MM-DD format
  startTime: string; // e.g. "09:00"
  endTime: string; // e.g. "10:00"
  title: string; // Custom name for the booking
  customerName?: string;
  customerEmail?: string;
  ticketId?: string; // If booked via checkout
  status: BookingStatus;
  source: BookingSource;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface BookingInput {
  spaceId: string;
  spaceName: string;
  date: string; // YYYY-MM-DD format
  startTime: string;
  endTime: string;
  title: string;
  customerName?: string;
  customerEmail?: string;
  ticketId?: string;
  status?: BookingStatus;
  source?: BookingSource;
  notes?: string;
}

const bookingsCol = collection(db, "bookings");

// Helper to convert Firestore date to YYYY-MM-DD string
function toDateString(firestoreDate: unknown): string {
  if (!firestoreDate) return "";
  // Handle both Timestamp and legacy Date objects
  const date = typeof (firestoreDate as { toDate?: () => Date }).toDate === "function"
    ? (firestoreDate as { toDate: () => Date }).toDate()
    : firestoreDate instanceof Date
    ? firestoreDate
    : new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export async function fetchBookings(spaceId?: string): Promise<Booking[]> {
  // Simple query without orderBy to avoid needing composite index
  const q = spaceId
    ? query(bookingsCol, where("spaceId", "==", spaceId))
    : query(bookingsCol);

  const snap = await getDocs(q);
  const bookings = snap.docs.map((d) => {
    const data = d.data();
    // Handle both string date and Timestamp date (for legacy data)
    const dateValue = typeof data.date === "string" ? data.date : toDateString(data.date);
    return {
      id: d.id,
      spaceId: data.spaceId ?? "",
      spaceName: data.spaceName ?? "",
      date: dateValue,
      startTime: data.startTime ?? "",
      endTime: data.endTime ?? "",
      title: data.title ?? "",
      customerName: data.customerName,
      customerEmail: data.customerEmail,
      ticketId: data.ticketId,
      status: data.status ?? "confirmed",
      source: data.source ?? "admin",
      notes: data.notes,
      createdAt: data.createdAt?.toDate?.() ?? new Date(),
      updatedAt: data.updatedAt?.toDate?.() ?? new Date(),
    } satisfies Booking;
  });

  // Sort by date and startTime in JavaScript
  return bookings.sort((a, b) => {
    if (a.date !== b.date) return a.date.localeCompare(b.date);
    return a.startTime.localeCompare(b.startTime);
  });
}

export async function fetchBookingsByDate(
  spaceId: string,
  dateString: string // YYYY-MM-DD format
): Promise<Booking[]> {
  // Fetch all bookings for space and filter by date
  const allBookings = await fetchBookings(spaceId);
  return allBookings.filter((b) => b.date === dateString);
}

export async function createBooking(input: BookingInput): Promise<string> {
  // Filter out undefined values - Firebase doesn't accept them
  const cleanInput = Object.fromEntries(
    Object.entries(input).filter(([, v]) => v !== undefined)
  );

  const docRef = await addDoc(bookingsCol, {
    ...cleanInput,
    // date is already a string in YYYY-MM-DD format
    status: input.status ?? "confirmed",
    source: input.source ?? "admin",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return docRef.id;
}

export async function updateBooking(
  id: string,
  input: Partial<BookingInput>
): Promise<void> {
  // Filter out undefined values
  const cleanInput = Object.fromEntries(
    Object.entries(input).filter(([, v]) => v !== undefined)
  );
  
  const docRef = doc(db, "bookings", id);
  await updateDoc(docRef, {
    ...cleanInput,
    // date is already a string in YYYY-MM-DD format
    updatedAt: serverTimestamp(),
  });
}

export async function deleteBooking(id: string): Promise<void> {
  const docRef = doc(db, "bookings", id);
  await deleteDoc(docRef);
}

export function isSlotBooked(
  bookings: Booking[],
  date: Date,
  time: string
): Booking | undefined {
  return bookings.find((b) => {
    const bookingDate = new Date(b.date);
    const sameDay =
      bookingDate.getFullYear() === date.getFullYear() &&
      bookingDate.getMonth() === date.getMonth() &&
      bookingDate.getDate() === date.getDate();

    if (!sameDay) return false;

    // Check if time falls within the booking
    const [timeHour, timeMin] = time.split(":").map(Number);
    const [startHour, startMin] = b.startTime.split(":").map(Number);
    const [endHour, endMin] = b.endTime.split(":").map(Number);

    const timeMinutes = timeHour * 60 + timeMin;
    const startMinutes = startHour * 60 + startMin;
    const endMinutes = endHour * 60 + endMin;

    return timeMinutes >= startMinutes && timeMinutes < endMinutes;
  });
}
