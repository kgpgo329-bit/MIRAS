"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/components/AuthContext";
import { BackHeader } from "@/components/BackHeader";
import { MaterialIcon } from "@/components/MaterialIcon";
import { MirasLogoMark } from "@/components/MirasLogo";
import { StatusFeedback } from "@/components/StatusFeedback";
import {
  getFirebaseAuthErrorCode,
  getFirebaseAuthErrorMessage,
  normalizeAuthEmail,
  sendPasswordReset,
  signInWithEmail,
  signInWithGoogle,
  signUpWithEmail,
} from "@/lib/firebase/authService";
import { auth, isFirebaseConfigured } from "@/lib/firebase/client";
import { getUserProfile } from "@/lib/firebase/firestore";

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, profile, loading } = useAuth();

  const initialMode = searchParams.get("mode") === "signup" ? "signup" : "login";
  const [mode, setMode] = useState<"login" | "signup">(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [feedback, setFeedback] = useState<{
    message: string;
    variant: "success" | "error" | "warning";
  } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setMode(searchParams.get("mode") === "signup" ? "signup" : "login");
  }, [searchParams]);

  useEffect(() => {
    if (loading || !user || isSubmitting) return;
    if (profile?.onboardingCompleted) {
      router.replace("/home");
    } else {
      router.replace("/training-setup");
    }
  }, [loading, user, profile, isSubmitting, router]);

  function switchMode(nextMode: "login" | "signup") {
    if (nextMode === mode) return;
    setMode(nextMode);
    setPassword("");
    setConfirmPassword("");
    setShowPassword(false);
    setFeedback(null);
  }

  async function routeAfterAuth(uid: string) {
    try {
      const existing = await getUserProfile(uid);
      if (existing?.onboardingCompleted) {
        router.replace("/home");
      } else {
        router.replace("/training-setup");
      }
    } catch {
      router.replace("/training-setup");
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (isSubmitting) return;

    if (!isFirebaseConfigured || !auth) {
      setFeedback({
        variant: "error",
        message: "إعدادات Firebase غير مكتملة في ملف .env.local.",
      });
      return;
    }

    const normalizedEmail = normalizeAuthEmail(email);
    if (!normalizedEmail || !password) {
      setFeedback({
        variant: "error",
        message: "يرجى إدخال البريد الإلكتروني وكلمة المرور.",
      });
      return;
    }

    if (mode === "signup" && password !== confirmPassword) {
      setFeedback({
        variant: "error",
        message: "كلمتا المرور غير متطابقتين.",
      });
      return;
    }

    setIsSubmitting(true);
    setFeedback(null);

    try {
      const cred =
        mode === "signup"
          ? await signUpWithEmail(auth, normalizedEmail, password)
          : await signInWithEmail(auth, normalizedEmail, password);

      setFeedback({
        variant: "success",
        message:
          mode === "signup"
            ? "تم إنشاء حسابك بنجاح! جارٍ نقلك لإعداد ملف التدريب..."
            : "تم تسجيل الدخول بنجاح! جارٍ تحميل بياناتك...",
      });

      await routeAfterAuth(cred.user.uid);
    } catch (err: unknown) {
      const code = getFirebaseAuthErrorCode(err);
      console.error("[MIRAS_AUTH_ERROR]", { mode, code: code || "unknown" });
      setFeedback({
        variant: "error",
        message: getFirebaseAuthErrorMessage(code),
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handlePasswordReset() {
    if (!isFirebaseConfigured || !auth) {
      setFeedback({
        variant: "error",
        message: "إعدادات Firebase غير مكتملة في ملف .env.local.",
      });
      return;
    }
    const normalizedEmail = normalizeAuthEmail(email);
    if (!normalizedEmail) {
      setFeedback({
        variant: "warning",
        message: "أدخل بريدك الإلكتروني أولاً ثم اضغط على استعادة كلمة المرور.",
      });
      return;
    }

    try {
      await sendPasswordReset(auth, normalizedEmail);
      setFeedback({
        variant: "success",
        message: "تم إرسال رابط استعادة كلمة المرور إلى بريدك الإلكتروني.",
      });
    } catch (err: unknown) {
      const code = getFirebaseAuthErrorCode(err);
      console.error("[MIRAS_AUTH_RESET_ERROR]", { code: code || "unknown" });
      setFeedback({
        variant: "error",
        message: getFirebaseAuthErrorMessage(code),
      });
    }
  }

  async function handleGoogleLogin() {
    if (isSubmitting) return;
    if (!isFirebaseConfigured || !auth) {
      setFeedback({
        variant: "error",
        message: "إعدادات Firebase غير مكتملة في ملف .env.local.",
      });
      return;
    }

    setIsSubmitting(true);
    setFeedback(null);
    try {
      const cred = await signInWithGoogle(auth);
      await routeAfterAuth(cred.user.uid);
    } catch (err: unknown) {
      const code = getFirebaseAuthErrorCode(err);
      console.error("[MIRAS_GOOGLE_AUTH_ERROR]", { code: code || "unknown" });
      setFeedback({
        variant: "error",
        message: getFirebaseAuthErrorMessage(code),
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AppShell className="justify-between px-page-margin py-gutter-xl">
      {/* Top Back Bar */}
      <BackHeader
        backHref="/"
        backAriaLabel="العودة إلى شاشة الترحيب"
        right={
          <div className="flex items-center gap-gutter-sm">
            <MirasLogoMark size="sm" />
            <span className="font-title text-title-sm text-light-primary">MIRAS | مِراس</span>
          </div>
        }
      />

      {/* Main Form Card */}
      <main className="my-auto py-gutter-xl flex flex-col gap-gutter-xl">
        <div className="flex flex-col gap-gutter-xs">
          <h1 className="font-headline text-headline-lg text-light-primary">
            {mode === "signup" ? "إنشاء حساب جديد" : "تسجيل الدخول"}
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            {mode === "signup"
              ? "أنشئ حسابك لبدء توثيق ساعات التدريب التعاوني وإعداد تقاريرك الأكاديمية."
              : "أدخل بياناتك لمتابعة ساعات التدريب وتقاريرك اليومية."}
          </p>
        </div>

        {/* Mode Switch Tabs */}
        <div
          role="tablist"
          aria-label="نوع العملية"
          className="grid grid-cols-2 gap-gutter-xs p-gutter-xs rounded bg-light-surface-container-low border border-light-outline-variant"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === "login"}
            onClick={() => switchMode("login")}
            className={`py-gutter-sm rounded-sm font-label text-label-md transition duration-state-change ${
              mode === "login"
                ? "bg-light-surface-container-lowest text-light-primary"
                : "text-light-on-surface-variant hover:text-light-primary"
            }`}
          >
            تسجيل الدخول
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "signup"}
            onClick={() => switchMode("signup")}
            className={`py-gutter-sm rounded-sm font-label text-label-md transition duration-state-change ${
              mode === "signup"
                ? "bg-light-surface-container-lowest text-light-primary"
                : "text-light-on-surface-variant hover:text-light-primary"
            }`}
          >
            إنشاء حساب جديد
          </button>
        </div>

        <form
          key={mode}
          onSubmit={handleSubmit}
          className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-xl flex flex-col gap-gutter-lg"
        >
          {!isFirebaseConfigured && (
            <StatusFeedback
              variant="warning"
              message="لم يتم ضبط مفاتيح Firebase بعد في .env.local."
            />
          )}

          {/* Email */}
          <label htmlFor={`email-${mode}`} className="flex flex-col gap-gutter-xs w-full">
            <span className="font-label text-label-md text-light-on-surface">
              البريد الجامعي
            </span>
            <div className="relative flex items-center">
              <MaterialIcon
                name="mail"
                className="absolute right-3 text-light-on-surface-variant text-title-md pointer-events-none"
              />
              <input
                id={`email-${mode}`}
                name="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@university.edu.sa"
                inputMode="email"
                autoComplete={mode === "signup" ? "email" : "username"}
                required
                className="w-full rounded bg-light-surface-container-lowest border border-light-outline-variant pr-10 pl-gutter-md py-gutter-md text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-secondary focus:ring-1 focus:ring-light-secondary focus:outline-none"
              />
            </div>
          </label>

          {/* Password */}
          <div className="flex flex-col gap-gutter-xs w-full">
            <div className="flex items-center justify-between">
              <label
                htmlFor={`password-${mode}`}
                className="font-label text-label-md text-light-on-surface"
              >
                كلمة المرور
              </label>
              {mode === "login" && (
                <button
                  type="button"
                  onClick={handlePasswordReset}
                  className="font-label text-label-sm text-light-secondary hover:underline"
                >
                  نسيت كلمة المرور؟
                </button>
              )}
            </div>
            <div className="relative flex items-center">
              <MaterialIcon
                name="lock"
                className="absolute right-3 text-light-on-surface-variant text-title-md pointer-events-none"
              />
              <input
                id={`password-${mode}`}
                name="password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="٦ أحرف على الأقل"
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
                required
                minLength={6}
                className="w-full rounded bg-light-surface-container-lowest border border-light-outline-variant pr-10 pl-10 py-gutter-md text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-secondary focus:ring-1 focus:ring-light-secondary focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label="إظهار أو إخفاء كلمة المرور"
                className="absolute left-3 text-light-on-surface-variant hover:text-light-on-surface"
              >
                <MaterialIcon
                  name={showPassword ? "visibility_off" : "visibility"}
                  className="text-title-md"
                />
              </button>
            </div>
          </div>

          {/* Confirm Password (Signup only) */}
          {mode === "signup" && (
            <label htmlFor="confirm-password-signup" className="flex flex-col gap-gutter-xs w-full">
              <span className="font-label text-label-md text-light-on-surface">
                تأكيد كلمة المرور
              </span>
              <div className="relative flex items-center">
                <MaterialIcon
                  name="lock"
                  className="absolute right-3 text-light-on-surface-variant text-title-md pointer-events-none"
                />
                <input
                  id="confirm-password-signup"
                  name="confirmPassword"
                  type={showPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="أعد إدخال كلمة المرور"
                  autoComplete="new-password"
                  required
                  minLength={6}
                  className="w-full rounded bg-light-surface-container-lowest border border-light-outline-variant pr-10 pl-gutter-md py-gutter-md text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-secondary focus:ring-1 focus:ring-light-secondary focus:outline-none"
                />
              </div>
            </label>
          )}

          {/* Inline Status Notice */}
          {feedback && (
            <StatusFeedback variant={feedback.variant} message={feedback.message} />
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-md rounded bg-light-primary text-light-on-primary font-label hover:opacity-90 disabled:opacity-70 transition duration-state-change ease-state-change"
          >
            <span className="text-label-lg">
              {isSubmitting
                ? "جارٍ المعالجة..."
                : mode === "signup"
                  ? "إنشاء الحساب والمتابعة"
                  : "تسجيل الدخول"}
            </span>
          </button>

          <div className="flex items-center gap-gutter-md">
            <div className="h-px flex-1 bg-light-outline-variant" />
            <span className="font-label text-label-sm text-light-on-surface-variant">
              أو
            </span>
            <div className="h-px flex-1 bg-light-outline-variant" />
          </div>

          <button
            type="button"
            disabled={isSubmitting}
            onClick={handleGoogleLogin}
            className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-md rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-primary font-label hover:bg-light-surface-container-low disabled:opacity-60 transition duration-state-change ease-state-change"
          >
            <MaterialIcon name="school" className="text-title-md text-light-secondary" />
            <span className="text-label-lg">المتابعة عبر حساب Google الجامعي</span>
          </button>
        </form>
      </main>

      {/* Bottom Toggle Link */}
      <footer className="text-center pb-gutter-sm">
        <p className="font-body text-body-md text-light-on-surface-variant">
          {mode === "login" ? "طالب جديد في التدريب التعاوني؟ " : "لديك حساب بالفعل؟ "}
          <button
            type="button"
            onClick={() => switchMode(mode === "login" ? "signup" : "login")}
            className="font-title text-light-secondary hover:underline"
          >
            {mode === "login" ? "إنشاء حساب جديد" : "تسجيل الدخول"}
          </button>
        </p>
      </footer>
    </AppShell>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen max-w-md mx-auto bg-light-surface" />}>
      <LoginContent />
    </Suspense>
  );
}
