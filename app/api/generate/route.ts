import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { GoogleGenAI } from "@google/genai";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { buildSystemPrompt, type GenerationInput } from "@/lib/prompt";

const FREE_LIMIT = 3;
const ANON_COOKIE = "anon_id";

const genAI = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || "placeholder",
});

export async function POST(request: NextRequest) {
  const body = (await request.json()) as Partial<GenerationInput>;

  if (
    !body.countryCode ||
    !body.language ||
    !body.industry ||
    !body.jobDescription ||
    !body.candidateBackground ||
    !body.tone
  ) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Usage-tracking reads/writes use the admin client: rate limiting is a
  // server-trusted check, not a user-facing data read, so it must bypass
  // RLS (an anon request has no auth.uid(), so anon_id-scoped rows are
  // otherwise invisible to the session-scoped client).
  const admin = createAdminClient();

  let anonId = request.cookies.get(ANON_COOKIE)?.value;
  if (!user && !anonId) {
    anonId = randomUUID();
  }

  // Gate: skip check for logged-in users with an active subscription.
  let unlimited = false;
  let priorCount = 0;

  if (user) {
    const { data: sub } = await admin
      .from("subscriptions")
      .select("status")
      .eq("user_id", user.id)
      .eq("status", "active")
      .maybeSingle();

    if (sub) {
      unlimited = true;
    } else {
      const { count } = await admin
        .from("generations")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id);

      priorCount = count ?? 0;

      if (priorCount >= FREE_LIMIT) {
        return NextResponse.json(
          { error: "Free generation limit reached", limitReached: true },
          { status: 402 }
        );
      }
    }
  } else {
    const { count } = await admin
      .from("generations")
      .select("id", { count: "exact", head: true })
      .eq("anon_id", anonId);

    priorCount = count ?? 0;

    if (priorCount >= FREE_LIMIT) {
      return NextResponse.json(
        { error: "Free generation limit reached", limitReached: true },
        { status: 402 }
      );
    }
  }

  const input: GenerationInput = {
    countryCode: body.countryCode,
    language: body.language,
    industry: body.industry,
    jobDescription: body.jobDescription,
    candidateBackground: body.candidateBackground,
    tone: body.tone,
  };

  const systemPrompt = buildSystemPrompt(input);

  let resultText: string;
  try {
    const response = await genAI.models.generateContent({
      model: process.env.GEMINI_MODEL || "gemini-2.5-flash",
      contents: "Сгенерируй письмо.",
      config: { systemInstruction: systemPrompt },
    });

    resultText = response.text ?? "";
  } catch (err) {
    console.error("Gemini generation failed:", err);
    return NextResponse.json(
      { error: "Не удалось сгенерировать письмо, попробуй ещё раз" },
      { status: 502 }
    );
  }

  await admin.from("generations").insert({
    user_id: user?.id ?? null,
    anon_id: user ? null : anonId,
    country: input.countryCode,
    language: input.language,
    industry: input.industry,
    job_description: input.jobDescription,
    candidate_background: input.candidateBackground,
    tone: input.tone,
    result_text: resultText,
  });

  const remaining = unlimited ? null : Math.max(FREE_LIMIT - (priorCount + 1), 0);
  const response = NextResponse.json({ result: resultText, remaining });

  if (!user && anonId && !request.cookies.get(ANON_COOKIE)) {
    response.cookies.set(ANON_COOKIE, anonId, {
      httpOnly: true,
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 365,
    });
  }

  return response;
}
