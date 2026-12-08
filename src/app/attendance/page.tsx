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
  listAttendanceRecords,
  recordCheckIn,
  recordCheckOut,
  updateRequiredHours,
} from "@/lib/firebase/firestore";
import {
  formatArabicFullDate,
  formatArabicTime,
  formatDurationHHMM,
  getLocalDateKey,
  minutesToHoursDecimal,
  toArabicDigits,
} from "@/lib/formatters";
import type { AttendanceRecord } from "@/types/miras";

function AttendanceContent() {
  const { user, profile, refreshProfile } = useAuth();

  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [nowTick, setNowTick] = useState(() => Date.now());
  const [feedback, setFeedback] = useState<{
    variant: "success" | "error";
    message: string;
  } | null>(null);

  const [isHoursModalOpen, setIsHoursModalOpen] = useState(false);
  const [customHoursInput, setCustomHoursInput] = useState(
    String(profile?.requiredHours || 240)
  );
  const [savingHours, setSavingHours] = useState(false);

  const todayKey = getLocalDateKey();

  const loadAttendance = useCallback(async () => {
    if (!user) return;
    setLoadingData(true);
    try {
      const list = await listAttendanceRecords(user.uid);
      setRecords(list);
    } catch {
      setFeedback({
        variant: "error",
        message: "تعذر تحميل سجلات الحضور من قاعدة البيانات.",
      });
    } finally {
      setLoadingData(false);
    }
  }, [user]);

  useEffect(() => {
    loadAttendance();
  }, [loadAttendance]);

  useEffect(() => {
    if (profile?.requiredHours) {
      setCustomHoursInput(String(profile.requiredHours));
    }
  }, [profile?.requiredHours]);

  const todayRecord = useMemo(
    () => records.find((r) => r.date === todayKey) ?? null,
    [records, todayKey]
  );

  // Update live timer every 30s while checked in
  useEffect(() => {
    if (!todayRecord?.checkInAt || todayRecord.checkOutAt) return;
    const timer = setInterval(() => setNowTick(Date.now()), 30000);
    return () => clearInterval(timer);
  }, [todayRecord?.checkInAt, todayRecord?.checkOutAt]);

  const liveTodayMinutes = useMemo(() => {
    if (!todayRecord?.checkInAt) return 0;
    if (todayRecord.checkOutAt) return todayRecord.durationMinutes || 0;
    const checkInMs = new Date(todayRecord.checkInAt).getTime();
    return Math.max(0, Math.floor((nowTick - checkInMs) / 60000));
  }, [todayRecord, nowTick]);

  const targetHours = profile?.requiredHours || 240;

  const { completedHours, percent, remainingHours, lateDays, absentDays } = useMemo(() => {
    const totalCompletedMinutes = records.reduce(
      (sum, r) => sum + (r.durationMinutes || 0),
      0
    );
    const hours = minutesToHoursDecimal(totalCompletedMinutes);
    const pct = Math.min(100, Math.round((hours / targetHours) * 100));
    const rem = Math.max(0, Math.round((targetHours - hours) * 10) / 10);
    return {
      completedHours: hours,
      percent: pct,
      remainingHours: rem,
      lateDays: records.filter((r) => r.status === "late").length,
      absentDays: records.filter((r) => r.status === "absent").length,
    };
  }, [records, targetHours]);

  async function handleCheckIn() {
    if (!user || actionLoading || todayRecord?.checkInAt) return;
    setActionLoading(true);
    setFeedback(null);
    try {
      const saved = await recordCheckIn(user.uid, todayKey);
      setRecords((prev) => [saved, ...prev.filter((r) => r.date !== todayKey)]);
      setNowTick(Date.now());
      setFeedback({
        variant: "success",
        message: `تم تسجيل حضورك بنجاح في الساعة ${formatArabicTime(saved.checkInAt)}.`,
      });
    } catch {
      setFeedback({
        variant: "error",
        message: "تعذر تسجيل الحضور. حاول مرة أخرى.",
      });
    } finally {
      setActionLoading(false);
    }
  }

  async function handleCheckOut() {
    if (!user || actionLoading || !todayRecord?.checkInAt || todayRecord.checkOutAt) {
      return;
    }
    setActionLoading(true);
    setFeedback(null);
    try {
      const updated = await recordCheckOut(user.uid, todayKey);
      setRecords((prev) => prev.map((r) => (r.date === todayKey ? updated : r)));
      const hrs = Math.floor(updated.durationMinutes / 60);
      const mins = updated.durationMinutes % 60;
      setFeedback({
        variant: "success",
        message: `تم تسجيل انصرافك بنجاح واحتساب ${toArabicDigits(hrs)} ساعة و${toArabicDigits(mins)} دقيقة لليوم.`,
      });
    } catch {
      setFeedback({
        variant: "error",
        message: "تعذر تسجيل الانصراف. حاول مرة أخرى.",
      });
    } finally {
      setActionLoading(false);
    }
  }

  async function handleApplyCustomHours() {
    if (!user || savingHours) return;
    const parsed = parseInt(customHoursInput || "240", 10);
    const valid = Math.max(40, Math.min(1000, Number.isNaN(parsed) ? 240 : parsed));
    setSavingHours(true);
    try {
      await updateRequiredHours(user.uid, valid);
      await refreshProfile();
      setCustomHoursInput(String(valid));
      setIsHoursModalOpen(false);
      setFeedback({
        variant: "success",
        message: `تم تحديث الساعات المطلوبة إلى ${toArabicDigits(valid)} ساعة.`,
      });
    } catch {
      setFeedback({
        variant: "error",
        message: "تعذر حفظ الساعات المطلوبة.",
      });
    } finally {
      setSavingHours(false);
    }
  }

  const isCheckedIn = Boolean(todayRecord?.checkInAt);
  const isCheckedOut = Boolean(todayRecord?.checkOutAt);
  const recentRecords = records.slice(0, 2);

  return (
    <AppShell withBottomNav>
      {/* Header */}
      <header className="px-page-margin pt-gutter-xl pb-gutter-md flex items-center justify-between">
        <div className="flex flex-col gap-gutter-xs">
          <h1 className="font-headline text-headline-md text-light-primary">
            الحضور والانصراف
          </h1>
          <span className="font-body text-body-sm text-light-on-surface-variant">
            {formatArabicFullDate(todayKey)} • {profile?.organization || "جهة التدريب"}
          </span>
        </div>
        <Link
          href="/attendance-log"
          className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-full bg-light-surface-container-lowest border border-light-outline-variant text-light-primary font-label text-label-sm hover:bg-light-surface-container-low"
        >
          <MaterialIcon name="history" className="text-title-sm" />
          <span>السجل الكامل</span>
        </Link>
      </header>

      <main className="px-page-margin flex flex-col gap-gutter-lg">
        {/* Real-Time Check-in / Check-out Card */}
        <section
          aria-label="تسجيل الحضور والانصراف اليومي"
          className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-xl flex flex-col gap-gutter-lg"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-gutter-sm">
              <span
                className={`w-2.5 h-2.5 rounded-full ${
                  isCheckedOut
                    ? "bg-success"
                    : isCheckedIn
                      ? "bg-light-secondary"
                      : "bg-warning"
                }`}
              />
              <span className="font-title text-title-sm text-light-on-surface">
                {loadingData
                  ? "جارٍ تحميل حالة اليوم..."
                  : isCheckedOut
                    ? "اكتمل دوام اليوم"
                    : isCheckedIn
                      ? "تم تسجيل الحضور اليوم"
                      : "لم يتم تسجيل الحضور اليوم"}
              </span>
            </div>
            <span className="font-label text-label-md text-light-on-surface-variant tabular-nums">
              {formatArabicTime(new Date(nowTick).toISOString())}
            </span>
          </div>

          {/* Live Worked Hours */}
          <div className="bg-light-surface-container-low rounded-md p-gutter-lg flex items-center justify-between">
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-light-on-surface-variant">
                ساعات العمل اليومية
              </span>
              <span className="font-headline text-headline-lg text-light-primary tabular-nums">
                {formatDurationHHMM(liveTodayMinutes)} ساعة
              </span>
            </div>
            <div className="flex flex-col gap-gutter-xs text-left">
              <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                الحضور:{" "}
                <strong className="text-light-on-surface">
                  {formatArabicTime(todayRecord?.checkInAt ?? null)}
                </strong>
              </span>
              <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                الانصراف:{" "}
                <strong className="text-light-on-surface">
                  {formatArabicTime(todayRecord?.checkOutAt ?? null)}
                </strong>
              </span>
            </div>
          </div>

          {/* Check-in & Check-out Buttons */}
          <div className="grid grid-cols-2 gap-gutter-md">
            <button
              type="button"
              disabled={loadingData || actionLoading || isCheckedIn}
              onClick={handleCheckIn}
              className={
                isCheckedIn || loadingData
                  ? "inline-flex items-center justify-center gap-gutter-xs py-gutter-md px-gutter-md rounded bg-light-surface-container-low border border-light-outline-variant text-light-on-surface-variant font-label text-label-lg cursor-not-allowed opacity-70"
                  : "inline-flex items-center justify-center gap-gutter-xs py-gutter-md px-gutter-md rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:opacity-90 transition duration-state-change"
              }
            >
              <MaterialIcon name="login" className="text-title-md" />
              <span>تسجيل الحضور</span>
            </button>
            <button
              type="button"
              disabled={loadingData || actionLoading || !isCheckedIn || isCheckedOut}
              onClick={handleCheckOut}
              className={
                !isCheckedIn || isCheckedOut || loadingData
                  ? "inline-flex items-center justify-center gap-gutter-xs py-gutter-md px-gutter-md rounded bg-light-surface-container-high text-light-on-surface-variant font-label text-label-lg opacity-60 cursor-not-allowed"
                  : "inline-flex items-center justify-center gap-gutter-xs py-gutter-md px-gutter-md rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:opacity-90 transition duration-state-change"
              }
            >
              <MaterialIcon name="logout" className="text-title-md" />
              <span>تسجيل الانصراف</span>
            </button>
          </div>

          {feedback && (
            <StatusFeedback variant={feedback.variant} message={feedback.message} />
          )}
        </section>

        {/* Visual Progress Toward Customizable University Hours */}
        <section
          aria-label="تقدم الساعات المطلوبة"
          className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-xl flex flex-col gap-gutter-md"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-title text-title-md text-light-on-surface">
              تقدم ساعات التدريب
            </h2>
            <button
              type="button"
              onClick={() => setIsHoursModalOpen(true)}
              className="inline-flex items-center gap-gutter-xs text-light-secondary font-label text-label-sm hover:underline"
            >
              <MaterialIcon name="edit" className="text-title-sm" />
              <span>
                تخصيص (<span className="tabular-nums">{toArabicDigits(targetHours)}</span> س)
              </span>
            </button>
          </div>

          <div className="flex items-baseline justify-between">
            <div className="flex items-baseline gap-gutter-xs">
              <span className="font-headline text-display-lg-mobile text-light-primary tabular-nums">
                {toArabicDigits(completedHours)}
              </span>
              <span className="font-body text-body-md text-light-on-surface-variant tabular-nums">
                من أصل <span>{toArabicDigits(targetHours)}</span> ساعة
              </span>
            </div>
            <span className="font-title text-title-md text-light-secondary tabular-nums">
              {toArabicDigits(percent)}٪
            </span>
          </div>

          <div
            className="w-full h-3 rounded-full bg-light-surface-container-low overflow-hidden"
            role="progressbar"
            aria-valuenow={percent}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="h-full bg-light-secondary rounded-full transition duration-surface-enter"
              style={{ width: `${percent}%` }}
            />
          </div>

          <div className="grid grid-cols-3 gap-gutter-sm pt-gutter-xs">
            <div className="bg-light-surface-container-low rounded p-gutter-sm flex flex-col items-center text-center">
              <span className="font-title text-title-md text-light-primary tabular-nums">
                {toArabicDigits(remainingHours)} س
              </span>
              <span className="font-label text-label-sm text-light-on-surface-variant">
                المتبقية
              </span>
            </div>
            <div className="bg-warning-container rounded p-gutter-sm flex flex-col items-center text-center">
              <span className="font-title text-title-md text-on-warning-container tabular-nums">
                {toArabicDigits(lateDays)}
              </span>
              <span className="font-label text-label-sm text-on-warning-container">
                أيام تأخير
              </span>
            </div>
            <div className="bg-light-error-container rounded p-gutter-sm flex flex-col items-center text-center">
              <span className="font-title text-title-md text-light-on-error-container tabular-nums">
                {toArabicDigits(absentDays)}
              </span>
              <span className="font-label text-label-sm text-light-on-error-container">
                أيام غياب
              </span>
            </div>
          </div>
        </section>

        {/* Recent Attendance Preview */}
        <section aria-label="آخر أيام الحضور" className="flex flex-col gap-gutter-sm">
          <div className="flex items-center justify-between">
            <h2 className="font-title text-title-md text-light-on-surface">
              سجل الأيام الأخيرة
            </h2>
            <Link
              href="/attendance-log"
              className="font-label text-label-md text-light-secondary hover:underline"
            >
              عرض السجل
            </Link>
          </div>

          {loadingData ? (
            <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg text-center font-body text-body-sm text-light-on-surface-variant">
              جارٍ تحميل السجلات...
            </div>
          ) : recentRecords.length > 0 ? (
            <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md divide-y divide-light-outline-variant">
              {recentRecords.map((rec) => (
                <div key={rec.id} className="p-gutter-md flex items-center justify-between">
                  <div className="flex flex-col">
                    <span className="font-title text-title-sm text-light-on-surface">
                      {formatArabicFullDate(rec.date)}
                    </span>
                    <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                      {formatArabicTime(rec.checkInAt)} — {formatArabicTime(rec.checkOutAt)} •{" "}
                      {formatDurationHHMM(rec.durationMinutes)} س
                    </span>
                  </div>
                  <span
                    className={`text-label-sm px-gutter-sm py-gutter-xs rounded-full font-label ${
                      rec.status === "late"
                        ? "bg-warning-container text-on-warning-container"
                        : rec.status === "absent"
                          ? "bg-light-error-container text-light-on-error-container"
                          : "bg-success-container text-on-success-container"
                    }`}
                  >
                    {rec.status === "late"
                      ? `تأخير ${toArabicDigits(rec.lateMinutes ?? 0)} د`
                      : rec.status === "absent"
                        ? "غياب"
                        : "حضور منتظم"}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-xl flex flex-col items-center text-center gap-gutter-xs">
              <MaterialIcon name="schedule" className="text-title-lg text-light-outline" />
              <p className="font-body text-body-sm text-light-on-surface-variant">
                لا توجد سجلات حضور مسجلة حتى الآن. اضغط «تسجيل الحضور» لبدء احتساب ساعاتك.
              </p>
            </div>
          )}
        </section>
      </main>

      {/* Customize Hours Modal */}
      {isHoursModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-light-on-surface/40 flex items-end justify-center p-gutter-md"
          role="dialog"
          aria-modal="true"
          aria-labelledby="hoursModalTitle"
        >
          <div className="w-full max-w-md bg-light-surface-container-lowest rounded-lg p-gutter-xl flex flex-col gap-gutter-md border border-light-outline-variant">
            <h3 id="hoursModalTitle" className="font-title text-title-md text-light-primary">
              تخصيص ساعات التدريب المطلوبة
            </h3>
            <input
              type="number"
              value={customHoursInput}
              onChange={(e) => setCustomHoursInput(e.target.value)}
              min={40}
              max={1000}
              className="w-full rounded border border-light-outline-variant px-gutter-md py-gutter-sm text-body-md tabular-nums focus:border-light-secondary focus:ring-1 focus:ring-light-secondary focus:outline-none"
            />
            <div className="grid grid-cols-2 gap-gutter-sm">
              <button
                type="button"
                onClick={() => setIsHoursModalOpen(false)}
                className="py-gutter-sm rounded border border-light-outline-variant text-light-on-surface font-label hover:bg-light-surface-container-low"
              >
                إلغاء
              </button>
              <button
                type="button"
                disabled={savingHours}
                onClick={handleApplyCustomHours}
                className="py-gutter-sm rounded bg-light-primary text-light-on-primary font-label hover:opacity-90 disabled:opacity-70"
              >
                {savingHours ? "جارٍ الحفظ..." : "حفظ"}
              </button>
            </div>
          </div>
        </div>
      )}

      <BottomNav activeTab="attendance" />
    </AppShell>
  );
}

export default function AttendancePage() {
  return (
    <ProtectedRoute>
      <AttendanceContent />
    </ProtectedRoute>
  );
}
