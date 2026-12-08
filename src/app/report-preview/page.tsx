"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/components/AuthContext";
import { BackHeader } from "@/components/BackHeader";
import { MaterialIcon } from "@/components/MaterialIcon";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { StatusFeedback } from "@/components/StatusFeedback";
import { getReportById, listReports, updateReport } from "@/lib/firebase/firestore";
import { formatArabicShortDate, toArabicDigits } from "@/lib/formatters";
import type { ReportRecord } from "@/types/miras";

function ReportPreviewContent() {
  const searchParams = useSearchParams();
  const reportIdParam = searchParams.get("id");
  const { user, profile } = useAuth();

  const [report, setReport] = useState<ReportRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [summaryText, setSummaryText] = useState("");
  const [challengesText, setChallengesText] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);
  const [feedback, setFeedback] = useState<{
    variant: "success" | "error";
    message: string;
  } | null>(null);

  useEffect(() => {
    if (!user) return;
    let active = true;
    setLoading(true);

    async function load() {
      if (!user) return;
      try {
        let found: ReportRecord | null = null;
        if (reportIdParam) {
          found = await getReportById(user.uid, reportIdParam);
        } else {
          const all = await listReports(user.uid);
          found = all[0] ?? null;
        }
        if (!active) return;
        setReport(found);
        if (found) {
          setSummaryText(found.summary);
          setChallengesText(found.challenges);
        }
      } catch {
        if (active) {
          setFeedback({
            variant: "error",
            message: "تعذر تحميل التقرير من Firestore.",
          });
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [user, reportIdParam]);

  async function handleToggleEdit() {
    if (!report || !user) return;
    if (!editing) {
      setEditing(true);
      setFeedback(null);
      return;
    }

    setSavingEdit(true);
    setFeedback(null);
    try {
      await updateReport(user.uid, report.id, {
        summary: summaryText.trim(),
        challenges: challengesText.trim(),
      });
      setReport((prev) =>
        prev
          ? {
              ...prev,
              summary: summaryText.trim(),
              challenges: challengesText.trim(),
            }
          : prev
      );
      setEditing(false);
      setFeedback({
        variant: "success",
        message: "تم حفظ تعديلات التقرير في قاعدة البيانات.",
      });
    } catch {
      setFeedback({
        variant: "error",
        message: "تعذر حفظ التعديلات. حاول مرة أخرى.",
      });
    } finally {
      setSavingEdit(false);
    }
  }

  function handleExportPDF() {
    setFeedback({
      variant: "success",
      message: "تم تجهيز نسخة الطباعة/PDF — اختر «حفظ بتنسيق PDF» من نافذة الطباعة.",
    });
    window.print();
  }

  return (
    <AppShell className="px-page-margin py-gutter-xl gap-gutter-lg print-document">
      {/* Contextual Header */}
      <div className="no-print">
        <BackHeader
          backHref="/ai-assistant"
          backAriaLabel="العودة إلى المساعد الذكي"
          center={
            <h1 className="font-headline text-title-lg text-light-primary">
              معاينة التقرير النهائي
            </h1>
          }
          right={
            report ? (
              <button
                type="button"
                disabled={savingEdit}
                onClick={handleToggleEdit}
                className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-light-surface-container-lowest border border-light-outline-variant text-light-primary font-label text-label-sm hover:bg-light-surface-container-low disabled:opacity-60"
              >
                <MaterialIcon name={editing ? "save" : "edit"} className="text-title-sm" />
                <span>
                  {savingEdit ? "جارٍ الحفظ..." : editing ? "حفظ التعديل" : "تعديل"}
                </span>
              </button>
            ) : undefined
          }
        />
      </div>

      <main className="flex flex-col gap-gutter-lg pb-gutter-xl">
        {loading ? (
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-xl text-center font-body text-body-sm text-light-on-surface-variant">
            جارٍ تحميل التقرير...
          </div>
        ) : !report ? (
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-xl flex flex-col items-center text-center gap-gutter-md">
            <MaterialIcon name="description" className="text-display-lg-mobile text-light-outline" />
            <h2 className="font-title text-title-md text-light-on-surface">
              لا يوجد تقرير محفوظ للعرض بعد
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              انتقل إلى مِراس AI لتوليد تقريرك الأول استناداً إلى مهامك المسجلة.
            </p>
            <Link
              href="/ai-assistant"
              className="px-gutter-xl py-gutter-md rounded bg-light-primary text-light-on-primary font-label text-label-lg"
            >
              الانتقال إلى مِراس AI
            </Link>
          </div>
        ) : (
          <>
            {/* Academic Report Document Card */}
            <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-xl flex flex-col gap-gutter-lg print-document">
              {/* Academic Header */}
              <header className="pb-gutter-md border-b border-light-outline-variant flex flex-col gap-gutter-xs">
                <div className="flex items-center justify-between">
                  <span className="text-label-sm px-gutter-sm py-gutter-xs rounded-full bg-light-primary-container text-light-on-primary-container font-label">
                    تقرير التدريب التعاوني ({report.reportType})
                  </span>
                  <span className="font-label text-label-sm text-light-on-surface-variant tabular-nums">
                    {formatArabicShortDate(report.createdAt.slice(0, 10))}
                  </span>
                </div>
                <h2 className="font-headline text-headline-md text-light-primary pt-gutter-xs">
                  {report.title}
                </h2>
                {profile?.universityMajor && (
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    {profile.universityMajor}
                  </p>
                )}
                <div className="grid grid-cols-2 gap-gutter-sm pt-gutter-xs text-body-sm text-light-on-surface-variant">
                  <span>
                    الطالب/ة:{" "}
                    <strong className="text-light-on-surface">
                      {profile?.studentName || "—"}
                    </strong>
                  </span>
                  <span>
                    الجهة:{" "}
                    <strong className="text-light-on-surface">
                      {profile?.organization || "—"}
                    </strong>
                  </span>
                  <span>
                    المشرف:{" "}
                    <strong className="text-light-on-surface">
                      {profile?.supervisor || "—"}
                    </strong>
                  </span>
                  <span className="tabular-nums">
                    الساعات:{" "}
                    <strong className="text-light-on-surface">
                      {toArabicDigits(report.completedHoursSnapshot)} /{" "}
                      {toArabicDigits(report.requiredHoursSnapshot)} س
                    </strong>
                  </span>
                </div>
              </header>

              {/* Report Body Sections */}
              <section className="flex flex-col gap-gutter-xs">
                <h3 className="font-title text-title-sm text-light-primary">
                  ١. ملخص المهام والإنجازات
                </h3>
                {editing ? (
                  <textarea
                    rows={6}
                    value={summaryText}
                    onChange={(e) => setSummaryText(e.target.value)}
                    className="w-full rounded p-gutter-sm text-body-md text-light-on-surface leading-relaxed border border-light-secondary bg-light-surface-container-low focus:outline-none focus:ring-1 focus:ring-light-secondary"
                  />
                ) : (
                  <div className="rounded p-gutter-sm text-body-md text-light-on-surface leading-relaxed whitespace-pre-line">
                    {summaryText}
                  </div>
                )}
              </section>

              <section className="flex flex-col gap-gutter-xs">
                <h3 className="font-title text-title-sm text-light-primary">
                  ٢. المهارات المكتسبة
                </h3>
                {report.skills.length > 0 ? (
                  <div className="flex flex-wrap gap-gutter-xs">
                    {report.skills.map((skill) => (
                      <span
                        key={skill}
                        className="text-label-sm px-gutter-sm py-gutter-xs rounded bg-light-surface-container-low text-light-on-surface font-label"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    لم تُستخرج مهارات إضافية من المهام المحددة.
                  </p>
                )}
              </section>

              <section className="flex flex-col gap-gutter-xs">
                <h3 className="font-title text-title-sm text-light-primary">
                  ٣. التحديات والمعالجة
                </h3>
                {editing ? (
                  <textarea
                    rows={3}
                    value={challengesText}
                    onChange={(e) => setChallengesText(e.target.value)}
                    className="w-full rounded p-gutter-sm text-body-md text-light-on-surface-variant border border-light-secondary bg-light-surface-container-low focus:outline-none focus:ring-1 focus:ring-light-secondary"
                  />
                ) : (
                  <p className="rounded p-gutter-sm text-body-md text-light-on-surface-variant">
                    {challengesText}
                  </p>
                )}
              </section>
            </article>

            {feedback && (
              <div className="no-print">
                <StatusFeedback
                  variant={feedback.variant}
                  message={feedback.message}
                  className="rounded-md px-gutter-lg py-gutter-md text-body-md"
                />
              </div>
            )}

            {/* Actions */}
            <div className="flex flex-col gap-gutter-sm no-print">
              <button
                type="button"
                onClick={handleExportPDF}
                className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-lg rounded bg-light-primary text-light-on-primary font-label hover:opacity-90 transition duration-state-change"
              >
                <MaterialIcon name="picture_as_pdf" className="text-title-md" />
                <span className="text-label-lg">اعتماد وتصدير PDF</span>
              </button>

              <Link
                href="/tasks"
                className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-md rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-primary font-label hover:bg-light-surface-container-low transition duration-state-change"
              >
                <span className="text-label-lg">العودة إلى المهام</span>
              </Link>
            </div>
          </>
        )}
      </main>
    </AppShell>
  );
}

export default function ReportPreviewPage() {
  return (
    <ProtectedRoute>
      <Suspense fallback={<div className="min-h-screen max-w-md mx-auto bg-light-surface" />}>
        <ReportPreviewContent />
      </Suspense>
    </ProtectedRoute>
  );
}
