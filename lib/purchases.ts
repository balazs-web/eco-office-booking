import {
  addDoc,
  collection,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
  where,
  doc,
} from "firebase/firestore";
import { db } from "./firestore";

export type PurchaseStatus = "pending" | "success" | "fail" | "timeout" | "cancel";

export interface Purchase {
  id: string;
  orderRef: string;
  ticketId: string;
  ticketTitle: string;
  unitPrice: number;
  quantity: number;
  total: number;
  currency: string;
  customerName?: string;
  customerEmail: string;
  status: PurchaseStatus;
  transactionId?: string;
  responseCode?: string;
  bookingId?: string;
  bookingSpaceId?: string;
  bookingSpaceName?: string;
  bookingDate?: string; // YYYY-MM-DD
  bookingStartTime?: string; // HH:mm
  bookingEndTime?: string; // HH:mm
  bookingSlotCount?: number;
  bookingDurationMinutes?: number;
  ipnData?: unknown;
  createdAt: Date;
  updatedAt: Date;
}

export interface PurchaseCreateInput {
  orderRef: string;
  ticketId: string;
  ticketTitle: string;
  unitPrice: number;
  quantity: number;
  total: number;
  currency: string;
  customerName?: string;
  customerEmail: string;
  status: PurchaseStatus;
  bookingSpaceId?: string;
  bookingSpaceName?: string;
  bookingDate?: string;
  bookingStartTime?: string;
  bookingEndTime?: string;
  bookingSlotCount?: number;
  bookingDurationMinutes?: number;
}

const purchasesCol = collection(db, "purchases");

export async function createPurchase(input: PurchaseCreateInput): Promise<string> {
  const cleanInput = Object.fromEntries(
    Object.entries(input).filter(([, v]) => v !== undefined)
  );

  const docRef = await addDoc(purchasesCol, {
    ...cleanInput,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return docRef.id;
}

export async function updatePurchase(
  id: string,
  input: Partial<
    Omit<Purchase, "id" | "createdAt" | "updatedAt"> & {
      createdAt?: Timestamp;
      updatedAt?: Timestamp;
    }
  >
): Promise<void> {
  const ref = doc(db, "purchases", id);

  const cleanInput = Object.fromEntries(
    Object.entries(input).filter(([, v]) => v !== undefined)
  );

  await updateDoc(ref, {
    ...cleanInput,
    updatedAt: serverTimestamp(),
  });
}

export async function findPurchasesByTransactionId(
  transactionId: string
): Promise<Purchase[]> {
  const q = query(purchasesCol, where("transactionId", "==", transactionId));
  const snap = await getDocs(q);

  return snap.docs.map((d) => {
    const data = d.data() as any;

    return {
      id: d.id,
      orderRef: data.orderRef,
      ticketId: data.ticketId,
      ticketTitle: data.ticketTitle,
      unitPrice: data.unitPrice,
      quantity: data.quantity,
      total: data.total,
      currency: data.currency,
      customerName: data.customerName,
      customerEmail: data.customerEmail,
      status: data.status,
      transactionId: data.transactionId,
      responseCode: data.responseCode,
      bookingId: data.bookingId,
      bookingSpaceId: data.bookingSpaceId,
      bookingSpaceName: data.bookingSpaceName,
      bookingDate: data.bookingDate,
      bookingStartTime: data.bookingStartTime,
      bookingEndTime: data.bookingEndTime,
      bookingSlotCount: data.bookingSlotCount,
      bookingDurationMinutes: data.bookingDurationMinutes,
      ipnData: data.ipnData,
      createdAt: data.createdAt?.toDate?.() ?? new Date(),
      updatedAt: data.updatedAt?.toDate?.() ?? new Date(),
    } satisfies Purchase;
  });
}

export async function findPurchasesByOrderRef(orderRef: string): Promise<Purchase[]> {
  const q = query(purchasesCol, where("orderRef", "==", orderRef));
  const snap = await getDocs(q);

  return snap.docs.map((d) => {
    const data = d.data() as any;

    return {
      id: d.id,
      orderRef: data.orderRef,
      ticketId: data.ticketId,
      ticketTitle: data.ticketTitle,
      unitPrice: data.unitPrice,
      quantity: data.quantity,
      total: data.total,
      currency: data.currency,
      customerName: data.customerName,
      customerEmail: data.customerEmail,
      status: data.status,
      transactionId: data.transactionId,
      responseCode: data.responseCode,
      bookingId: data.bookingId,
      bookingSpaceId: data.bookingSpaceId,
      bookingSpaceName: data.bookingSpaceName,
      bookingDate: data.bookingDate,
      bookingStartTime: data.bookingStartTime,
      bookingEndTime: data.bookingEndTime,
      bookingSlotCount: data.bookingSlotCount,
      bookingDurationMinutes: data.bookingDurationMinutes,
      ipnData: data.ipnData,
      createdAt: data.createdAt?.toDate?.() ?? new Date(),
      updatedAt: data.updatedAt?.toDate?.() ?? new Date(),
    } satisfies Purchase;
  });
}

export async function fetchPurchases(): Promise<Purchase[]> {
  const q = query(purchasesCol, orderBy("createdAt", "desc"));
  const snap = await getDocs(q);

  return snap.docs.map((d) => {
    const data = d.data() as any;

    return {
      id: d.id,
      orderRef: data.orderRef,
      ticketId: data.ticketId,
      ticketTitle: data.ticketTitle,
      unitPrice: data.unitPrice,
      quantity: data.quantity,
      total: data.total,
      currency: data.currency,
      customerName: data.customerName,
      customerEmail: data.customerEmail,
      status: data.status,
      transactionId: data.transactionId,
      responseCode: data.responseCode,
      bookingId: data.bookingId,
      bookingSpaceId: data.bookingSpaceId,
      bookingSpaceName: data.bookingSpaceName,
      bookingDate: data.bookingDate,
      bookingStartTime: data.bookingStartTime,
      bookingEndTime: data.bookingEndTime,
      bookingSlotCount: data.bookingSlotCount,
      bookingDurationMinutes: data.bookingDurationMinutes,
      ipnData: data.ipnData,
      createdAt: data.createdAt?.toDate?.() ?? new Date(),
      updatedAt: data.updatedAt?.toDate?.() ?? new Date(),
    } satisfies Purchase;
  });
}
