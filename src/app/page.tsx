"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/components/AuthContext";
import { MaterialIcon } from "@/components/MaterialIcon";
import { MirasLogoMark } from "@/components/MirasLogo";

const VALUE_PILLARS = [
  {
    icon: "schedule",
    iconContainerClass: "bg-light-primary-container text-light-on-primary-container",
    title: "متابعة دقيقة للساعات والحضور",
    description: "سجّل حضورك وانصرافك يومياً وتابع تقدمك نحو إكمال ساعات الجامعة المطلوبة.",
  },
  {
    icon: "task_alt",
    iconContainerClass: "bg-success-container text-on-success-container",
    title: "توثيق منظم للمهام والمهارات",
    description: "احفظ مسؤولياتك، الأدوات المستخدمة، والتحديات مع إمكانية إرفاق الملفات.",
  },
  {
    icon: "auto_awesome",
    iconContainerClass: "bg-light-secondary-container text-light-on-secondary-container",
    title: "تقارير أكاديمية عبر مِراس AI",
    description: "صياغة احترافية مستندة حصراً إلى مهامك المسجلة دون أي اختلاق، جاهزة للتصدير PDF.",
  },
];

export default function WelcomePage() {
  const { user, profile, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading || !user) return;
    if (profile?.onboardingCompleted) {
      router.replace("/home");
    } else {
      router.replace("/training-setup");
    }
  }, [loading, user, profile, router]);

  return (
    <AppShell className="justify-between px-page-margin py-gutter-xl">
      {/* Top Brand Header */}
      <header className="flex items-center justify-between pt-gutter-sm">
        <div className="flex items-center gap-gutter-sm">
          <MirasLogoMark size="md" />
          <div className="flex flex-col">
            <span className="font-title text-title-md text-light-primary leading-none">
              مِراس
            </span>
            <span className="font-label text-label-sm text-light-primary tracking-wide">
              MIRAS
            </span>
          </div>
        </div>
        <span className="text-label-sm px-gutter-md py-gutter-xs rounded-full bg-light-secondary-container text-light-on-secondary-container font-label">
          التدريب التعاوني
        </span>
      </header>

      {/* Hero Content */}
      <main className="flex flex-col gap-gutter-xl my-auto py-gutter-xl">
        <div className="flex flex-col gap-gutter-md">
          <h1 className="font-headline text-display-lg-mobile text-light-primary text-balance">
            نظّم تدريبك التعاوني، وحوّل يومياتك إلى تقارير أكاديمية دقيقة
          </h1>
          <p className="font-body text-body-lg text-light-on-surface-variant text-pretty">
            مساعد ذكي مصمم لطلبة الجامعات لمتابعة الساعات، توثيق المهام اليومية، وصياغة الإنجازات المهنية عبر مِراس AI.
          </p>
        </div>

        {/* 3 Clean Value Pillars */}
        <section className="flex flex-col gap-gutter-md" aria-label="مميزات التطبيق">
          {VALUE_PILLARS.map((pillar) => (
            <div
              key={pillar.title}
              className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex items-start gap-gutter-md"
            >
              <span
                className={`w-10 h-10 shrink-0 rounded inline-flex items-center justify-center ${pillar.iconContainerClass}`}
              >
                <MaterialIcon name={pillar.icon} className="text-title-lg" />
              </span>
              <div className="flex flex-col gap-gutter-xs">
                <h2 className="font-title text-title-sm text-light-on-surface">
                  {pillar.title}
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  {pillar.description}
                </p>
              </div>
            </div>
          ))}
        </section>
      </main>

      {/* Bottom Actions */}
      <footer className="flex flex-col gap-gutter-md pb-gutter-sm">
        <Link
          href="/login?mode=signup"
          className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-lg rounded bg-light-primary text-light-on-primary font-label hover:opacity-90 transition duration-state-change ease-state-change"
        >
          <span className="text-label-lg">ابدأ رحلتك التدريبية</span>
          <MaterialIcon name="arrow_back" className="text-title-md" />
        </Link>

        <Link
          href="/login"
          className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-md rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-primary font-label hover:bg-light-surface-container-low transition duration-state-change ease-state-change"
        >
          <span className="text-label-lg">لدي حساب بالفعل — تسجيل الدخول</span>
        </Link>
      </footer>
    </AppShell>
  );
}
