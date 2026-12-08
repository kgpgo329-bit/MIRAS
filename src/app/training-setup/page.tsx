"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/components/AuthContext";
import { BackHeader } from "@/components/BackHeader";
import { MaterialIcon } from "@/components/MaterialIcon";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { StatusFeedback } from "@/components/StatusFeedback";
import { saveUserProfile } from "@/lib/firebase/firestore";
import { getLocalDateKey } from "@/lib/formatters";

const HOUR_PRESETS = [
  { value: 160, label: "١٦٠ ساعة" },
  { value: 240, label: "٢٤٠ ساعة" },
  { value: 320, label: "٣٢٠ ساعة" },
];

function TrainingSetupContent() {
  const router = useRouter();
  const { user, profile, refreshProfile, signOut } = useAuth();

  const [studentName, setStudentName] = useState("");
  const [universityMajor, setUniversityMajor] = useState("");
  const [organization, setOrganization] = useState("");
  const [supervisor, setSupervisor] = useState("");
  const [startDate, setStartDate] = useState(getLocalDateKey());
  const [endDate, setEndDate] = useState("");
  const [requiredHours, setRequiredHours] = useState<number>(240);
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    variant: "success" | "error";
    message: string;
  } | null>(null);

  useEffect(() => {
    if (profile) {
      setStudentName(profile.studentName ?? "");
      setUniversityMajor(profile.universityMajor ?? "");
      setOrganization(profile.organization ?? "");
      setSupervisor(profile.supervisor ?? "");
      setStartDate(profile.startDate || getLocalDateKey());
      setEndDate(profile.endDate ?? "");
      setRequiredHours(profile.requiredHours || 240);
    } else if (user?.displayName) {
      setStudentName(user.displayName);
    }
  }, [profile, user]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!user || isSaving) return;

    if (endDate && startDate && endDate < startDate) {
      setFeedback({
        variant: "error",
        message: "تاريخ النهاية يجب أن يكون بعد تاريخ البداية.",
      });
      return;
    }

    setIsSaving(true);
    setFeedback(null);

    try {
      await saveUserProfile(user.uid, {
        email: user.email ?? "",
        studentName: studentName.trim(),
        universityMajor: universityMajor.trim(),
        organization: organization.trim(),
        supervisor: supervisor.trim(),
        startDate,
        endDate,
        requiredHours: Math.max(40, Math.min(1000, Number(requiredHours) || 240)),
        onboardingCompleted: true,
      });

      await refreshProfile();
      setFeedback({
        variant: "success",
        message: "تم حفظ بيانات التدريب بنجاح! جارٍ الانتقال للرئيسية...",
      });
      router.push("/home");
    } catch {
      setFeedback({
        variant: "error",
        message: "تعذر حفظ بيانات التدريب. تأكد من اتصالك وصلاحيات Firestore.",
      });
    } finally {
      setIsSaving(false);
    }
  }

  async function handleSignOut() {
    await signOut();
    router.replace("/login");
  }

  return (
    <AppShell className="px-page-margin py-gutter-xl gap-gutter-xl">
      {/* Contextual Header */}
      <BackHeader
        backHref={profile?.onboardingCompleted ? "/home" : "/"}
        backAriaLabel="الرجوع"
        center={
          <h1 className="font-title text-title-md text-light-primary">
            إعداد بيانات التدريب
          </h1>
        }
        right={
          <span className="font-label text-label-sm text-light-secondary tabular-nums">
            خطوة ١ من ١
          </span>
        }
      />

      {/* Intro */}
      <div className="flex items-start justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <h2 className="font-headline text-headline-md text-light-on-surface">
            خصّص خطة تدريبك التعاوني
          </h2>
          <p className="font-body text-body-md text-light-on-surface-variant">
            تُستخدم هذه البيانات لحساب ساعاتك المطلوبة وتنسيق ترويسة تقاريرك الأكاديمية تلقائياً.
          </p>
        </div>
      </div>

      {/* Setup Form */}
      <main className="flex flex-col gap-gutter-lg pb-gutter-xl">
        <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-lg">
          <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
            <h3 className="font-title text-title-sm text-light-primary">
              البيانات الأكاديمية
            </h3>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface">
                اسم الطالب / الطالبة
              </span>
              <input
                type="text"
                required
                placeholder="مثال: سارة محمد العتيبي"
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                className="w-full rounded bg-light-surface-container-lowest border border-light-outline-variant px-gutter-md py-gutter-md text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-secondary focus:ring-1 focus:ring-light-secondary focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface">
                الجامعة والتخصص
              </span>
              <input
                type="text"
                required
                placeholder="مثال: جامعة الملك سعود — تقنية المعلومات"
                value={universityMajor}
                onChange={(e) => setUniversityMajor(e.target.value)}
                className="w-full rounded bg-light-surface-container-lowest border border-light-outline-variant px-gutter-md py-gutter-md text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-secondary focus:ring-1 focus:ring-light-secondary focus:outline-none"
              />
            </label>
          </section>

          <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
            <h3 className="font-title text-title-sm text-light-primary">
              جهة التدريب والمدة
            </h3>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface">
                اسم جهة التدريب
              </span>
              <input
                type="text"
                required
                placeholder="مثال: شركة مسار للحلول الرقمية"
                value={organization}
                onChange={(e) => setOrganization(e.target.value)}
                className="w-full rounded bg-light-surface-container-lowest border border-light-outline-variant px-gutter-md py-gutter-md text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-secondary focus:ring-1 focus:ring-light-secondary focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface">
                المشرف الميداني
              </span>
              <input
                type="text"
                required
                placeholder="مثال: م. خالد المنصور"
                value={supervisor}
                onChange={(e) => setSupervisor(e.target.value)}
                className="w-full rounded bg-light-surface-container-lowest border border-light-outline-variant px-gutter-md py-gutter-md text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-secondary focus:ring-1 focus:ring-light-secondary focus:outline-none"
              />
            </label>

            <div className="grid grid-cols-2 gap-gutter-md">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-light-on-surface">
                  تاريخ البداية
                </span>
                <input
                  type="date"
                  required
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full rounded bg-light-surface-container-lowest border border-light-outline-variant px-gutter-md py-gutter-sm text-body-md text-light-on-surface tabular-nums focus:border-light-secondary focus:ring-1 focus:ring-light-secondary focus:outline-none"
                />
              </label>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-light-on-surface">
                  تاريخ النهاية
                </span>
                <input
                  type="date"
                  required
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full rounded bg-light-surface-container-lowest border border-light-outline-variant px-gutter-md py-gutter-sm text-body-md text-light-on-surface tabular-nums focus:border-light-secondary focus:ring-1 focus:ring-light-secondary focus:outline-none"
                />
              </label>
            </div>
          </section>

          {/* Customizable Required Hours */}
          <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <h3 className="font-title text-title-sm text-light-primary">
                الساعات المطلوبة حسب الجامعة
              </h3>
              <span className="text-label-sm px-gutter-sm py-gutter-xs rounded-full bg-light-secondary-container text-light-on-secondary-container font-label">
                قابل للتخصيص
              </span>
            </div>

            <div className="grid grid-cols-3 gap-gutter-sm">
              {HOUR_PRESETS.map((preset) => {
                const isSelected = requiredHours === preset.value;
                return (
                  <button
                    key={preset.value}
                    type="button"
                    onClick={() => setRequiredHours(preset.value)}
                    className={`py-gutter-sm rounded border font-label text-label-md tabular-nums transition duration-state-change ease-state-change ${
                      isSelected
                        ? "border-light-secondary bg-light-secondary-container text-light-on-secondary-container"
                        : "border-light-outline-variant bg-light-surface-container-low text-light-on-surface hover:border-light-secondary"
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface">
                أو أدخل عدد الساعات يدوياً
              </span>
              <div className="relative flex items-center">
                <input
                  type="number"
                  min={40}
                  max={1000}
                  value={requiredHours}
                  onChange={(e) =>
                    setRequiredHours(
                      Math.max(40, Math.min(1000, Number(e.target.value) || 40))
                    )
                  }
                  className="w-full rounded bg-light-surface-container-lowest border border-light-outline-variant px-gutter-md py-gutter-md text-body-md text-light-on-surface tabular-nums focus:border-light-secondary focus:ring-1 focus:ring-light-secondary focus:outline-none"
                />
                <span className="absolute left-3 text-light-on-surface-variant font-label text-label-md">
                  ساعة
                </span>
              </div>
            </label>
          </section>

          {feedback && (
            <StatusFeedback variant={feedback.variant} message={feedback.message} />
          )}

          <button
            type="submit"
            disabled={isSaving}
            className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-lg rounded bg-light-primary text-light-on-primary font-label hover:opacity-90 disabled:opacity-70 transition duration-state-change ease-state-change"
          >
            <span className="text-label-lg">
              {isSaving ? "جارٍ الحفظ..." : "حفظ والانتقال للرئيسية"}
            </span>
            <MaterialIcon name="check" className="text-title-md" />
          </button>

          <button
            type="button"
            onClick={handleSignOut}
            className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-md rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-error font-label hover:bg-light-error-container/40 transition duration-state-change ease-state-change"
          >
            <MaterialIcon name="logout" className="text-title-md" />
            <span className="text-label-lg">تسجيل الخروج ({user?.email})</span>
          </button>
        </form>
      </main>
    </AppShell>
  );
}

export default function TrainingSetupPage() {
  return (
    <ProtectedRoute requireOnboarding={false}>
      <TrainingSetupContent />
    </ProtectedRoute>
  );
}
