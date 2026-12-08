"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/components/AuthContext";
import { BottomNav } from "@/components/BottomNav";
import { MaterialIcon } from "@/components/MaterialIcon";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { StatusFeedback } from "@/components/StatusFeedback";
import { deleteTask, listTasks, updateTask } from "@/lib/firebase/firestore";
import { formatArabicShortDate, toArabicDigits } from "@/lib/formatters";
import type { TaskRecord } from "@/types/miras";

const CATEGORIES = [
  "الكل",
  "الشبكات والدعم",
  "التطوير",
  "التوثيق",
  "إدارة المشاريع",
];

function TasksContent() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState<TaskRecord[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>("الكل");
  const [loading, setLoading] = useState(true);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    variant: "success" | "error";
    message: string;
  } | null>(null);

  const loadTasks = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const list = await listTasks(user.uid);
      setTasks(list);
    } catch {
      setFeedback({
        variant: "error",
        message: "تعذر تحميل المهام من قاعدة البيانات.",
      });
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  async function handleToggleStatus(task: TaskRecord) {
    if (!user || busyId) return;
    const nextStatus = task.status === "done" ? "wip" : "done";
    setBusyId(task.id);
    try {
      await updateTask(user.uid, task.id, { status: nextStatus });
      setTasks((prev) =>
        prev.map((t) => (t.id === task.id ? { ...t, status: nextStatus } : t))
      );
    } catch {
      setFeedback({
        variant: "error",
        message: "تعذر تحديث حالة المهمة.",
      });
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(taskId: string) {
    if (!user || busyId) return;
    setBusyId(taskId);
    try {
      await deleteTask(user.uid, taskId);
      setTasks((prev) => prev.filter((t) => t.id !== taskId));
      setConfirmDeleteId(null);
      setFeedback({
        variant: "success",
        message: "تم حذف المهمة بنجاح.",
      });
    } catch {
      setFeedback({
        variant: "error",
        message: "تعذر حذف المهمة.",
      });
    } finally {
      setBusyId(null);
    }
  }

  const filteredTasks =
    selectedCategory === "الكل"
      ? tasks
      : tasks.filter((task) => task.category === selectedCategory);

  return (
    <AppShell withBottomNav>
      {/* Header */}
      <header className="px-page-margin pt-gutter-xl pb-gutter-md flex items-center justify-between">
        <div className="flex flex-col gap-gutter-xs">
          <h1 className="font-headline text-headline-md text-light-primary">
            المهام والإنجازات
          </h1>
          <span className="font-body text-body-sm text-light-on-surface-variant">
            وثّق مهامك اليومية لبناء تقريرك الأكاديمي
          </span>
        </div>
        <Link
          href="/add-task"
          className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-light-primary text-light-on-primary font-label text-label-md hover:opacity-90"
        >
          <MaterialIcon name="add" className="text-title-md" />
          <span>إضافة مهمة</span>
        </Link>
      </header>

      <main className="px-page-margin flex flex-col gap-gutter-lg">
        {feedback && (
          <StatusFeedback variant={feedback.variant} message={feedback.message} />
        )}

        {/* Miras AI Workspace Banner */}
        <section
          aria-label="المساعد الذكي مِراس AI"
          className="bg-light-surface-container-lowest border border-light-secondary rounded-md p-gutter-lg flex flex-col gap-gutter-md"
        >
          <div className="flex items-start justify-between gap-gutter-md">
            <div className="flex items-center gap-gutter-sm">
              <span className="w-10 h-10 rounded-full bg-light-secondary-container text-light-on-secondary-container flex items-center justify-center shrink-0">
                <MaterialIcon name="auto_awesome" className="text-title-lg" />
              </span>
              <div className="flex flex-col">
                <h2 className="font-title text-title-md text-light-primary">مِراس AI</h2>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  تحليل مهامك المسجلة وصياغة تقارير أكاديمية احترافية
                </p>
              </div>
            </div>
            <span className="text-label-sm px-gutter-sm py-gutter-xs rounded-full bg-light-secondary-container text-light-on-secondary-container font-label shrink-0 tabular-nums">
              {tasks.length > 0
                ? `${toArabicDigits(tasks.length)} مهام جاهزة`
                : "لا توجد مهام"}
            </span>
          </div>

          <Link
            href="/ai-assistant"
            className="w-full inline-flex items-center justify-center gap-gutter-sm py-gutter-md px-gutter-lg rounded bg-light-secondary text-light-on-secondary font-label hover:opacity-90 transition duration-state-change"
          >
            <MaterialIcon name="description" className="text-title-md" />
            <span className="text-label-lg">إنشاء تقرير بالذكاء الاصطناعي</span>
          </Link>
        </section>

        {/* Category Filter Chips */}
        <div
          className="flex items-center gap-gutter-sm overflow-x-auto pb-gutter-xs"
          role="group"
          aria-label="تصنيفات المهام"
        >
          {CATEGORIES.map((cat) => {
            const isSelected = selectedCategory === cat;
            const label =
              cat === "الكل" ? `الكل (${toArabicDigits(tasks.length)})` : cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`shrink-0 px-gutter-md py-gutter-xs rounded-full font-label text-label-md transition duration-state-change ${
                  isSelected
                    ? "bg-light-primary text-light-on-primary"
                    : "bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface-variant hover:text-light-primary"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        {/* Tasks List */}
        {loading ? (
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-xl text-center font-body text-body-sm text-light-on-surface-variant">
            جارٍ تحميل مهامك...
          </div>
        ) : filteredTasks.length > 0 ? (
          <section aria-label="قائمة المهام" className="flex flex-col gap-gutter-md">
            {filteredTasks.map((task) => {
              const skillChips = Array.from(
                new Set(
                  (task.skills ?? "")
                    .split(/[،,]/)
                    .map((s) => s.replace(/\s+/g, " ").trim())
                    .filter(Boolean)
                )
              ).slice(0, 4);

              return (
                <article
                  key={task.id}
                  className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-sm"
                >
                  <header className="flex items-start justify-between gap-gutter-sm">
                    <div className="flex flex-col gap-gutter-xs">
                      <h3 className="font-title text-title-md text-light-on-surface">
                        {task.title}
                      </h3>
                      <span className="font-body text-body-sm text-light-on-surface-variant">
                        {task.category} • {formatArabicShortDate(task.completionDate)}
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={busyId === task.id}
                      onClick={() => handleToggleStatus(task)}
                      title="اضغط لتغيير حالة الإنجاز"
                      className={`text-label-sm px-gutter-sm py-gutter-xs rounded-full font-label shrink-0 transition duration-state-change ${
                        task.status === "done"
                          ? "bg-success-container text-on-success-container"
                          : "bg-warning-container text-on-warning-container"
                      }`}
                    >
                      {task.status === "done" ? "مكتملة" : "قيد التنفيذ"}
                    </button>
                  </header>

                  <p className="font-body text-body-md text-light-on-surface-variant">
                    {task.description}
                  </p>

                  {skillChips.length > 0 && (
                    <div className="flex flex-wrap gap-gutter-xs pt-gutter-xs">
                      {skillChips.map((tag, index) => (
                        <span
                          key={`${task.id}-skill-${index}-${tag}`}
                          className="text-label-sm px-gutter-sm py-gutter-xs rounded bg-light-surface-container-low text-light-on-surface-variant font-label"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}

                  <footer className="pt-gutter-sm border-t border-light-outline-variant/60 flex items-center justify-between gap-gutter-sm">
                    <div className="flex items-center gap-gutter-md">
                      <Link
                        href={`/add-task?id=${task.id}`}
                        className="inline-flex items-center gap-gutter-xs text-light-secondary font-label text-label-sm hover:underline"
                      >
                        <MaterialIcon name="edit" className="text-title-sm" />
                        <span>تعديل</span>
                      </Link>

                      {confirmDeleteId === task.id ? (
                        <div className="inline-flex items-center gap-gutter-xs">
                          <button
                            type="button"
                            disabled={busyId === task.id}
                            onClick={() => handleDelete(task.id)}
                            className="text-label-sm px-gutter-sm py-gutter-xs rounded bg-light-error text-light-on-error font-label"
                          >
                            تأكيد الحذف
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="text-label-sm px-gutter-sm py-gutter-xs rounded border border-light-outline-variant text-light-on-surface-variant font-label"
                          >
                            إلغاء
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(task.id)}
                          className="inline-flex items-center gap-gutter-xs text-light-error font-label text-label-sm hover:underline"
                        >
                          <MaterialIcon name="delete" className="text-title-sm" />
                          <span>حذف</span>
                        </button>
                      )}
                    </div>

                    {task.attachmentName && (
                      <span className="inline-flex items-center gap-gutter-xs text-light-on-surface-variant text-label-sm">
                        <MaterialIcon name="attach_file" className="text-title-sm" />
                        <span className="truncate max-w-[120px]">
                          {task.attachmentName}
                        </span>
                      </span>
                    )}
                  </footer>
                </article>
              );
            })}
          </section>
        ) : (
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-xl flex flex-col items-center text-center gap-gutter-sm">
            <MaterialIcon
              name="inventory_2"
              className="text-display-lg-mobile text-light-outline"
            />
            <h3 className="font-title text-title-sm text-light-on-surface">
              {tasks.length === 0
                ? "لم تسجل أي مهام بعد"
                : "لا توجد مهام في هذا التصنيف"}
            </h3>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              ابدأ بتوثيق مهمة جديدة ليتمكن مِراس AI من تضمينها في تقاريرك الأكاديمية.
            </p>
            <Link
              href="/add-task"
              className="mt-gutter-xs inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded bg-light-primary text-light-on-primary font-label text-label-md hover:opacity-90"
            >
              <MaterialIcon name="add" className="text-title-sm" />
              <span>توثيق أول مهمة</span>
            </Link>
          </div>
        )}
      </main>

      <BottomNav activeTab="tasks" />
    </AppShell>
  );
}

export default function TasksPage() {
  return (
    <ProtectedRoute>
      <TasksContent />
    </ProtectedRoute>
  );
}
