export interface UserProfile {
  uid: string;
  email: string;
  studentName: string;
  universityMajor: string;
  organization: string;
  supervisor: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  requiredHours: number;
  onboardingCompleted: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export type AttendanceDayStatus = "present" | "late" | "absent";

export interface AttendanceRecord {
  id: string; // YYYY-MM-DD
  date: string; // YYYY-MM-DD
  checkInAt: string | null; // ISO string
  checkOutAt: string | null; // ISO string
  durationMinutes: number;
  status: AttendanceDayStatus;
  lateMinutes?: number;
  note?: string;
  updatedAt?: string;
}

export type TaskStatus = "done" | "wip";

export interface TaskRecord {
  id: string;
  title: string;
  description: string;
  category: string;
  completionDate: string; // YYYY-MM-DD
  status: TaskStatus;
  responsibilities: string;
  tools: string;
  skills: string;
  challenges: string;
  attachmentName?: string | null;
  aiImprovedDescription?: string | null;
  createdAt: string;
  updatedAt: string;
}

export type CalendarEventType = "appointment" | "deadline";

export interface CalendarEvent {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  type: CalendarEventType;
  createdAt: string;
}

export type ReportType = "يومي" | "أسبوعي" | "شهري" | "نهائي";

export interface ReportRecord {
  id: string;
  reportType: ReportType;
  title: string;
  taskIds: string[];
  summary: string;
  skills: string[];
  challenges: string;
  completedHoursSnapshot: number;
  requiredHoursSnapshot: number;
  createdAt: string;
  updatedAt: string;
}
