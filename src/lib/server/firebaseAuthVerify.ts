interface VerifiedFirebaseUser {
  uid: string;
  email: string;
}

interface FirestoreFieldValue {
  stringValue?: string;
  integerValue?: string;
  doubleValue?: number;
}

interface FirestoreDocument {
  name: string;
  fields?: Record<string, FirestoreFieldValue>;
}

export interface ServerTaskInput {
  id: string;
  title: string;
  description: string;
  category: string;
  completionDate: string;
  status: string;
  responsibilities: string;
  tools: string;
  skills: string;
  challenges: string;
}

export interface ServerTrainingProfile {
  studentName: string;
  universityMajor: string;
  organization: string;
  supervisor: string;
  startDate: string;
  endDate: string;
  requiredHours: number | null;
}

export class FirebaseServerError extends Error {
  status: number;
  constructor(message: string, status = 503) {
    super(message);
    this.name = "FirebaseServerError";
    this.status = status;
  }
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs = 15000
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal, cache: "no-store" });
  } catch (err: unknown) {
    if (err instanceof Error && err.name === "AbortError") {
      throw new FirebaseServerError(
        "انتهت مهلة الاتصال بخدمات Firebase. يرجى المحاولة مجدداً.",
        504
      );
    }
    throw new FirebaseServerError(
      "تعذر الاتصال بخدمات Firebase. تحقق من الاتصال بالإنترنت.",
      503
    );
  } finally {
    clearTimeout(timer);
  }
}

export async function verifyFirebaseIdToken(
  authHeader: string | null
): Promise<{ user: VerifiedFirebaseUser; idToken: string }> {
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    throw new Error("UNAUTHORIZED");
  }

  const idToken = authHeader.slice("Bearer ".length).trim();
  if (!idToken) {
    throw new Error("UNAUTHORIZED");
  }

  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  if (!apiKey) {
    throw new FirebaseServerError("إعدادات Firebase غير مكتملة على الخادم.", 500);
  }

  const res = await fetchWithTimeout(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken }),
    }
  );

  if (!res.ok) {
    throw new Error("UNAUTHORIZED");
  }

  const data = (await res.json()) as {
    users?: Array<{ localId: string; email?: string }>;
  };
  const found = data.users?.[0];
  if (!found?.localId) {
    throw new Error("UNAUTHORIZED");
  }

  return {
    user: { uid: found.localId, email: found.email ?? "" },
    idToken,
  };
}

function readStr(
  fields: Record<string, FirestoreFieldValue> | undefined,
  key: string
): string {
  return fields?.[key]?.stringValue ?? "";
}

function readNum(
  fields: Record<string, FirestoreFieldValue> | undefined,
  key: string
): number | null {
  const f = fields?.[key];
  if (!f) return null;
  if (typeof f.doubleValue === "number") return f.doubleValue;
  if (f.integerValue !== undefined) {
    const parsed = Number(f.integerValue);
    return Number.isNaN(parsed) ? null : parsed;
  }
  return null;
}

export async function fetchUserTrainingProfile(
  uid: string,
  idToken: string
): Promise<ServerTrainingProfile | null> {
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  if (!projectId) {
    throw new FirebaseServerError("معرّف مشروع Firebase غير مضبوط.", 500);
  }

  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    projectId
  )}/databases/(default)/documents/users/${encodeURIComponent(uid)}`;

  const res = await fetchWithTimeout(url, {
    headers: { Authorization: `Bearer ${idToken}` },
  });

  if (!res.ok) return null;
  const doc = (await res.json()) as FirestoreDocument;
  const f = doc.fields;
  if (!f) return null;

  return {
    studentName: readStr(f, "studentName"),
    universityMajor: readStr(f, "universityMajor"),
    organization: readStr(f, "organization"),
    supervisor: readStr(f, "supervisor"),
    startDate: readStr(f, "startDate"),
    endDate: readStr(f, "endDate"),
    requiredHours: readNum(f, "requiredHours"),
  };
}

export async function fetchUserTasksByIds(
  uid: string,
  idToken: string,
  taskIds: string[]
): Promise<ServerTaskInput[]> {
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  if (!projectId) {
    throw new FirebaseServerError("معرّف مشروع Firebase غير مضبوط.", 500);
  }

  const results = await Promise.all(
    taskIds.map(async (taskId): Promise<ServerTaskInput | null> => {
      const safeId = encodeURIComponent(taskId);
      const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
        projectId
      )}/databases/(default)/documents/users/${encodeURIComponent(uid)}/tasks/${safeId}`;

      const res = await fetchWithTimeout(url, {
        headers: { Authorization: `Bearer ${idToken}` },
      });

      if (!res.ok) return null;
      const doc = (await res.json()) as FirestoreDocument;
      const f = doc.fields;
      return {
        id: taskId,
        title: readStr(f, "title"),
        description: readStr(f, "description"),
        category: readStr(f, "category"),
        completionDate: readStr(f, "completionDate"),
        status: readStr(f, "status"),
        responsibilities: readStr(f, "responsibilities"),
        tools: readStr(f, "tools"),
        skills: readStr(f, "skills"),
        challenges: readStr(f, "challenges"),
      };
    })
  );

  return results.filter((t): t is ServerTaskInput => t !== null);
}
