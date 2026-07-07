import { NextRequest, NextResponse } from "next/server";
import { PDFParse } from "pdf-parse";

export async function POST(request: NextRequest) {
  const formData = await request.formData();
  const file = formData.get("file");

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Missing file" }, { status: 400 });
  }

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  try {
    let text: string;

    if (file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")) {
      const parser = new PDFParse({ data: buffer });
      const parsed = await parser.getText({ pageJoiner: "\n" });
      await parser.destroy();
      text = parsed.text;
    } else {
      text = buffer.toString("utf-8");
    }

    text = text.trim();

    if (!text) {
      return NextResponse.json(
        { error: "Не удалось извлечь текст из файла" },
        { status: 422 }
      );
    }

    return NextResponse.json({ text });
  } catch (err) {
    console.error("Resume parsing failed:", err);
    return NextResponse.json(
      { error: "Не удалось прочитать файл, попробуй другой формат" },
      { status: 502 }
    );
  }
}
