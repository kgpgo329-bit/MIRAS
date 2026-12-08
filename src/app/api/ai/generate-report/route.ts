import { NextRequest, NextResponse } from "next/server";
import {
  FirebaseServerError,
  fetchUserTasksByIds,
  fetchUserTrainingProfile,
  verifyFirebaseIdToken,
} from "@/lib/server/firebaseAuthVerify";
import { GeminiServiceError, generateGroundedJson } from "@/lib/server/gemini";

export const maxDuration = 60;

interface GenerateReportBody {
  reportType?: string;
  taskIds?: string[];
}

export async function POST(req: NextRequest) {
  try {
    const { user, idToken } = await verifyFirebaseIdToken(
      req.headers.get("authorization")
    );

    const body = (await req.json()) as GenerateReportBody;
    const reportType = body.reportType || "أسبوعي";
    const taskIds = Array.isArray(body.taskIds)
      ? body.taskIds.filter((id) => typeof id === "string" && id.trim())
      : [];

    if (taskIds.length === 0) {
      return NextResponse.json(
        { error: "يرجى تحديد مهمة واحدة على الأقل لإنشاء التقرير." },
        { status: 400 }
      );
    }

    const [trainingProfile, tasks] = await Promise.all([
      fetchUserTrainingProfile(user.uid, idToken),
      fetchUserTasksByIds(user.uid, idToken, taskIds),
    ]);

    if (tasks.length === 0) {
      return NextResponse.json(
        { error: "لم يتم العثور على المهام المحددة في حسابك." },
        { status: 404 }
      );
    }

    const trainingContext = trainingProfile
      ? `بيانات التدريب الفعلية من ملف المتدرب:
- اسم المتدرب/ة: ${trainingProfile.studentName || "غير محدد"}
- الجامعة والتخصص: ${trainingProfile.universityMajor || "غير محدد"}
- جهة التدريب: ${trainingProfile.organization || "غير محددة"}
- المشرف الميداني: ${trainingProfile.supervisor || "غير محدد"}
- فترة التدريب: ${trainingProfile.startDate || "غير محدد"} إلى ${trainingProfile.endDate || "غير محدد"}
- الساعات المطلوبة: ${trainingProfile.requiredHours ?? "غير محددة"}`
      : "بيانات التدريب: غير مكتملة في الملف.";

    const tasksPayload = tasks
      .map(
        (t, idx) => `مهمة ${idx + 1}:
- العنوان: ${t.title}
- التصنيف: ${t.category}
- التاريخ: ${t.completionDate}
- الحالة: ${t.status === "done" ? "مكتملة" : "قيد التنفيذ"}
- الوصف: ${t.description}
- المسؤوليات: ${t.responsibilities || "غير محددة"}
- الأدوات: ${t.tools || "غير محددة"}
- المهارات المذكورة: ${t.skills || "غير محددة"}
- التحديات: ${t.challenges || "لا توجد"}`
      )
      .join("\n\n");

    const prompt = `أنشئ تقريراً أكاديمياً (${reportType}) للتدريب التعاوني بالاعتماد الحصري على بيانات التدريب والمهام المسجلة التالية فقط، دون اختلاق أي ساعات أو مهام أو مهارات أو إنجازات أو تحديات غير موجودة.

${trainingContext}

المهام الموثقة:
${tasksPayload}

أرجع JSON فقط بالشكل التالي:
{
  "title": "تقرير الإنجاز ال${reportType}",
  "summary": "نقاط مرتبة تبدأ بـ (• ) وتفصل بينها أسطر جديدة تلخص الإنجازات الفعلية فقط دون ذكر أي ساعات أو مهام غير واردة",
  "skills": ["قائمة المهارات الحقيقية المستخلصة من المهام والأدوات المذكورة فقط"],
  "challenges": "تلخيص التحديات المذكورة وكيفية معالجتها، أو عبارة (لم تُسجَّل تحديات في المهام المحددة.) إذا لم يرد تحدٍ"
}`;

    const parsed = await generateGroundedJson<{
      title?: string;
      summary?: string;
      skills?: string[];
      challenges?: string;
    }>(prompt);

    return NextResponse.json({
      title: (parsed.title ?? `تقرير الإنجاز ال${reportType}`).trim(),
      summary: (parsed.summary ?? "").trim(),
      skills: Array.isArray(parsed.skills)
        ? parsed.skills.filter((s) => typeof s === "string" && s.trim())
        : [],
      challenges:
        (parsed.challenges ?? "لم تُسجَّل تحديات في المهام المحددة.").trim(),
    });
  } catch (err: unknown) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json(
        { error: "انتهت جلستك أو لم تسجل الدخول. يرجى تسجيل الدخول مجدداً." },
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
      err instanceof Error ? err.message : "حدث خطأ أثناء إنشاء التقرير بالذكاء الاصطناعي.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
