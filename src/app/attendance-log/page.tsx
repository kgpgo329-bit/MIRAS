"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/components/AuthContext";
import { BottomNav } from "@/components/BottomNav";
import { MaterialIcon } from "@/components/MaterialIcon";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { StatusFeedback } from "@/components/StatusFeedback";
import { listAttendanceRecords } from "@/lib/firebase/firestore";
import {
  formatArabicFullDate,
  formatArabicTime,
  formatDurationHHMM,
  toArabicDigits,
} from "@/lib/formatters";
import type { AttendanceRecord } from "@/types/miras";

type AttendanceStatus = "all" | "present" | "late" | "absent";

const FILTER_TABS: { key: AttendanceStatus; label: string }[] = [
  { key: "all", label: "الكل" },
  { key: "present", label: "حضور" },
  { key: "late", label: "تأخير" },
  { key: "absent", label: "غياب" },
];

function AttendanceLogContent() {
  const { user } = useAuth();
  const [activeFilter, setActiveFilter] = useState<AttendanceStatus>("all");
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    let active = true;
    setLoading(true);
    listAttendanceRecords(user.uid)
      .then((list) => {
        if (active) setRecords(list);
      })
      .catch(() => {
        if (active) setError("تعذر تحميل سجل الحضور.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user]);

  const filteredRecords =
    activeFilter === "all"
      ? records
      : records.filter((record) => record.status === activeFilter);

  return (
    <AppShell withBottomNav>
      {/* Contextual Header */}
      <header className="px-page-margin pt-gutter-xl pb-gutter-md flex items-center justify-between">
        <div className="flex items-center gap-gutter-sm">
          <Link
            href="/attendance"
            aria-label="العودة إلى الحضور والانصراف"
            className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low"
          >
            <MaterialIcon name="arrow_forward" className="text-title-lg" />
          </Link>
          <div className="flex flex-col">
            <h1 className="font-headline text-title-lg text-light-primary">
              سجل الحضور اليومي
            </h1>
            <span className="font-body text-body-sm text-light-on-surface-variant">
              السجل الفعلي لأيام التدريب المسجلة
            </span>
          </div>
        </div>
        <span className="px-gutter-md py-gutter-xs rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-md tabular-nums">
          {toArabicDigits(records.length)} يوم
        </span>
      </header>

      <main className="px-page-margin flex flex-col gap-gutter-lg">
        {/* Filter Tabs */}
        <div
          role="tablist"
          aria-label="تصفية سجل الحضور"
          className="grid grid-cols-4 gap-gutter-xs p-gutter-xs rounded bg-light-surface-container-low border border-light-outline-variant"
        >
          {FILTER_TABS.map((tab) => {
            const isSelected = activeFilter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setActiveFilter(tab.key)}
                className={`py-gutter-sm rounded-sm font-label text-label-md transition duration-state-change ${
                  isSelected
                    ? "bg-light-surface-container-lowest text-light-primary"
                    : "text-light-on-surface-variant hover:text-light-primary"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {error && <StatusFeedback variant="error" message={error} />}

        {loading ? (
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-xl text-center font-body text-body-sm text-light-on-surface-variant">
            جارٍ تحميل السجل...
          </div>
        ) : filteredRecords.length > 0 ? (
          <section aria-label="سجلات الأيام" className="flex flex-col gap-gutter-sm">
            {filteredRecords.map((record) => {
              const badge =
                record.status === "late"
                  ? `تأخير ${toArabicDigits(record.lateMinutes ?? 0)} د`
                  : record.status === "absent"
                    ? "غياب"
                    : "حضور منتظم";
              const badgeClass =
                record.status === "late"
                  ? "bg-warning-container text-on-warning-container"
                  : record.status === "absent"
                    ? "bg-light-error-container text-light-on-error-container"
                    : "bg-success-container text-on-success-container";

              return (
                <article
                  key={record.id}
                  className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex items-center justify-between gap-gutter-md"
                >
                  <div className="flex flex-col gap-gutter-xs">
                    <h2 className="font-title text-title-sm text-light-on-surface">
                      {formatArabicFullDate(record.date)}
                    </h2>
                    <p className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                      {record.note
                        ? record.note
                        : `دخول: ${formatArabicTime(record.checkInAt)} • خروج: ${
                            record.checkOutAt
                              ? formatArabicTime(record.checkOutAt)
                              : "قيد الدوام"
                          }`}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-gutter-xs shrink-0">
                    <span
                      className={`text-label-sm px-gutter-sm py-gutter-xs rounded-full font-label ${badgeClass}`}
                    >
                      {badge}
                    </span>
                    <span className="font-label text-label-sm tabular-nums text-light-primary">
                      {formatDurationHHMM(record.durationMinutes)} س
                    </span>
                  </div>
                </article>
              );
            })}
          </section>
        ) : (
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-xl flex flex-col items-center text-center gap-gutter-sm">
            <MaterialIcon name="event_busy" className="text-display-lg-mobile text-light-outline" />
            <h2 className="font-title text-title-sm text-light-on-surface">
              لا توجد سجلات مطابقة
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              لم يتم تسجيل أي حالات ضمن هذا التصنيف حتى الآن.
            </p>
          </div>
        )}
      </main>

      <BottomNav activeTab="attendance" />
    </AppShell>
  );
}

export default function AttendanceLogPage() {
  return (
    <ProtectedRoute>
      <AttendanceLogContent />
    </ProtectedRoute>
  );
}
