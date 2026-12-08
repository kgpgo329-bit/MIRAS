import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import { db } from "./client";
import type {
  AttendanceDayStatus,
  AttendanceRecord,
  CalendarEvent,
  ReportRecord,
  TaskRecord,
  UserProfile,
} from "@/types/miras";

function requireDb() {
  if (!db) {
    throw new Error("إعدادات Firebase غير مكتملة. تأكد من تعبئة ملف .env.local.");
  }
  return db;
}

/* ==================== User Profile ==================== */

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const firestore = requireDb();
  const snap = await getDoc(doc(firestore, "users", uid));
  if (!snap.exists()) return null;
  return { uid, ...(snap.data() as Omit<UserProfile, "uid">) };
}

export async function saveUserProfile(
  uid: string,
  data: Omit<UserProfile, "uid" | "createdAt" | "updatedAt">
): Promise<UserProfile> {
  const firestore = requireDb();
  const now = new Date().toISOString();
  const ref = doc(firestore, "users", uid);
  const existing = await getDoc(ref);
  const payload: Omit<UserProfile, "uid"> = {
    ...data,
    createdAt: existing.exists()
      ? (existing.data().createdAt as string | undefined) ?? now
      : now,
    updatedAt: now,
  };
  await setDoc(ref, payload, { merge: true });
  return { uid, ...payload };
}

export async function updateRequiredHours(uid: string, requiredHours: number): Promise<void> {
  const firestore = requireDb();
  await setDoc(
    doc(firestore, "users", uid),
    { requiredHours, updatedAt: new Date().toISOString() },
    { merge: true }
  );
}

/* ==================== Attendance ==================== */

export async function listAttendanceRecords(uid: string): Promise<AttendanceRecord[]> {
  const firestore = requireDb();
  const q = query(
    collection(firestore, "users", uid, "attendance"),
    orderBy("date", "desc")
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({
    id: d.id,
    ...(d.data() as Omit<AttendanceRecord, "id">),
  }));
}

export async function getAttendanceByDate(
  uid: string,
  dateKey: string
): Promise<AttendanceRecord | null> {
  const firestore = requireDb();
  const snap = await getDoc(doc(firestore, "users", uid, "attendance", dateKey));
  if (!snap.exists()) return null;
  return { id: snap.id, ...(snap.data() as Omit<AttendanceRecord, "id">) };
}

export async function recordCheckIn(
  uid: string,
  dateKey: string
): Promise<AttendanceRecord> {
  const firestore = requireDb();
  const nowDate = new Date();
  const nowIso = nowDate.toISOString();

  // Consider check-in after 08:15 local time as late
  const minutesFromMidnight = nowDate.getHours() * 60 + nowDate.getMinutes();
  const graceCutoffMinutes = 8 * 60 + 15;
  const isLate = minutesFromMidnight > graceCutoffMinutes;
  const lateMinutes = isLate ? minutesFromMidnight - graceCutoffMinutes : 0;
  const status: AttendanceDayStatus = isLate ? "late" : "present";

  const record: Omit<AttendanceRecord, "id"> = {
    date: dateKey,
    checkInAt: nowIso,
    checkOutAt: null,
    durationMinutes: 0,
    status,
    lateMinutes,
    updatedAt: nowIso,
  };

  await setDoc(doc(firestore, "users", uid, "attendance", dateKey), record, {
    merge: true,
  });
  return { id: dateKey, ...record };
}

export async function recordCheckOut(
  uid: string,
  dateKey: string
): Promise<AttendanceRecord> {
  const firestore = requireDb();
  const ref = doc(firestore, "users", uid, "attendance", dateKey);
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    throw new Error("لم يتم تسجيل الحضور لهذا اليوم بعد.");
  }
  const existing = snap.data() as Omit<AttendanceRecord, "id">;
  if (!existing.checkInAt) {
    throw new Error("وقت الحضور غير مسجل لهذا اليوم.");
  }

  const nowDate = new Date();
  const nowIso = nowDate.toISOString();
  const checkInMs = new Date(existing.checkInAt).getTime();
  const diffMinutes = Math.max(1, Math.round((nowDate.getTime() - checkInMs) / 60000));

  const updated: Partial<AttendanceRecord> = {
    checkOutAt: nowIso,
    durationMinutes: diffMinutes,
    updatedAt: nowIso,
  };

  await updateDoc(ref, updated);
  return {
    id: dateKey,
    ...existing,
    ...updated,
  };
}

/* ==================== Tasks ==================== */

export async function listTasks(uid: string): Promise<TaskRecord[]> {
  const firestore = requireDb();
  const q = query(
    collection(firestore, "users", uid, "tasks"),
    orderBy("completionDate", "desc")
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({
    id: d.id,
    ...(d.data() as Omit<TaskRecord, "id">),
  }));
}

export async function getTaskById(uid: string, taskId: string): Promise<TaskRecord | null> {
  const firestore = requireDb();
  const snap = await getDoc(doc(firestore, "users", uid, "tasks", taskId));
  if (!snap.exists()) return null;
  return { id: snap.id, ...(snap.data() as Omit<TaskRecord, "id">) };
}

export async function createTask(
  uid: string,
  data: Omit<TaskRecord, "id" | "createdAt" | "updatedAt">
): Promise<TaskRecord> {
  const firestore = requireDb();
  const now = new Date().toISOString();
  const payload = {
    ...data,
    createdAt: now,
    updatedAt: now,
  };
  const docRef = await addDoc(collection(firestore, "users", uid, "tasks"), payload);
  return { id: docRef.id, ...payload };
}

export async function updateTask(
  uid: string,
  taskId: string,
  data: Partial<Omit<TaskRecord, "id" | "createdAt">>
): Promise<void> {
  const firestore = requireDb();
  await updateDoc(doc(firestore, "users", uid, "tasks", taskId), {
    ...data,
    updatedAt: new Date().toISOString(),
  });
}

export async function deleteTask(uid: string, taskId: string): Promise<void> {
  const firestore = requireDb();
  await deleteDoc(doc(firestore, "users", uid, "tasks", taskId));
}

/* ==================== Calendar Events ==================== */

export async function listEvents(uid: string): Promise<CalendarEvent[]> {
  const firestore = requireDb();
  const q = query(
    collection(firestore, "users", uid, "events"),
    orderBy("date", "asc")
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({
    id: d.id,
    ...(d.data() as Omit<CalendarEvent, "id">),
  }));
}

export async function createEvent(
  uid: string,
  data: Omit<CalendarEvent, "id" | "createdAt">
): Promise<CalendarEvent> {
  const firestore = requireDb();
  const now = new Date().toISOString();
  const payload = { ...data, createdAt: now };
  const docRef = await addDoc(collection(firestore, "users", uid, "events"), payload);
  return { id: docRef.id, ...payload };
}

export async function deleteEvent(uid: string, eventId: string): Promise<void> {
  const firestore = requireDb();
  await deleteDoc(doc(firestore, "users", uid, "events", eventId));
}

/* ==================== Reports ==================== */

export async function listReports(uid: string): Promise<ReportRecord[]> {
  const firestore = requireDb();
  const q = query(
    collection(firestore, "users", uid, "reports"),
    orderBy("createdAt", "desc")
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({
    id: d.id,
    ...(d.data() as Omit<ReportRecord, "id">),
  }));
}

export async function getReportById(
  uid: string,
  reportId: string
): Promise<ReportRecord | null> {
  const firestore = requireDb();
  const snap = await getDoc(doc(firestore, "users", uid, "reports", reportId));
  if (!snap.exists()) return null;
  return { id: snap.id, ...(snap.data() as Omit<ReportRecord, "id">) };
}

export async function createReport(
  uid: string,
  data: Omit<ReportRecord, "id" | "createdAt" | "updatedAt">
): Promise<ReportRecord> {
  const firestore = requireDb();
  const now = new Date().toISOString();
  const payload = { ...data, createdAt: now, updatedAt: now };
  const docRef = await addDoc(collection(firestore, "users", uid, "reports"), payload);
  return { id: docRef.id, ...payload };
}

export async function updateReport(
  uid: string,
  reportId: string,
  data: Partial<Omit<ReportRecord, "id" | "createdAt">>
): Promise<void> {
  const firestore = requireDb();
  await updateDoc(doc(firestore, "users", uid, "reports", reportId), {
    ...data,
    updatedAt: new Date().toISOString(),
  });
}
