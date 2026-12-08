"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/components/AuthContext";
import { BackHeader } from "@/components/BackHeader";
import { MaterialIcon } from "@/components/MaterialIcon";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { StatusFeedback } from "@/components/StatusFeedback";
import {
  createReport,
  listAttendanceRecords,
  listReports,
  listTasks,
} from "@/lib/firebase/firestore";
import {
  formatArabicShortDate,
  minutesToHoursDecimal,
  toArabicDigits,
} from "@/lib/formatters";
import type { ReportRecord, ReportType, TaskRecord } from "@/types/miras";

const REPORT_TYPES: ReportType[] = ["يومي", "أسبوعي", "شهري", "نهائي"];

function MirasAIContent() {
  const router = useRouter();
  const { user, profile } = useAuth();

  const [reportType, setReportType] = useState<ReportType>("أسبوعي");
  const [tasks, setTasks] = useState<TaskRecord[]>([]);
  const [savedReports, setSavedReports] = useState<ReportRecord[]>([]);
  const [completedHoursSnapshot, setCompletedHoursSnapshot] = useState<number>(0);
  const [selectedTaskIds, setSelectedTaskIds] = useState<string[]>([]);
  const [loadingData, setLoadingData] = useState(true);

  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewResult, setPreviewResult] = useState<{
    taskId: string;
    academicText: string;
    skills: string[];
  } | null>(null);

  const [isGenerating, setIsGenerating] = useState(false);
  const [feedback, setFeedback] = useState<{
    variant: "success" | "error" | "warning";
    message: string;
  } | null>(null);

  const loadAIData = useCallback(async () => {
    if (!user) return;
    setLoadingData(true);
    try {
      const [taskList, attendanceList, reportList] = await Promise.all([
        listTasks(user.uid),
        listAttendanceRecords(user.uid),
        listReports(user.uid),
      ]);
      setTasks(taskList);
      setSelectedTaskIds(taskList.map((t) => t.id));
      setSavedReports(reportList);
      const totalMins = attendanceList.reduce(
        (sum, r) => sum + (r.durationMinutes || 0),
        0
      );
      setCompletedHoursSnapshot(minutesToHoursDecimal(totalMins));
    } catch {
      setFeedback({
        variant: "error",
        message: "تعذر تحميل المهام والتقارير من Firestore.",
      });
    } finally {
      setLoadingData(false);
    }
  }, [user]);

  useEffect(() => {
    loadAIData();
  }, [loadAIData]);

  const firstSelectedTask = useMemo(
    () => tasks.find((t) => selectedTaskIds.includes(t.id)) ?? null,
    [tasks, selectedTaskIds]
  );

  function toggleTask(id: string) {
    setSelectedTaskIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  async function handleRunLivePreview() {
    if (!user || !firstSelectedTask || previewLoading) return;
    setPreviewLoading(true);
    setFeedback(null);

    try {
      const idToken = await user.getIdToken();
      const res = await fetch("/api/ai/improve-task", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          title: firstSelectedTask.title,
          description: firstSelectedTask.description,
          responsibilities: firstSelectedTask.responsibilities,
          tools: firstSelectedTask.tools,
          challenges: firstSelectedTask.challenges,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "تعذر معاينة الصياغة عبر Gemini.");
      }

      setPreviewResult({
        taskId: firstSelectedTask.id,
        academicText: data.improvedDescription,
        skills: Array.isArray(data.extractedSkills) ? data.extractedSkills : [],
      });
    } catch (err: unknown) {
      setFeedback({
        variant: "error",
        message:
          err instanceof Error
            ? err.message
            : "تعذر الاتصال بخدمة Gemini API.",
      });
    } finally {
      setPreviewLoading(false);
    }
  }

  async function handleGenerateReport() {
    if (!user || isGenerating || selectedTaskIds.length === 0) return;
    setIsGenerating(true);
    setFeedback(null);

    try {
      const idToken = await user.getIdToken();
      const res = await fetch("/api/ai/generate-report", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          reportType,
          taskIds: selectedTaskIds,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "تعذر إنشاء التقرير عبر مِراس AI.");
      }

      const saved = await createReport(user.uid, {
        reportType,
        title: data.title || `تقرير الإنجاز ال${reportType}`,
        taskIds: selectedTaskIds,
        summary: data.summary || "",
        skills: Array.isArray(data.skills) ? data.skills : [],
        challenges: data.challenges || "لم تُسجَّل تحديات في المهام المحددة.",
        completedHoursSnapshot,
        requiredHoursSnapshot: profile?.requiredHours || 240,
      });

      router.push(`/report-preview?id=${saved.id}`);
    } catch (err: unknown) {
      setFeedback({
        variant: "error",
        message:
          err instanceof Error
            ? err.message
            : "تعذر إنشاء التقرير. تحقق من إعداد GEMINI_API_KEY.",
      });
    } finally {
      setIsGenerating(false);
    }
  }

  return (
    <AppShell className="px-page-margin py-gutter-xl gap-gutter-lg">
      {/* Contextual Header */}
      <BackHeader
        backHref="/tasks"
        backAriaLabel="العودة إلى المهام"
        center={
          <div className="flex items-center gap-gutter-xs">
            <MaterialIcon name="auto_awesome" className="text-title-lg text-light-secondary" />
            <h1 className="font-headline text-title-lg text-light-primary">مِراس AI</h1>
          </div>
        }
      />

      <main className="flex flex-col gap-gutter-lg pb-gutter-xl">
        {/* Trust & Grounding Notice */}
        <section className="rounded-md bg-light-secondary-container text-light-on-secondary-container px-gutter-lg py-gutter-md flex items-start gap-gutter-sm">
          <MaterialIcon name="verified_user" className="text-title-lg shrink-0" />
          <p className="font-body text-body-sm">
            يعمل مِراس AI عبر Gemini API حصراً على المهام والبيانات الفعلية التي سجلتها في حسابك، ولا يضيف أو يخترع أي مهام أو ساعات غير موثقة.
          </p>
        </section>

        {feedback && (
          <StatusFeedback variant={feedback.variant} message={feedback.message} />
        )}

        {/* Report Type Selection */}
        <section className="flex flex-col gap-gutter-sm">
          <h2 className="font-title text-title-sm text-light-on-surface">
            اختر نوع التقرير
          </h2>
          <div
            role="tablist"
            aria-label="نوع التقرير"
            className="grid grid-cols-4 gap-gutter-xs p-gutter-xs rounded bg-light-surface-container-low border border-light-outline-variant"
          >
            {REPORT_TYPES.map((type) => {
              const isSelected = reportType === type;
              return (
                <button
                  key={type}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setReportType(type)}
                  className={`py-gutter-sm rounded-sm font-label text-label-md transition duration-state-change ${
                    isSelected
                      ? "bg-light-surface-container-lowest text-light-primary"
                      : "text-light-on-surface-variant hover:text-light-primary"
                  }`}
                >
                  {type}
                </button>
              );
            })}
          </div>
        </section>

        {/* Selectable Recorded Tasks */}
        <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between">
            <h2 className="font-title text-title-sm text-light-on-surface">
              المهام الموثقة المشمولة
            </h2>
            <span className="font-label text-label-sm text-light-secondary tabular-nums">
              {toArabicDigits(selectedTaskIds.length)} مهام محددة
            </span>
          </div>

          {loadingData ? (
            <p className="font-body text-body-sm text-light-on-surface-variant">
              جارٍ تحميل مهامك المسجلة...
            </p>
          ) : tasks.length > 0 ? (
            tasks.map((task) => {
              const isChecked = selectedTaskIds.includes(task.id);
              return (
                <label
                  key={task.id}
                  className="flex items-center gap-gutter-sm cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={() => toggleTask(task.id)}
                    className="mt-1 rounded border-light-outline-variant text-light-secondary focus:ring-light-secondary"
                  />
                  <div className="flex flex-col">
                    <span className="font-title text-title-sm text-light-on-surface">
                      {task.title}
                    </span>
                    <span className="font-body text-body-sm text-light-on-surface-variant">
                      {formatArabicShortDate(task.completionDate)} • {task.category}
                    </span>
                  </div>
                </label>
              );
            })
          ) : (
            <div className="flex flex-col items-center text-center gap-gutter-sm py-gutter-md">
              <MaterialIcon name="inventory_2" className="text-title-lg text-light-outline" />
              <p className="font-body text-body-sm text-light-on-surface-variant">
                لم تسجل أي مهام بعد. وثّق مهمة واحدة على الأقل ليتمكن مِراس AI من صياغة تقريرك.
              </p>
              <Link
                href="/add-task"
                className="px-gutter-lg py-gutter-sm rounded bg-light-primary text-light-on-primary font-label text-label-md"
              >
                إضافة مهمة جديدة
              </Link>
            </div>
          )}
        </section>

        {/* Live AI Transformation Preview */}
        {firstSelectedTask && (
          <section
            aria-label="نموذج الصياغة الأكاديمية"
            className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md"
          >
            <div className="flex items-center justify-between gap-gutter-sm">
              <h2 className="font-title text-title-sm text-light-primary">
                معاينة التحويل الأكاديمي
              </h2>
              <button
                type="button"
                disabled={previewLoading}
                onClick={handleRunLivePreview}
                className="text-label-sm px-gutter-sm py-gutter-xs rounded-full bg-light-secondary-container text-light-on-secondary-container font-label hover:opacity-90 disabled:opacity-60"
              >
                {previewLoading ? "جارٍ التحليل..." : "اختبار الصياغة عبر Gemini"}
              </button>
            </div>

            <div className="rounded bg-light-surface-container-low p-gutter-md flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-light-on-surface-variant">
                إدخالك الأصلي ({firstSelectedTask.title}):
              </span>
              <p className="font-body text-body-md text-light-on-surface">
                {firstSelectedTask.description}
              </p>
            </div>

            {previewResult && previewResult.taskId === firstSelectedTask.id && (
              <>
                <div className="flex justify-center">
                  <MaterialIcon
                    name="arrow_downward"
                    className="text-title-lg text-light-secondary"
                  />
                </div>

                <div className="rounded bg-light-primary-container/50 border border-light-secondary p-gutter-md flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-sm text-light-secondary">
                    صياغة مِراس AI الأكاديمية:
                  </span>
                  <p className="font-body text-body-md text-light-on-surface">
                    {previewResult.academicText}
                  </p>
                </div>

                {previewResult.skills.length > 0 && (
                  <div className="flex flex-col gap-gutter-xs pt-gutter-xs">
                    <span className="font-label text-label-sm text-light-on-surface-variant">
                      المهارات المستخرجة:
                    </span>
                    <div className="flex flex-wrap gap-gutter-xs">
                      {previewResult.skills.map((skill) => (
                        <span
                          key={skill}
                          className="text-label-sm px-gutter-sm py-gutter-xs rounded-full bg-light-secondary-container text-light-on-secondary-container font-label"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </section>
        )}

        {/* Generate CTA */}
        <button
          type="button"
          disabled={isGenerating || selectedTaskIds.length === 0 || loadingData}
          onClick={handleGenerateReport}
          className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-lg rounded bg-light-primary text-light-on-primary font-label hover:opacity-90 disabled:opacity-60 transition duration-state-change"
        >
          <MaterialIcon name="auto_awesome" className="text-title-md" />
          <span className="text-label-lg">
            {isGenerating
              ? "جارٍ صياغة التقرير وحفظه..."
              : `إنشاء التقرير ال${reportType} ومعاينته`}
          </span>
        </button>

        {/* Saved Reports List */}
        {savedReports.length > 0 && (
          <section className="flex flex-col gap-gutter-sm pt-gutter-sm">
            <h2 className="font-title text-title-sm text-light-on-surface">
              التقارير المحفوظة ({toArabicDigits(savedReports.length)})
            </h2>
            <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md divide-y divide-light-outline-variant">
              {savedReports.map((rep) => (
                <Link
                  key={rep.id}
                  href={`/report-preview?id=${rep.id}`}
                  className="p-gutter-md flex items-center justify-between gap-gutter-sm hover:bg-light-surface-container-low transition duration-state-change"
                >
                  <div className="flex flex-col">
                    <span className="font-title text-title-sm text-light-on-surface">
                      {rep.title}
                    </span>
                    <span className="font-body text-body-sm text-light-on-surface-variant">
                      {formatArabicShortDate(rep.createdAt.slice(0, 10))} •{" "}
                      {toArabicDigits(rep.taskIds.length)} مهام
                    </span>
                  </div>
                  <span className="text-label-sm px-gutter-sm py-gutter-xs rounded-full bg-light-secondary-container text-light-on-secondary-container font-label shrink-0">
                    {rep.reportType}
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>
    </AppShell>
  );
}

export default function MirasAIPage() {
  return (
    <ProtectedRoute>
      <MirasAIContent />
    </ProtectedRoute>
  );
}
