"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "./AppShell";
import { MaterialIcon } from "./MaterialIcon";
import { useAuth } from "./AuthContext";

interface ProtectedRouteProps {
  children: React.ReactNode;
  requireOnboarding?: boolean;
}

export function ProtectedRoute({
  children,
  requireOnboarding = true,
}: ProtectedRouteProps) {
  const { user, profile, loading, configured } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading || !configured) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    if (requireOnboarding && !profile?.onboardingCompleted) {
      router.replace("/training-setup");
    }
  }, [loading, configured, user, profile, requireOnboarding, router]);

  if (!configured) {
    return (
      <AppShell className="px-page-margin py-gutter-xl justify-center items-center">
        <div className="w-full bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-xl flex flex-col gap-gutter-md text-center">
          <MaterialIcon name="settings" className="text-display-lg-mobile text-warning mx-auto" />
          <h1 className="font-headline text-title-lg text-light-primary">
            إعداد Firebase مطلوب للتشغيل الفعلي
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            يرجى نسخ ملف <code className="font-mono text-label-md">.env.local.example</code> إلى{" "}
            <code className="font-mono text-label-md">.env.local</code> وتعبئة مفاتيح مشروع Firebase وGemini API ثم إعادة تشغيل التطبيق.
          </p>
        </div>
      </AppShell>
    );
  }

  if (loading || !user || (requireOnboarding && !profile?.onboardingCompleted)) {
    return (
      <AppShell className="px-page-margin py-gutter-xl justify-center items-center gap-gutter-md">
        <div className="w-10 h-10 rounded-full border-2 border-light-outline-variant border-t-light-primary animate-spin" />
        <p className="font-label text-label-md text-light-on-surface-variant">
          جارٍ التحقق من الجلسة وتحميل بياناتك...
        </p>
      </AppShell>
    );
  }

  return <>{children}</>;
}
