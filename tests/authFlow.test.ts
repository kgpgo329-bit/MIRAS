import test from "node:test";
import assert from "node:assert/strict";
import type { Auth, User, UserCredential } from "firebase/auth";
import {
  getFirebaseAuthErrorCode,
  getFirebaseAuthErrorMessage,
  normalizeAuthEmail,
  signInWithEmail,
  signOutAccount,
  signUpWithEmail,
  type AuthAdapters,
} from "../src/lib/firebase/authService.ts";

interface StoredAuthUser {
  uid: string;
  email: string;
  password: string;
}

class FakeFirebaseBackend {
  users = new Map<string, StoredAuthUser>();

  createClientSession() {
    let currentUser: User | null = null;
    const fakeAuth = {} as Auth;
    const calls: string[] = [];

    const adapters: Pick<
      AuthAdapters,
      "createUser" | "signInUser" | "signOutUser"
    > = {
      createUser: async (_auth, email, password) => {
        calls.push("createUserWithEmailAndPassword");
        const key = email.toLowerCase();
        if (this.users.has(key)) {
          throw { code: "auth/email-already-in-use" };
        }
        const uid = `uid-${this.users.size + 1}`;
        this.users.set(key, { uid, email, password });
        currentUser = { uid, email } as User;
        return { user: currentUser } as UserCredential;
      },
      signInUser: async (_auth, email, password) => {
        calls.push("signInWithEmailAndPassword");
        const key = email.toLowerCase();
        const stored = this.users.get(key);
        if (!stored || stored.password !== password) {
          throw { code: "auth/invalid-credential" };
        }
        currentUser = { uid: stored.uid, email: stored.email } as User;
        return { user: currentUser } as UserCredential;
      },
      signOutUser: async () => {
        calls.push("signOut");
        currentUser = null;
      },
    };

    return {
      auth: fakeAuth,
      adapters,
      calls,
      getCurrentUser: () => currentUser,
    };
  }
}

test("full auth lifecycle: signup -> signOut -> signIn -> reopen site -> signIn with exact original password", async () => {
  const backend = new FakeFirebaseBackend();
  const rawEmail = "  Student.Test@KSU.edu.sa  ";
  const originalPassword = "MiRas#Pass2026! ";

  // 1. إنشاء حساب جديد
  const session1 = backend.createClientSession();
  const signUpCred = await signUpWithEmail(
    session1.auth,
    rawEmail,
    originalPassword,
    session1.adapters
  );
  assert.equal(signUpCred.user.email, normalizeAuthEmail(rawEmail));
  assert.equal(session1.getCurrentUser()?.uid, signUpCred.user.uid);
  assert.deepEqual(session1.calls, ["createUserWithEmailAndPassword"]);

  // 2. تسجيل الخروج
  await signOutAccount(session1.auth, session1.adapters);
  assert.equal(session1.getCurrentUser(), null);

  // 3. تسجيل الدخول بنفس كلمة المرور الأصلية
  const signInCred = await signInWithEmail(
    session1.auth,
    "student.test@ksu.edu.sa",
    originalPassword,
    session1.adapters
  );
  assert.equal(signInCred.user.uid, signUpCred.user.uid);
  assert.equal(session1.getCurrentUser()?.uid, signUpCred.user.uid);

  // 4. إغلاق الموقع وفتحه مجدداً (جلسة عميل جديدة كلياً بدون ذاكرة مؤقتة)
  const session2 = backend.createClientSession();
  assert.equal(session2.getCurrentUser(), null);

  // 5. تسجيل الدخول مرة أخرى بنفس البيانات الأصلية
  const reopenCred = await signInWithEmail(
    session2.auth,
    rawEmail,
    originalPassword,
    session2.adapters
  );
  assert.equal(reopenCred.user.uid, signUpCred.user.uid);
  assert.deepEqual(session2.calls, ["signInWithEmailAndPassword"]);
});

test("login rejects altered password and preserves verbatim password characters", async () => {
  const backend = new FakeFirebaseBackend();
  const session = backend.createClientSession();
  const originalPassword = "ExactPassword!99";

  await signUpWithEmail(
    session.auth,
    "user@example.com",
    originalPassword,
    session.adapters
  );
  await signOutAccount(session.auth, session.adapters);

  await assert.rejects(
    () =>
      signInWithEmail(
        session.auth,
        "user@example.com",
        originalPassword.toLowerCase(),
        session.adapters
      ),
    (err: unknown) => getFirebaseAuthErrorCode(err) === "auth/invalid-credential"
  );
});

test("Firebase Auth error codes map to specific Arabic messages without masking", () => {
  assert.equal(
    getFirebaseAuthErrorMessage("auth/wrong-password"),
    "كلمة المرور المدخلة غير صحيحة."
  );
  assert.equal(
    getFirebaseAuthErrorMessage("auth/user-not-found"),
    "لا يوجد حساب مسجل بهذا البريد الإلكتروني."
  );
  assert.equal(
    getFirebaseAuthErrorMessage("auth/invalid-credential"),
    "البريد الإلكتروني أو كلمة المرور غير صحيحة."
  );
  assert.equal(
    getFirebaseAuthErrorMessage("auth/user-disabled"),
    "تم تعطيل هذا الحساب في إعدادات المصادقة."
  );
  assert.equal(
    getFirebaseAuthErrorMessage("auth/network-request-failed"),
    "تعذر الاتصال بخادم Firebase Authentication. تحقق من اتصال الإنترنت."
  );
  assert.match(
    getFirebaseAuthErrorMessage("auth/unauthorized-domain"),
    /Authorized Domains/
  );
  assert.match(
    getFirebaseAuthErrorMessage("auth/custom-unknown-code"),
    /auth\/custom-unknown-code/
  );
});
