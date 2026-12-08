"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/components/AuthContext";
import { BottomNav } from "@/components/BottomNav";
import { MaterialIcon } from "@/components/MaterialIcon";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { StatusFeedback } from "@/components/StatusFeedback";
import {
  createEvent,
  deleteEvent,
  listAttendanceRecords,
  listEvents,
  listTasks,
} from "@/lib/firebase/firestore";
import {
  formatArabicFullDate,
  formatArabicMonthYear,
  formatArabicShortDate,
  getLocalDateKey,
  minutesToHoursDecimal,
  toArabicDigits,
} from "@/lib/formatters";
import type { AttendanceRecord, CalendarEvent, TaskRecord } from "@/types/miras";

interface CalendarCell {
  dateKey: string;
  dayNumber: number;
  inCurrentMonth: boolean;
}

function buildMonthGrid(year: number, monthIndex: number): CalendarCell[] {
  const firstDayOfMonth = new Date(year, monthIndex, 1);
  const startWeekday = firstDayOfMonth.getDay(); // 0 = Sunday
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const prevMonthDays = new Date(year, monthIndex, 0).getDate();

  const cells: CalendarCell[] = [];

  for (let i = startWeekday - 1; i >= 0; i--) {
    const dayNum = prevMonthDays - i;
    const prevDate = new Date(year, monthIndex - 1, dayNum);
    cells.push({
      dateKey: getLocalDateKey(prevDate),
      dayNumber: dayNum,
      inCurrentMonth: false,
    });
  }

  for (let d = 1; d <= daysInMonth; d++) {
    const cur = new Date(year, monthIndex, d);
    cells.push({
      dateKey: getLocalDateKey(cur),
      dayNumber: d,
      inCurrentMonth: true,
    });
  }

  const remainder = cells.length % 7;
  if (remainder !== 0) {
    const needed = 7 - remainder;
    for (let i = 1; i <= needed; i++) {
      const nextDate = new Date(year, monthIndex + 1, i);
      cells.push({
        dateKey: getLocalDateKey(nextDate),
        dayNumber: i,
        inCurrentMonth: false,
      });
    }
  }

  return cells;
}

function HomeCalendarContent() {
  const { user, profile } = useAuth();
  const todayDate = useMemo(() => new Date(), []);
  const todayKey = useMemo(() => getLocalDateKey(todayDate), [todayDate]);

  const [viewYear, setViewYear] = useState(todayDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(todayDate.getMonth());
  const [selectedDateKey, setSelectedDateKey] = useState(todayKey);

  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [tasks, setTasks] = useState<TaskRecord[]>([]);
  const [loadingData, setLoadingData] = useState(true);

  const [modalType, setModalType] = useState<"appointment" | "deadline" | null>(null);
  const [modalTitleInput, setModalTitleInput] = useState("");
  const [modalDateInput, setModalDateInput] = useState(todayKey);
  const [savingEvent, setSavingEvent] = useState(false);
  const [feedback, setFeedback] = useState<{
    variant: "success" | "error";
    message: string;
  } | null>(null);

  const loadDashboardData = useCallback(async () => {
    if (!user) return;
    setLoadingData(true);
    try {
      const [attList, evList, taskList] = await Promise.all([
        listAttendanceRecords(user.uid),
        listEvents(user.uid),
        listTasks(user.uid),
      ]);
      setAttendance(attList);
      setEvents(evList);
      setTasks(taskList);
    } catch {
      setFeedback({
        variant: "error",
        message: "تعذر تحميل بعض بيانات الرئيسية من Firestore.",
      });
    } finally {
      setLoadingData(false);
    }
  }, [user]);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  const targetHours = profile?.requiredHours || 240;
  const { completedHours, remainingHours, percent } = useMemo(() => {
    const totalMins = attendance.reduce((s, r) => s + (r.durationMinutes || 0), 0);
    const done = minutesToHoursDecimal(totalMins);
    const pct = Math.min(100, Math.round((done / targetHours) * 100));
    const rem = Math.max(0, Math.round((targetHours - done) * 10) / 10);
    return { completedHours: done, remainingHours: rem, percent: pct };
  }, [attendance, targetHours]);

  const calendarCells = useMemo(
    () => buildMonthGrid(viewYear, viewMonth),
    [viewYear, viewMonth]
  );

  const attendanceByDate = useMemo(() => {
    const map = new Map<string, AttendanceRecord>();
    attendance.forEach((rec) => map.set(rec.date, rec));
    return map;
  }, [attendance]);

  const eventsByDate = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    events.forEach((ev) => {
      const arr = map.get(ev.date) ?? [];
      arr.push(ev);
      map.set(ev.date, arr);
    });
    return map;
  }, [events]);

  const selectedDayAttendance = attendanceByDate.get(selectedDateKey);
  const selectedDayEvents = eventsByDate.get(selectedDateKey) ?? [];
  const selectedDayTasks = tasks.filter((t) => t.completionDate === selectedDateKey);

  const nearestEvent = useMemo(
    () => events.find((e) => e.date >= todayKey) ?? null,
    [events, todayKey]
  );

  const upcomingEvents = useMemo(
    () => events.filter((e) => e.date >= todayKey).slice(0, 4),
    [events, todayKey]
  );

  function shiftMonth(delta: number) {
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  }

  function getCellClass(cell: CalendarCell) {
    const isSelected = cell.dateKey === selectedDateKey;
    const base = "py-gutter-xs rounded text-body-sm transition duration-state-change";
    if (isSelected) {
      return `${base} bg-light-primary text-light-on-primary font-title ring-2 ring-light-secondary`;
    }
    const dayEvents = eventsByDate.get(cell.dateKey);
    if (dayEvents?.some((e) => e.type === "deadline")) {
      return `${base} bg-warning-container text-on-warning-container font-label`;
    }
    if (dayEvents && dayEvents.length > 0) {
      return `${base} bg-light-secondary-container text-light-on-secondary-container font-label`;
    }
    const rec = attendanceByDate.get(cell.dateKey);
    if (rec?.status === "present") {
      return `${base} bg-success-container text-on-success-container font-label`;
    }
    if (rec?.status === "late") {
      return `${base} bg-warning-container text-on-warning-container font-label`;
    }
    if (rec?.status === "absent") {
      return `${base} bg-light-error-container text-light-on-error-container font-label`;
    }
    if (cell.dateKey === todayKey) {
      return `${base} bg-light-primary-container text-light-on-primary-container font-title`;
    }
    return `${base} hover:bg-light-surface-container-low text-light-on-surface`;
  }

  async function handleSaveQuickEvent(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!user || !modalType || savingEvent) return;
    const trimmed = modalTitleInput.trim();
    if (!trimmed) return;

    setSavingEvent(true);
    try {
      const created = await createEvent(user.uid, {
        title: trimmed,
        date: modalDateInput,
        type: modalType,
      });
      setEvents((prev) =>
        [...prev, created].sort((a, b) => a.date.localeCompare(b.date))
      );
      setSelectedDateKey(modalDateInput);
      setModalTitleInput("");
      setModalType(null);
      setFeedback({
        variant: "success",
        message: "تم حفظ الموعد في التقويم بنجاح.",
      });
    } catch {
      setFeedback({
        variant: "error",
        message: "تعذر حفظ الموعد في Firestore.",
      });
    } finally {
      setSavingEvent(false);
    }
  }

  async function handleDeleteEvent(eventId: string) {
    if (!user) return;
    try {
      await deleteEvent(user.uid, eventId);
      setEvents((prev) => prev.filter((e) => e.id !== eventId));
    } catch {
      setFeedback({
        variant: "error",
        message: "تعذر حذف الموعد.",
      });
    }
  }

  return (
    <AppShell withBottomNav>
      {/* App Header */}
      <header className="px-page-margin pt-gutter-xl pb-gutter-md flex items-center justify-between">
        <div className="flex flex-col gap-gutter-xs">
          <span className="font-body text-body-sm text-light-on-surface-variant">
            {formatArabicFullDate(todayKey)}
          </span>
          <h1 className="font-headline text-headline-md text-light-primary">
            أهلاً، {profile?.studentName || "متدرب مِراس"}
          </h1>
          <div className="flex items-center gap-gutter-xs text-light-on-surface-variant">
            <MaterialIcon name="apartment" className="text-title-sm text-light-secondary" />
            <span className="font-label text-label-md">
              {profile?.organization || "جهة التدريب"}
            </span>
          </div>
        </div>
        <Link
          href="/training-setup"
          aria-label="إعدادات التدريب"
          className="w-10 h-10 rounded-full bg-light-surface-container-lowest border border-light-outline-variant flex items-center justify-center text-light-primary hover:bg-light-surface-container-low transition duration-state-change"
        >
          <MaterialIcon name="tune" className="text-title-lg" />
        </Link>
      </header>

      <main className="px-page-margin flex flex-col gap-gutter-lg">
        {feedback && (
          <StatusFeedback variant={feedback.variant} message={feedback.message} />
        )}

        {/* Training Alert / Next Event Banner */}
        <section
          aria-label="تنبيهات الأيام التدريبية"
          className="rounded-md bg-warning-container border border-light-outline-variant px-gutter-lg py-gutter-md flex items-center justify-between gap-gutter-md"
        >
          <div className="flex items-center gap-gutter-sm">
            <MaterialIcon
              name="notifications_active"
              className="text-title-lg text-on-warning-container shrink-0"
            />
            <div className="flex flex-col">
              <span className="font-title text-title-sm text-on-warning-container">
                {nearestEvent ? nearestEvent.title : "جاهز لتوثيق يومك التدريبي"}
              </span>
              <span className="font-body text-body-sm text-on-warning-container">
                {nearestEvent
                  ? `الموعد القادم: ${formatArabicFullDate(nearestEvent.date)}`
                  : tasks.length > 0
                    ? `لديك ${toArabicDigits(tasks.length)} مهام موثقة جاهزة للتقرير`
                    : "ابدأ بتسجيل حضورك وتوثيق أول مهمة اليوم"}
              </span>
            </div>
          </div>
          <Link
            href={tasks.length > 0 ? "/ai-assistant" : "/add-task"}
            className="px-gutter-md py-gutter-xs rounded-full bg-light-surface-container-lowest text-on-warning-container font-label text-label-sm shrink-0 hover:opacity-90"
          >
            {tasks.length > 0 ? "تجهيز" : "إضافة"}
          </Link>
        </section>

        {/* Training Progress Summary */}
        <section
          aria-label="ملخص التقدم في التدريب"
          className="bg-light-primary text-light-on-primary rounded-md p-gutter-xl flex flex-col gap-gutter-md"
        >
          <div className="flex items-center justify-between">
            <span className="font-label text-label-md text-light-primary-container">
              ملخص التقدم في التدريب
            </span>
            <span className="font-title text-title-md text-dark-secondary tabular-nums">
              {toArabicDigits(percent)}٪
            </span>
          </div>

          <div
            className="w-full h-2.5 rounded-full bg-light-tertiary overflow-hidden"
            role="progressbar"
            aria-valuenow={percent}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="h-full bg-dark-secondary rounded-full transition duration-surface-enter"
              style={{ width: `${percent}%` }}
            />
          </div>

          <div className="grid grid-cols-2 gap-gutter-md pt-gutter-xs">
            <div className="bg-light-tertiary/30 rounded px-gutter-md py-gutter-sm flex flex-col">
              <span className="font-label text-label-sm text-light-primary-container">
                الساعات المنجزة
              </span>
              <span className="font-title text-title-lg text-light-on-primary tabular-nums">
                {toArabicDigits(completedHours)} ساعة
              </span>
            </div>
            <div className="bg-light-tertiary/30 rounded px-gutter-md py-gutter-sm flex flex-col">
              <span className="font-label text-label-sm text-light-primary-container">
                الساعات المتبقية
              </span>
              <span className="font-title text-title-lg text-light-on-primary tabular-nums">
                {toArabicDigits(remainingHours)} ساعة
              </span>
            </div>
          </div>
        </section>

        {/* Quick Actions Row */}
        <section aria-label="إجراءات سريعة" className="grid grid-cols-3 gap-gutter-sm">
          <button
            type="button"
            onClick={() => {
              setModalDateInput(selectedDateKey);
              setModalType("appointment");
            }}
            className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md py-gutter-md px-gutter-sm flex flex-col items-center gap-gutter-xs hover:bg-light-surface-container-low transition duration-state-change"
          >
            <MaterialIcon name="event_available" className="text-title-lg text-light-secondary" />
            <span className="font-label text-label-sm text-light-on-surface text-center">
              إضافة موعد
            </span>
          </button>
          <Link
            href="/add-task"
            className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md py-gutter-md px-gutter-sm flex flex-col items-center gap-gutter-xs hover:bg-light-surface-container-low transition duration-state-change"
          >
            <MaterialIcon name="add_task" className="text-title-lg text-light-primary" />
            <span className="font-label text-label-sm text-light-on-surface text-center">
              إضافة مهمة
            </span>
          </Link>
          <button
            type="button"
            onClick={() => {
              setModalDateInput(selectedDateKey);
              setModalType("deadline");
            }}
            className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md py-gutter-md px-gutter-sm flex flex-col items-center gap-gutter-xs hover:bg-light-surface-container-low transition duration-state-change"
          >
            <MaterialIcon name="flag" className="text-title-lg text-warning" />
            <span className="font-label text-label-sm text-light-on-surface text-center">
              تاريخ التسليم
            </span>
          </button>
        </section>

        {/* Interactive Monthly Calendar */}
        <section
          aria-label="التقويم الشهري"
          className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-title text-title-md text-light-on-surface">
              {formatArabicMonthYear(viewYear, viewMonth)}
            </h2>
            <div className="flex items-center gap-gutter-xs">
              <button
                type="button"
                aria-label="الشهر السابق"
                onClick={() => shiftMonth(-1)}
                className="w-8 h-8 rounded-full hover:bg-light-surface-container-low flex items-center justify-center text-light-on-surface-variant"
              >
                <MaterialIcon name="chevron_right" className="text-title-md" />
              </button>
              <button
                type="button"
                aria-label="الشهر التالي"
                onClick={() => shiftMonth(1)}
                className="w-8 h-8 rounded-full hover:bg-light-surface-container-low flex items-center justify-center text-light-on-surface-variant"
              >
                <MaterialIcon name="chevron_left" className="text-title-md" />
              </button>
            </div>
          </div>

          {/* Weekdays */}
          <div className="grid grid-cols-7 text-center text-label-sm text-light-on-surface-variant font-label">
            <span>أحد</span>
            <span>إثنين</span>
            <span>ثلاثاء</span>
            <span>أربعاء</span>
            <span>خميس</span>
            <span>جمعة</span>
            <span>سبت</span>
          </div>

          {/* Calendar Days */}
          <div className="grid grid-cols-7 gap-gutter-xs text-center tabular-nums">
            {calendarCells.map((cell) =>
              cell.inCurrentMonth ? (
                <button
                  key={cell.dateKey}
                  type="button"
                  onClick={() => setSelectedDateKey(cell.dateKey)}
                  className={getCellClass(cell)}
                >
                  {toArabicDigits(cell.dayNumber)}
                </button>
              ) : (
                <span
                  key={cell.dateKey}
                  className="py-gutter-xs text-body-sm text-light-on-surface-variant"
                >
                  {toArabicDigits(cell.dayNumber)}
                </span>
              )
            )}
          </div>

          {/* Selected Day Details */}
          <div className="pt-gutter-sm border-t border-light-outline-variant flex items-center justify-between gap-gutter-sm">
            <div className="flex flex-col">
              <span className="font-title text-title-sm text-light-on-surface">
                {selectedDateKey === todayKey ? "اليوم — " : ""}
                {formatArabicFullDate(selectedDateKey)}
              </span>
              <span className="font-body text-body-sm text-light-on-surface-variant">
                {selectedDayEvents.length > 0
                  ? selectedDayEvents.map((e) => e.title).join(" • ")
                  : selectedDayTasks.length > 0
                    ? `تم توثيق ${toArabicDigits(selectedDayTasks.length)} مهمة في هذا اليوم`
                    : selectedDayAttendance
                      ? `سجل الحضور: ${toArabicDigits(minutesToHoursDecimal(selectedDayAttendance.durationMinutes))} ساعة`
                      : "لا توجد مواعيد أو مهام مسجلة في هذا اليوم"}
              </span>
            </div>
            <span className="text-label-sm px-gutter-sm py-gutter-xs rounded-full bg-light-secondary-container text-light-on-secondary-container font-label shrink-0">
              {selectedDayEvents.length > 0
                ? selectedDayEvents[0].type === "deadline"
                  ? "موعد تسليم"
                  : "موعد"
                : selectedDayAttendance
                  ? "حضور مسجل"
                  : "يوم تدريبي"}
            </span>
          </div>
        </section>

        {/* Upcoming Tasks & Appointments */}
        <section aria-label="المهام والمواعيد القادمة" className="flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between">
            <h2 className="font-title text-title-md text-light-on-surface">
              المهام والمواعيد القادمة
            </h2>
            <Link
              href="/tasks"
              className="font-label text-label-md text-light-secondary hover:underline"
            >
              عرض الكل
            </Link>
          </div>

          {loadingData ? (
            <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg text-center font-body text-body-sm text-light-on-surface-variant">
              جارٍ تحميل المواعيد والمهام...
            </div>
          ) : upcomingEvents.length > 0 || tasks.length > 0 ? (
            <div className="flex flex-col gap-gutter-sm">
              {upcomingEvents.map((item) => {
                const isDeadline = item.type === "deadline";
                return (
                  <div
                    key={item.id}
                    className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex items-center justify-between gap-gutter-md"
                  >
                    <div className="flex items-center gap-gutter-md">
                      <span
                        className={`w-10 h-10 rounded flex items-center justify-center shrink-0 ${
                          isDeadline
                            ? "bg-warning-container text-on-warning-container"
                            : "bg-light-secondary-container text-light-on-secondary-container"
                        }`}
                      >
                        <MaterialIcon
                          name={isDeadline ? "flag" : "event_available"}
                          className="text-title-lg"
                        />
                      </span>
                      <div className="flex flex-col">
                        <h3 className="font-title text-title-sm text-light-on-surface">
                          {item.title}
                        </h3>
                        <p className="font-body text-body-sm text-light-on-surface-variant">
                          {formatArabicFullDate(item.date)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-gutter-xs shrink-0">
                      <span
                        className={`text-label-sm px-gutter-sm py-gutter-xs rounded-full font-label ${
                          isDeadline
                            ? "bg-warning-container text-on-warning-container"
                            : "bg-light-secondary-container text-light-on-secondary-container"
                        }`}
                      >
                        {isDeadline ? "تسليم" : "موعد"}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDeleteEvent(item.id)}
                        aria-label="حذف الموعد"
                        className="text-light-on-surface-variant hover:text-light-error p-gutter-xs"
                      >
                        <MaterialIcon name="delete" className="text-title-sm" />
                      </button>
                    </div>
                  </div>
                );
              })}

              {tasks.slice(0, 2).map((task) => (
                <Link
                  key={task.id}
                  href={`/add-task?id=${task.id}`}
                  className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex items-center justify-between gap-gutter-md hover:bg-light-surface-container-low transition duration-state-change"
                >
                  <div className="flex items-center gap-gutter-md">
                    <span className="w-10 h-10 rounded bg-light-primary-container text-light-on-primary-container flex items-center justify-center shrink-0">
                      <MaterialIcon name="task_alt" className="text-title-lg" />
                    </span>
                    <div className="flex flex-col">
                      <h3 className="font-title text-title-sm text-light-on-surface">
                        {task.title}
                      </h3>
                      <p className="font-body text-body-sm text-light-on-surface-variant">
                        {task.category} • {formatArabicShortDate(task.completionDate)}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`text-label-sm px-gutter-sm py-gutter-xs rounded-full font-label shrink-0 ${
                      task.status === "done"
                        ? "bg-success-container text-on-success-container"
                        : "bg-warning-container text-on-warning-container"
                    }`}
                  >
                    {task.status === "done" ? "مكتملة" : "قيد التنفيذ"}
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-xl flex flex-col items-center text-center gap-gutter-xs">
              <MaterialIcon name="event_note" className="text-title-lg text-light-outline" />
              <p className="font-body text-body-sm text-light-on-surface-variant">
                لا توجد مهام أو مواعيد قادمة بعد. استخدم أزرار الإجراءات السريعة أعلاه للإضافة.
              </p>
            </div>
          )}
        </section>
      </main>

      {/* Quick Add Modal */}
      {modalType && (
        <div
          className="fixed inset-0 z-50 bg-light-on-surface/40 flex items-end justify-center p-gutter-md"
          role="dialog"
          aria-modal="true"
          aria-labelledby="quickModalTitle"
        >
          <form
            onSubmit={handleSaveQuickEvent}
            className="w-full max-w-md bg-light-surface-container-lowest rounded-lg p-gutter-xl flex flex-col gap-gutter-md border border-light-outline-variant"
          >
            <div className="flex items-center justify-between">
              <h3 id="quickModalTitle" className="font-title text-title-md text-light-primary">
                إضافة {modalType === "deadline" ? "تاريخ تسليم" : "موعد تدريبي"}
              </h3>
              <button
                type="button"
                onClick={() => setModalType(null)}
                aria-label="إغلاق"
                className="text-light-on-surface-variant hover:text-light-on-surface"
              >
                <MaterialIcon name="close" />
              </button>
            </div>
            <input
              type="text"
              required
              value={modalTitleInput}
              onChange={(e) => setModalTitleInput(e.target.value)}
              placeholder="العنوان (مثال: اجتماع مع المشرف الأكاديمي)"
              className="w-full rounded border border-light-outline-variant px-gutter-md py-gutter-sm text-body-md focus:border-light-secondary focus:ring-1 focus:ring-light-secondary focus:outline-none"
            />
            <input
              type="date"
              required
              value={modalDateInput}
              onChange={(e) => setModalDateInput(e.target.value)}
              className="w-full rounded border border-light-outline-variant px-gutter-md py-gutter-sm text-body-md tabular-nums focus:border-light-secondary focus:ring-1 focus:ring-light-secondary focus:outline-none"
            />
            <button
              type="submit"
              disabled={savingEvent}
              className="w-full py-gutter-md rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:opacity-90 disabled:opacity-70 transition duration-state-change"
            >
              {savingEvent ? "جارٍ الحفظ..." : "حفظ في التقويم"}
            </button>
          </form>
        </div>
      )}

      <BottomNav activeTab="home" />
    </AppShell>
  );
}

export default function HomeCalendarPage() {
  return (
    <ProtectedRoute>
      <HomeCalendarContent />
    </ProtectedRoute>
  );
}
