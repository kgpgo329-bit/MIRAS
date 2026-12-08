import { GoogleGenAI } from "@google/genai";

const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";
const UNSUPPORTED_V1_MODELS = new Set([
  "gemini-flash-latest",
  "gemini-flash-lite-latest",
  "gemini-pro-latest",
  "gemini-2.5-flash",
]);
const GEMINI_TIMEOUT_MS = 45000;

export class GeminiServiceError extends Error {
  status: number;
  constructor(message: string, status = 500) {
    super(message);
    this.name = "GeminiServiceError";
    this.status = status;
  }
}

function sanitizeLogText(text: string): string {
  return text
    .replace(/key=[^&\s"']+/gi, "key=[REDACTED]")
    .replace(/Bearer\s+[^\s"']+/gi, "Bearer [REDACTED]")
    .replace(/AQ\.[A-Za-z0-9_-]+/g, "[REDACTED_KEY]")
    .replace(/AIza[A-Za-z0-9_-]+/g, "[REDACTED_KEY]")
    .slice(0, 400);
}

export function resolveGeminiModel(): string {
  const dedicated = process.env.MIRAS_GEMINI_MODEL?.trim().replace(/^["']|["']$/g, "");
  if (dedicated && !UNSUPPORTED_V1_MODELS.has(dedicated)) {
    return dedicated;
  }
  const fallbackEnv = process.env.GEMINI_MODEL?.trim().replace(/^["']|["']$/g, "");
  if (fallbackEnv && !UNSUPPORTED_V1_MODELS.has(fallbackEnv)) {
    return fallbackEnv;
  }
  return DEFAULT_GEMINI_MODEL;
}

export function getGeminiClient(): { ai: GoogleGenAI; model: string } {
  const apiKey = process.env.GEMINI_API_KEY?.trim().replace(/^["']|["']$/g, "");
  if (!apiKey) {
    throw new GeminiServiceError(
      "مفتاح GEMINI_API_KEY غير مضبوط في إعدادات الخادم. يرجى إضافته لتفعيل مِراس AI.",
      500
    );
  }
  const model = resolveGeminiModel();
  return {
    ai: new GoogleGenAI({
      apiKey,
      apiVersion: "v1",
      httpOptions: { timeout: GEMINI_TIMEOUT_MS },
    }),
    model,
  };
}

export const MIRAS_GROUNDING_SYSTEM_INSTRUCTION = `أنت مساعد أكاديمي عربي متخصص في صياغة تقارير التدريب التعاوني الجامعية (مِراس AI).
قواعد صارمة يجب الالتزام بها دون استثناء:
1. استند حصراً إلى المهام والوصف والمسؤوليات والأدوات والتحديات وبيانات التدريب المقدمة من المتدرب.
2. يُمنع منعاً باتاً اختلاق أو إضافة أي مهام أو مشاريع أو أدوات أو ساعات عمل أو إنجازات لم يذكرها المتدرب صراحةً.
3. استخدم لغة عربية فصحى أكاديمية رصينة وواضحة ومختصرة.
4. التزم بصيغة JSON المطلوبة تماماً.`;

export function parseGeminiJson<T>(rawText: string): T {
  const trimmed = rawText.trim();
  const withoutFences = trimmed
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  try {
    return JSON.parse(withoutFences) as T;
  } catch {
    throw new GeminiServiceError(
      "تعذر قراءة مخرجات مِراس AI بصيغة صالحة. يرجى المحاولة مجدداً.",
      502
    );
  }
}

function extractErrorDetails(err: unknown) {
  const obj = typeof err === "object" && err !== null ? (err as Record<string, unknown>) : {};
  const rawStatus = obj.status ?? obj.statusCode;
  const status = typeof rawStatus === "number" ? rawStatus : Number(rawStatus) || undefined;

  const causeObj =
    typeof obj.cause === "object" && obj.cause !== null
      ? (obj.cause as Record<string, unknown>)
      : null;
  const causeCode = causeObj?.code ? String(causeObj.code) : undefined;
  const causeMessage = causeObj?.message ? String(causeObj.message) : undefined;

  const rawMessage = err instanceof Error ? err.message : String(err ?? "");
  const bodyText = typeof obj.body === "string" ? obj.body : "";
  const combined = `${rawMessage} ${bodyText} ${causeCode ?? ""} ${causeMessage ?? ""}`.trim();

  return {
    name: err instanceof Error ? err.name : typeof err,
    status,
    causeCode,
    combinedLower: combined.toLowerCase(),
    safeLogMessage: sanitizeLogText(combined),
  };
}

export function mapGeminiError(err: unknown, model?: string): GeminiServiceError {
  if (err instanceof GeminiServiceError) return err;

  const details = extractErrorDetails(err);

  console.error("[MIRAS_GEMINI_ERROR]", {
    name: details.name,
    status: details.status ?? null,
    causeCode: details.causeCode ?? null,
    model: model ?? null,
    message: details.safeLogMessage,
  });

  const lower = details.combinedLower;
  const status = details.status;

  if (
    lower.includes("timeout") ||
    lower.includes("timed out") ||
    lower.includes("abort") ||
    details.causeCode === "UND_ERR_CONNECT_TIMEOUT" ||
    details.causeCode === "UND_ERR_HEADERS_TIMEOUT" ||
    details.causeCode === "ETIMEDOUT"
  ) {
    return new GeminiServiceError(
      "انتهت مهلة الاتصال بخدمة مِراس AI. يرجى المحاولة مجدداً.",
      504
    );
  }

  if (status === 429 || lower.includes("resource_exhausted") || lower.includes("quota")) {
    return new GeminiServiceError(
      "تم تجاوز حد الطلبات المسموح به لخدمة مِراس AI حالياً. حاول بعد قليل.",
      429
    );
  }

  if (status === 404 || lower.includes("not_found")) {
    return new GeminiServiceError(
      "النموذج المحدد غير متاح على إصدار Gemini API الحالي.",
      502
    );
  }

  if (
    lower.includes("location is not supported") ||
    lower.includes("unsupported region") ||
    lower.includes("failed_precondition")
  ) {
    return new GeminiServiceError(
      "خدمة مِراس AI غير مدعومة من المنطقة الجغرافية الحالية لخادم النشر.",
      502
    );
  }

  if (
    status === 401 ||
    status === 403 ||
    lower.includes("api_key_invalid") ||
    lower.includes("api key not valid") ||
    lower.includes("permission_denied")
  ) {
    return new GeminiServiceError(
      "مفتاح Gemini API غير صالح أو لا يملك الصلاحية المطلوبة.",
      502
    );
  }

  if (status === 400 || lower.includes("invalid_argument")) {
    return new GeminiServiceError(
      "تعذر معالجة طلب مِراس AI. تحقق من إعدادات المفتاح والنموذج في الخادم.",
      502
    );
  }

  if (
    status === 503 ||
    status === 500 ||
    lower.includes("unavailable") ||
    lower.includes("overloaded")
  ) {
    return new GeminiServiceError(
      "خدمة مِراس AI تواجه ضغطاً مؤقتاً حالياً. يرجى المحاولة بعد قليل.",
      503
    );
  }

  if (
    lower.includes("fetch failed") ||
    lower.includes("network") ||
    details.causeCode === "ECONNRESET" ||
    details.causeCode === "ECONNREFUSED" ||
    details.causeCode === "ENOTFOUND" ||
    details.causeCode === "EAI_AGAIN"
  ) {
    return new GeminiServiceError(
      "تعذر الوصول إلى خادم Gemini API. تحقق من الاتصال بالإنترنت.",
      503
    );
  }

  return new GeminiServiceError(
    "حدث خطأ غير متوقع أثناء الاتصال بخدمة مِراس AI.",
    500
  );
}

export async function generateGroundedJson<T>(prompt: string): Promise<T> {
  const { ai, model } = getGeminiClient();

  let timeoutHandle: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timeoutHandle = setTimeout(() => {
      reject(
        new GeminiServiceError(
          "انتهت مهلة انتظار استجابة مِراس AI. يرجى المحاولة مرة أخرى.",
          504
        )
      );
    }, GEMINI_TIMEOUT_MS);
  });

  try {
    const response = await Promise.race([
      ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          systemInstruction: MIRAS_GROUNDING_SYSTEM_INSTRUCTION,
          responseMimeType: "application/json",
          temperature: 0.2,
        },
      }),
      timeoutPromise,
    ]);

    const text = response.text;
    if (!text || !text.trim()) {
      console.error("[MIRAS_GEMINI_EMPTY_RESPONSE]", {
        model,
        finishReason: response.candidates?.[0]?.finishReason ?? null,
      });
      throw new GeminiServiceError(
        "لم يُرجع مِراس AI استجابة صالحة. يرجى المحاولة مجدداً.",
        502
      );
    }

    return parseGeminiJson<T>(text);
  } catch (err: unknown) {
    throw mapGeminiError(err, model);
  } finally {
    if (timeoutHandle) clearTimeout(timeoutHandle);
  }
}
