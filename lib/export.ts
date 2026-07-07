import { Document, Packer, Paragraph } from "docx";
import { jsPDF } from "jspdf";

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function downloadTxt(text: string, filename = "cover-letter.txt") {
  triggerDownload(new Blob([text], { type: "text/plain;charset=utf-8" }), filename);
}

export async function downloadDocx(text: string, filename = "cover-letter.docx") {
  const doc = new Document({
    sections: [
      {
        children: text
          .split("\n")
          .map((line) => new Paragraph(line)),
      },
    ],
  });
  const blob = await Packer.toBlob(doc);
  triggerDownload(blob, filename);
}

export function downloadPdf(text: string, filename = "cover-letter.pdf") {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const marginX = 56;
  const marginTop = 72;
  const pageHeight = doc.internal.pageSize.getHeight();
  const maxWidth = doc.internal.pageSize.getWidth() - marginX * 2;
  const lineHeight = 16;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);

  const lines = doc.splitTextToSize(text, maxWidth);
  let y = marginTop;

  for (const line of lines) {
    if (y > pageHeight - marginTop) {
      doc.addPage();
      y = marginTop;
    }
    doc.text(line, marginX, y);
    y += lineHeight;
  }

  doc.save(filename);
}
