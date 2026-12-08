"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/components/AuthContext";
import { BackHeader } from "@/components/BackHeader";
import { MaterialIcon } from "@/components/MaterialIcon";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { StatusFeedback } from "@/components/StatusFeedback";
import { createTask, getTaskById, updateTask } from "@/lib/firebase/firestore";
import { getLocalDateKey } from "@/lib/formatters";
import type { TaskStatus } from "@/types/miras";

function AddTaskContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editTaskId = searchParams.get("id");
  const { user } = useAuth();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("الشبكات والدعم");
  const [completionDate, setCompletionDate] = useState(getLocalDateKey());
  const [status, setStatus] = useState<TaskStatus>("done");
  const [responsibilities, setResponsibilities] = useState("");
  const [tools, setTools] = useState("");
  const [skills, setSkills] = useState("");
  const [challenges, setChallenges] = useState("");
  const [attachedFile, setAttachedFile] = useState<string | null>(null);

  const [loadingExisting, setLoadingExisting] = useState(Boolean(editTaskId));
  const [improvingAI, setImprovingAI] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    variant: "success" | "error" | "warning";
    message: string;
  } | null>(null);

  useEffect(() => {
    if (!user || !editTaskId) {
      setLoadingExisting(false);
      return;
    }

    let active = true;
    setLoadingExisting(true);
    getTaskById(user.uid, editTaskId)
      .then((task) => {
        if (!active) return;
        if (!task) {
          setFeedback({
            variant: "error",
            message: "لم يتم العثور على المهمة المطلوبة.",
          });
          return;
        }
        setTitle(task.title);
        setDescription(task.description);
        setCategory(task.category);
        setCompletionDate(task.completionDate);
        setStatus(task.status);
        setResponsibilities(task.responsibilities);
        setTools(task.tools);
        setSkills(task.skills);
        setChallenges(task.challenges);
        setAttachedFile(task.attachmentName ?? null);
      })
      .catch(() => {
        if (active) {
          setFeedback({
            variant: "error",
            message: "تعذر تحميل بيانات المهمة للتعديل.",
          });
        }
      })
      .finally(() => {
        if (active) setLoadingExisting(false);
      });

    return () => {
      active = false;
    };
  }, [user, editTaskId]);

  async function handleImproveWithAI() {
    if (!user || improvingAI) return;
    if (!description.trim()) {
      setFeedback({
        variant: "warning",
        message: "اكتب وصف المهمة أولاً ليتمكن مِراس AI من تحسين صياغته.",
      });
      return;
    }

    setImprovingAI(true);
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
          title: title.trim(),
          description: description.trim(),
          responsibilities: responsibilities.trim(),
          tools: tools.trim(),
          challenges: challenges.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "تعذر تحسين الصياغة عبر مِراس AI.");
      }

      if (data.improvedDescription) {
        setDescription(data.improvedDescription);
      }
      if (Array.isArray(data.extractedSkills) && data.extractedSkills.length > 0 && !skills.trim()) {
        setSkills(data.extractedSkills.join("، "));
      }
      setFeedback({
        variant: "success",
        message: "تم تحسين صياغة المهمة أكاديمياً استناداً إلى مدخلاتك فقط.",
      });
    } catch (err: unknown) {
      setFeedback({
        variant: "error",
        message:
          err instanceof Error
            ? err.message
            : "تعذر الاتصال بخدمة مِراس AI. تأكد من إعداد GEMINI_API_KEY.",
      });
    } finally {
      setImprovingAI(false);
    }
  }

  async function handleSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!user || saving) return;

    setSaving(true);
    setFeedback(null);

    const payload = {
      title: title.trim(),
      description: description.trim(),
      category,
      completionDate,
      status,
      responsibilities: responsibilities.trim(),
      tools: tools.trim(),
      skills: skills.trim(),
      challenges: challenges.trim(),
      attachmentName: attachedFile,
    };

    try {
      if (editTaskId) {
        await updateTask(user.uid, editTaskId, payload);
        setFeedback({
          variant: "success",
          message: "تم تحديث المهمة بنجاح.",
        });
      } else {
        await createTask(user.uid, payload);
        setFeedback({
          variant: "success",
          message: "تم حفظ المهمة بنجاح وإضافتها إلى سجل مِراس AI.",
        });
      }
      router.push("/tasks");
    } catch {
      setFeedback({
        variant: "error",
        message: "تعذر حفظ المهمة في Firestore. حاول مرة أخرى.",
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppShell className="px-page-margin py-gutter-xl gap-gutter-lg">
      {/* Contextual Header */}
      <BackHeader
        backHref="/tasks"
        backAriaLabel="العودة إلى المهام"
        center={
          <h1 className="font-headline text-title-lg text-light-primary">
            {editTaskId ? "تعديل المهمة" : "توثيق مهمة جديدة"}
          </h1>
        }
      />

      <main className="flex flex-col gap-gutter-lg pb-gutter-xl">
        {loadingExisting ? (
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-xl text-center font-body text-body-sm text-light-on-surface-variant">
            جارٍ تحميل بيانات المهمة...
          </div>
        ) : (
          <form onSubmit={handleSave} className="flex flex-col gap-gutter-lg">
            {/* Core Info */}
            <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-light-on-surface">
                  عنوان المهمة
                </span>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="مثال: فحص أجهزة الحاسب وتحديث بيانات الشبكة"
                  className="w-full rounded bg-light-surface-container-lowest border border-light-outline-variant px-gutter-md py-gutter-md text-body-md text-light-on-surface focus:border-light-secondary focus:ring-1 focus:ring-light-secondary focus:outline-none"
                />
              </label>

              <div className="flex flex-col gap-gutter-xs">
                <div className="flex items-center justify-between gap-gutter-sm">
                  <label
                    htmlFor="taskDesc"
                    className="font-label text-label-md text-light-on-surface"
                  >
                    وصف المهمة
                  </label>
                  <button
                    type="button"
                    disabled={improvingAI}
                    onClick={handleImproveWithAI}
                    className="inline-flex items-center gap-gutter-xs text-light-secondary font-label text-label-sm hover:underline disabled:opacity-60"
                  >
                    <MaterialIcon name="auto_awesome" className="text-title-sm" />
                    <span>
                      {improvingAI ? "جارٍ التحسين..." : "تحسين الصياغة بـ مِراس AI"}
                    </span>
                  </button>
                </div>
                <textarea
                  id="taskDesc"
                  rows={3}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="اشرح ما قمت به بشكل واضح ومباشر..."
                  className="w-full rounded bg-light-surface-container-lowest border border-light-outline-variant px-gutter-md py-gutter-md text-body-md text-light-on-surface focus:border-light-secondary focus:ring-1 focus:ring-light-secondary focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-gutter-md">
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-light-on-surface">
                    التصنيف
                  </span>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full rounded bg-light-surface-container-lowest border border-light-outline-variant px-gutter-md py-gutter-sm text-body-md text-light-on-surface focus:border-light-secondary focus:ring-1 focus:ring-light-secondary focus:outline-none"
                  >
                    <option value="الشبكات والدعم">الشبكات والدعم</option>
                    <option value="التطوير">التطوير</option>
                    <option value="التوثيق">التوثيق</option>
                    <option value="إدارة المشاريع">إدارة المشاريع</option>
                  </select>
                </label>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-light-on-surface">
                    تاريخ الإنجاز
                  </span>
                  <input
                    type="date"
                    required
                    value={completionDate}
                    onChange={(e) => setCompletionDate(e.target.value)}
                    className="w-full rounded bg-light-surface-container-lowest border border-light-outline-variant px-gutter-md py-gutter-sm text-body-md text-light-on-surface tabular-nums focus:border-light-secondary focus:ring-1 focus:ring-light-secondary focus:outline-none"
                  />
                </label>
              </div>

              {/* Completion Status */}
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-light-on-surface">
                  حالة الإنجاز
                </span>
                <div className="grid grid-cols-2 gap-gutter-sm">
                  <button
                    type="button"
                    onClick={() => setStatus("done")}
                    className={`py-gutter-sm rounded border font-label text-label-md transition duration-state-change ${
                      status === "done"
                        ? "border-success bg-success-container text-on-success-container"
                        : "border-light-outline-variant bg-light-surface-container-low text-light-on-surface-variant"
                    }`}
                  >
                    مكتملة
                  </button>
                  <button
                    type="button"
                    onClick={() => setStatus("wip")}
                    className={`py-gutter-sm rounded border font-label text-label-md transition duration-state-change ${
                      status === "wip"
                        ? "border-warning bg-warning-container text-on-warning-container"
                        : "border-light-outline-variant bg-light-surface-container-low text-light-on-surface-variant"
                    }`}
                  >
                    قيد التنفيذ
                  </button>
                </div>
              </div>
            </section>

            {/* Responsibilities, Tools, Skills, Challenges */}
            <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-light-on-surface">
                  المسؤوليات التي نفذتها
                </span>
                <input
                  type="text"
                  value={responsibilities}
                  onChange={(e) => setResponsibilities(e.target.value)}
                  placeholder="مثال: فحص الأصول التقنية، التحقق من اتصال المنافذ"
                  className="w-full rounded bg-light-surface-container-lowest border border-light-outline-variant px-gutter-md py-gutter-md text-body-md text-light-on-surface focus:border-light-secondary focus:ring-1 focus:ring-light-secondary focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-light-on-surface">
                  الأدوات والتقنيات المستخدمة
                </span>
                <input
                  type="text"
                  value={tools}
                  onChange={(e) => setTools(e.target.value)}
                  placeholder="مثال: React, TypeScript, NetBox"
                  className="w-full rounded bg-light-surface-container-lowest border border-light-outline-variant px-gutter-md py-gutter-md text-body-md text-light-on-surface focus:border-light-secondary focus:ring-1 focus:ring-light-secondary focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-light-on-surface">
                  المهارات المكتسبة
                </span>
                <input
                  type="text"
                  value={skills}
                  onChange={(e) => setSkills(e.target.value)}
                  placeholder="افصل بين المهارات بفاصلة (مثال: الدعم الفني، إدارة الشبكات)"
                  className="w-full rounded bg-light-surface-container-lowest border border-light-outline-variant px-gutter-md py-gutter-md text-body-md text-light-on-surface focus:border-light-secondary focus:ring-1 focus:ring-light-secondary focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-light-on-surface">
                  التحديات التي واجهتك
                </span>
                <textarea
                  rows={2}
                  value={challenges}
                  onChange={(e) => setChallenges(e.target.value)}
                  placeholder="اذكر أي تحدٍّ وكيف تعاملت معه (اختياري)"
                  className="w-full rounded bg-light-surface-container-lowest border border-light-outline-variant px-gutter-md py-gutter-md text-body-md text-light-on-surface focus:border-light-secondary focus:ring-1 focus:ring-light-secondary focus:outline-none"
                />
              </label>
            </section>

            {/* Attachments */}
            <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-sm">
              <span className="font-label text-label-md text-light-on-surface">
                المرفقات (اسم الملف المرجعي)
              </span>
              <label className="border border-dashed border-light-outline-variant rounded-md p-gutter-lg flex flex-col items-center gap-gutter-xs bg-light-surface-container-low cursor-pointer hover:border-light-secondary transition duration-state-change">
                <MaterialIcon name="upload_file" className="text-title-lg text-light-secondary" />
                <span className="font-label text-label-md text-light-primary">
                  إرفاق ملف أو لقطة شاشة
                </span>
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  PDF, PNG, JPG حتى ١٠ ميجابايت
                </span>
                <input
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) setAttachedFile(file.name);
                  }}
                />
              </label>

              {attachedFile && (
                <div className="flex items-center justify-between px-gutter-md py-gutter-sm rounded bg-light-secondary-container text-light-on-secondary-container text-label-sm">
                  <span>{attachedFile}</span>
                  <button
                    type="button"
                    onClick={() => setAttachedFile(null)}
                    aria-label="إزالة المرفق"
                    className="hover:opacity-75"
                  >
                    <MaterialIcon name="close" className="text-title-sm" />
                  </button>
                </div>
              )}
            </section>

            {feedback && (
              <StatusFeedback
                variant={feedback.variant}
                message={feedback.message}
                className="py-gutter-md text-body-md"
              />
            )}

            <button
              type="submit"
              disabled={saving}
              className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-lg rounded bg-light-primary text-light-on-primary font-label hover:opacity-90 disabled:opacity-70 transition duration-state-change"
            >
              <MaterialIcon name="save" className="text-title-md" />
              <span className="text-label-lg">
                {saving
                  ? "جارٍ الحفظ..."
                  : editTaskId
                    ? "حفظ التعديلات"
                    : "حفظ المهمة"}
              </span>
            </button>
          </form>
        )}
      </main>
    </AppShell>
  );
}

export default function AddTaskPage() {
  return (
    <ProtectedRoute>
      <Suspense fallback={<div className="min-h-screen max-w-md mx-auto bg-light-surface" />}>
        <AddTaskContent />
      </Suspense>
    </ProtectedRoute>
  );
}
