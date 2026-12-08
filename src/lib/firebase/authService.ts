import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type Auth,
  type UserCredential,
} from "firebase/auth";

export interface AuthErrorInfo {
  code: string;
  message: string;
}

export function normalizeAuthEmail(email: string): string {
  return email.trim();
}

export function getFirebaseAuthErrorCode(err: unknown): string {
  if (typeof err === "object" && err !== null && "code" in err) {
    return String((err as { code: unknown }).code ?? "");
  }
  return "";
}

export function getFirebaseAuthErrorMessage(code: string): string {
  switch (code) {
    case "auth/invalid-email":
      return "صيغة البريد الإلكتروني غير صحيحة.";
    case "auth/user-not-found":
      return "لا يوجد حساب مسجل بهذا البريد الإلكتروني.";
    case "auth/wrong-password":
      return "كلمة المرور المدخلة غير صحيحة.";
    case "auth/invalid-credential":
    case "auth/invalid-login-credentials":
      return "البريد الإلكتروني أو كلمة المرور غير صحيحة.";
    case "auth/user-disabled":
      return "تم تعطيل هذا الحساب في إعدادات المصادقة.";
    case "auth/email-already-in-use":
      return "هذا البريد الإلكتروني مسجل مسبقاً. يمكنك تسجيل الدخول مباشرة.";
    case "auth/weak-password":
      return "يجب أن تتكون كلمة المرور من ٦ أحرف على الأقل.";
    case "auth/missing-password":
      return "يرجى إدخال كلمة المرور.";
    case "auth/too-many-requests":
      return "تم تجاوز عدد المحاولات المسموح به مؤقتاً. يرجى الانتظار قليلاً ثم المحاولة.";
    case "auth/network-request-failed":
      return "تعذر الاتصال بخادم Firebase Authentication. تحقق من اتصال الإنترنت.";
    case "auth/unauthorized-domain":
      return "نطاق هذا الموقع غير مصرح به في إعدادات Firebase Authentication (Authorized Domains).";
    case "auth/popup-closed-by-user":
      return "تم إغلاق نافذة تسجيل الدخول قبل إتمام العملية.";
    case "auth/operation-not-allowed":
      return "طريقة الدخول هذه غير مفعّلة في إعدادات مشروع Firebase.";
    case "auth/internal-error":
      return "حدث خطأ داخلي في خدمة المصادقة. حاول مرة أخرى.";
    default:
      return code
        ? `تعذر إتمام المصادقة (${code}). يرجى المحاولة مجدداً.`
        : "تعذر إتمام المصادقة. يرجى التحقق من اتصالك والمحاولة مجدداً.";
  }
}

export interface AuthAdapters {
  createUser: (auth: Auth, email: string, password: string) => Promise<UserCredential>;
  signInUser: (auth: Auth, email: string, password: string) => Promise<UserCredential>;
  signOutUser: (auth: Auth) => Promise<void>;
  sendReset: (auth: Auth, email: string) => Promise<void>;
  signInGoogle: (auth: Auth) => Promise<UserCredential>;
}

const defaultAdapters: AuthAdapters = {
  createUser: createUserWithEmailAndPassword,
  signInUser: signInWithEmailAndPassword,
  signOutUser: signOut,
  sendReset: sendPasswordResetEmail,
  signInGoogle: (authInstance: Auth) =>
    signInWithPopup(authInstance, new GoogleAuthProvider()),
};

export async function signUpWithEmail(
  authInstance: Auth,
  email: string,
  password: string,
  adapters: Pick<AuthAdapters, "createUser"> = defaultAdapters
): Promise<UserCredential> {
  const normalizedEmail = normalizeAuthEmail(email);
  // Pass password verbatim without trimming or case transformation
  return adapters.createUser(authInstance, normalizedEmail, password);
}

export async function signInWithEmail(
  authInstance: Auth,
  email: string,
  password: string,
  adapters: Pick<AuthAdapters, "signInUser"> = defaultAdapters
): Promise<UserCredential> {
  const normalizedEmail = normalizeAuthEmail(email);
  // Pass password verbatim without trimming or case transformation
  return adapters.signInUser(authInstance, normalizedEmail, password);
}

export async function signOutAccount(
  authInstance: Auth,
  adapters: Pick<AuthAdapters, "signOutUser"> = defaultAdapters
): Promise<void> {
  await adapters.signOutUser(authInstance);
}

export async function sendPasswordReset(
  authInstance: Auth,
  email: string,
  adapters: Pick<AuthAdapters, "sendReset"> = defaultAdapters
): Promise<void> {
  await adapters.sendReset(authInstance, normalizeAuthEmail(email));
}

export async function signInWithGoogle(
  authInstance: Auth,
  adapters: Pick<AuthAdapters, "signInGoogle"> = defaultAdapters
): Promise<UserCredential> {
  return adapters.signInGoogle(authInstance);
}
