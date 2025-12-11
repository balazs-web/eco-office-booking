import {
  collection,
  doc,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  orderBy,
  query,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "./firestore";

export interface Section {
  id: string;
  name: string;
  sortOrder: number;
  columns: 2 | 3 | 4;
  createdAt: Date;
  updatedAt: Date;
}

export interface SectionInput {
  name: string;
  sortOrder: number;
  columns?: 2 | 3 | 4;
}

const sectionsCol = collection(db, "sections");

export async function fetchSections(): Promise<Section[]> {
  const q = query(sectionsCol, orderBy("sortOrder", "asc"));
  const snap = await getDocs(q);
  return snap.docs.map((d) => {
    const data = d.data();
    return {
      id: d.id,
      name: data.name ?? "",
      sortOrder: data.sortOrder ?? 0,
      columns: data.columns ?? 3,
      createdAt: data.createdAt?.toDate?.() ?? new Date(),
      updatedAt: data.updatedAt?.toDate?.() ?? new Date(),
    } satisfies Section;
  });
}

export async function createSection(input: SectionInput): Promise<string> {
  const docRef = await addDoc(sectionsCol, {
    ...input,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return docRef.id;
}

export async function updateSection(
  id: string,
  input: Partial<SectionInput>
): Promise<void> {
  const docRef = doc(db, "sections", id);
  await updateDoc(docRef, {
    ...input,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteSection(id: string): Promise<void> {
  const docRef = doc(db, "sections", id);
  await deleteDoc(docRef);
}
