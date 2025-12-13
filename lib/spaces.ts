import {
  collection,
  doc,
  getDocs,
  getDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  orderBy,
  query,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "./firestore";

export interface DayHours {
  open: string; // e.g. "09:00"
  close: string; // e.g. "18:00"
  closed: boolean;
}

export interface OpeningHours {
  monday: DayHours;
  tuesday: DayHours;
  wednesday: DayHours;
  thursday: DayHours;
  friday: DayHours;
  saturday: DayHours;
  sunday: DayHours;
}

export const DEFAULT_OPENING_HOURS: OpeningHours = {
  monday: { open: "00:00", close: "23:59", closed: false },
  tuesday: { open: "00:00", close: "23:59", closed: false },
  wednesday: { open: "00:00", close: "23:59", closed: false },
  thursday: { open: "00:00", close: "23:59", closed: false },
  friday: { open: "00:00", close: "23:59", closed: false },
  saturday: { open: "00:00", close: "23:59", closed: false },
  sunday: { open: "00:00", close: "23:59", closed: false },
};

export interface Space {
  id: string;
  name: string;
  studio69Involved: boolean;
  openingHours: OpeningHours;
  slotDurationMinutes: number; // booking slot duration, e.g. 60 for 1 hour
  createdAt: Date;
  updatedAt: Date;
}

export interface SpaceInput {
  name: string;
  studio69Involved: boolean;
  openingHours?: OpeningHours;
  slotDurationMinutes?: number;
}

const spacesCol = collection(db, "spaces");

export async function fetchSpaces(): Promise<Space[]> {
  const q = query(spacesCol, orderBy("name", "asc"));
  const snap = await getDocs(q);
  return snap.docs.map((d) => {
    const data = d.data();
    return {
      id: d.id,
      name: data.name ?? "",
      studio69Involved: data.studio69Involved ?? false,
      openingHours: data.openingHours ?? DEFAULT_OPENING_HOURS,
      slotDurationMinutes: data.slotDurationMinutes ?? 60,
      createdAt: data.createdAt?.toDate?.() ?? new Date(),
      updatedAt: data.updatedAt?.toDate?.() ?? new Date(),
    } satisfies Space;
  });
}

export async function fetchSpace(id: string): Promise<Space | null> {
  const ref = doc(db, "spaces", id);
  const snap = await getDoc(ref);

  if (!snap.exists()) return null;

  const data = snap.data();

  return {
    id: snap.id,
    name: data.name ?? "",
    studio69Involved: data.studio69Involved ?? false,
    openingHours: data.openingHours ?? DEFAULT_OPENING_HOURS,
    slotDurationMinutes: data.slotDurationMinutes ?? 60,
    createdAt: data.createdAt?.toDate?.() ?? new Date(),
    updatedAt: data.updatedAt?.toDate?.() ?? new Date(),
  } satisfies Space;
}

export async function createSpace(input: SpaceInput): Promise<string> {
  const docRef = await addDoc(spacesCol, {
    ...input,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return docRef.id;
}

export async function updateSpace(
  id: string,
  input: Partial<SpaceInput>
): Promise<void> {
  const docRef = doc(db, "spaces", id);
  await updateDoc(docRef, {
    ...input,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteSpace(id: string): Promise<void> {
  const docRef = doc(db, "spaces", id);
  await deleteDoc(docRef);
}
