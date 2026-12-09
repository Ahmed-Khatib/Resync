function pdfString(value) {
  return value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[–—·]/g, "-")
    .replace(/[^\x20-\x7e]/g, "?").replace(/[()\\]/g, "\\$&");
}

export function pdfText(value, x, y, size, { bold = false, color = "0.09 0.09 0.09" } = {}) {
  return `BT /${bold ? "F2" : "F1"} ${size} Tf ${color} rg 1 0 0 1 ${x} ${y} Tm (${pdfString(value)}) Tj ET`;
}

export function buildPdf(pages) {
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, index) => `${5 + index * 2} 0 R`).join(" ")}] >>`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>",
  ];
  pages.forEach((commands, index) => {
    const stream = commands + "\n";
    objects.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${6 + index * 2} 0 R >>`,
      `<< /Length ${stream.length} >>\nstream\n${stream}endstream`);
  });
  let pdf = "%PDF-1.4\n";
  const offsets = objects.map((object, index) => {
    const offset = pdf.length;
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
    return offset;
  });
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets) pdf += `${String(offset).padStart(10, "0")} 00000 n \n`;
  return new TextEncoder().encode(pdf + `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
}

export function textPdf(title, content) {
  const lines = content.split(/\r?\n/).flatMap((line) => line.match(/.{1,78}(?:\s|$)|.{1,78}/g) ?? [""]);
  const pages = [];
  for (let offset = 0; offset < lines.length; offset += 43) {
    const commands = [pdfText("resync.", 48, 744, 21, { bold: true }), pdfText(title, 48, 704, 22, { bold: true })];
    lines.slice(offset, offset + 43).forEach((line, index) => commands.push(pdfText(line.trim(), 48, 669 - index * 14, 10)));
    commands.push(pdfText(`Page ${pages.length + 1}`, 48, 48, 9));
    pages.push(commands.join("\n"));
  }
  return new Blob([buildPdf(pages)], { type: "application/pdf" });
}
