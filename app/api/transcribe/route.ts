import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";

const genAI = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || "placeholder",
});

export async function POST(request: NextRequest) {
  const formData = await request.formData();
  const audio = formData.get("audio");

  if (!(audio instanceof File)) {
    return NextResponse.json({ error: "Missing audio file" }, { status: 400 });
  }

  const arrayBuffer = await audio.arrayBuffer();
  const base64Audio = Buffer.from(arrayBuffer).toString("base64");

  try {
    const response = await genAI.models.generateContent({
      model: process.env.GEMINI_MODEL || "gemini-2.5-flash",
      contents: [
        {
          role: "user",
          parts: [
            {
              text: "Транскрибируй эту аудиозапись в текст. Выведи только расшифровку речи, без пояснений, без временных меток.",
            },
            {
              inlineData: {
                mimeType: audio.type || "audio/webm",
                data: base64Audio,
              },
            },
          ],
        },
      ],
    });

    const text = response.text ?? "";
    return NextResponse.json({ text: text.trim() });
  } catch (err) {
    console.error("Transcription failed:", err);
    return NextResponse.json(
      { error: "Не удалось распознать речь, попробуй ещё раз" },
      { status: 502 }
    );
  }
}
