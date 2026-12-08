import { NextRequest, NextResponse } from "next/server";
import {
  FirebaseServerError,
  verifyFirebaseIdToken,
} from "@/lib/server/firebaseAuthVerify";
import { GeminiServiceError, generateGroundedJson } from "@/lib/server/gemini";

interface ImproveTaskBody {
  title?: string;
  description?: string;
  responsibilities?: string;
  tools?: string;
  challenges?: string;
}

export async function POST(req: NextRequest) {
  try {
    await verifyFirebaseIdToken(req.headers.get("authorization"));

    const body = (await req.json()) as ImproveTaskBody;
    const description = (body.description ?? "").trim();
    if (!description) {
      return NextResponse.json(
        { error: "يرجى إدخال وصف المهمة قبل طلب التحسين." },
        { status: 400 }
      );
    }

    const prompt = `أعد صياغة المهمة التدريبية التالية بأسلوب أكاديمي مهني باللغة العربية دون إضافة أي معلومات غير موجودة في المدخلات، واستخرج المهارات الفعلية المرتبطة بها فقط.

المدخلات:
- عنوان المهمة: ${body.title ?? "غير محدد"}
- الوصف الأصلي: ${description}
- المسؤوليات: ${body.responsibilities || "غير محددة"}
- الأدوات والتقنيات: ${body.tools || "غير محددة"}
- التحديات: ${body.challenges || "لا توجد"}

أرجع JSON فقط بالشكل التالي:
{
  "improvedDescription": "فقرة أكاديمية موجزة بصيغة احترافية تعكس نفس العمل المذكور فقط",
  "extractedSkills": ["مهارة 1", "مهارة 2"]
}`;

    const parsed = await generateGroundedJson<{
      improvedDescription?: string;
      extractedSkills?: string[];
    }>(prompt);

    return NextResponse.json({
      improvedDescription: (parsed.improvedDescription ?? description).trim(),
      extractedSkills: Array.isArray(parsed.extractedSkills)
        ? parsed.extractedSkills.filter((s) => typeof s === "string" && s.trim())
        : [],
    });
  } catch (err: unknown) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json(
        { error: "يجب تسجيل الدخول أولاً لاستخدام مِراس AI." },
        { status: 401 }
      );
    }
    if (err instanceof FirebaseServerError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    if (err instanceof GeminiServiceError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    const message =
      err instanceof Error ? err.message : "حدث خطأ أثناء الاتصال بخدمة مِراس AI.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
