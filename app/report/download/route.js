import { carrierTotal, contractorTotal, estimateGap, formatMoney, reportClaim, reportIntro, reportItems, reportTitle, sourceFiles } from "../report-data";

const ink = "0.09 0.09 0.09";
const muted = "0.36 0.32 0.30";
const accent = "0.60 0.18 0.10";

function pdfString(value) {
  return value.replaceAll("·", "-").replace(/[()\\]/g, "\\$&");
}

function text(value, x, y, size, { bold = false, color = ink } = {}) {
  return `BT /${bold ? "F2" : "F1"} ${size} Tf ${color} rg 1 0 0 1 ${x} ${y} Tm (${pdfString(value)}) Tj ET`;
}

function rectangle(x, y, width, height, color) {
  return `${color} rg ${x} ${y} ${width} ${height} re f`;
}

function sampleDraftCommands() {
  const commands = [
    text("resync.", 48, 739, 22, { bold: true }),
    text("SAMPLE DRAFT", 469, 742, 11, { bold: true, color: accent }),
    text(reportTitle, 48, 694, 29, { bold: true }),
    text(reportClaim, 48, 670, 11, { color: muted }),
  ];
  const metrics = [
    ["Contractor estimate", contractorTotal],
    ["Insurance estimate", carrierTotal],
    ["Estimate gap", estimateGap],
  ];
  metrics.forEach(([label, amount], index) => {
    const x = 48 + index * 176;
    commands.push(
      rectangle(x, 576, 164, 65, index === 2 ? "1 0.73 0.82" : "0.94 0.91 0.87"),
      text(label, x + 12, 619, 10),
      text(formatMoney(amount), x + 12, 590, 21, { bold: true })
    );
  });
  commands.push(
    text("What to review", 48, 538, 19, { bold: true }),
    text(reportIntro, 48, 517, 11, { color: muted })
  );
  reportItems.forEach((item, index) => {
    const y = 480 - index * 80;
    commands.push(
      rectangle(48, y + 17, 516, 0.7, "0.80 0.76 0.72"),
      text(`${index + 1}. ${item.name}`, 48, y, 13, { bold: true }),
      text(`+${formatMoney(item.difference)}`, 501, y, 13, { bold: true, color: accent }),
      text(item.reviewNote, 48, y - 21, 11),
      text(`Contractor ${formatMoney(item.contractor.total)} / Insurance ${formatMoney(item.carrier.total)}`, 48, y - 38, 10, { color: muted })
    );
  });
  commands.push(
    rectangle(48, 153, 516, 0.7, "0.80 0.76 0.72"),
    text("Source estimates", 48, 133, 10, { bold: true }),
    text(sourceFiles.join(" / "), 48, 116, 10, { color: muted }),
    text("Prepared with Resync", 48, 57, 9, { color: muted }),
    text("1 / 1", 537, 57, 9, { color: muted })
  );
  return commands.join("\n") + "\n";
}

function makeSampleReport() {
  const stream = sampleDraftCommands();
  // All strings in this sample use the built-in Helvetica character set.
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Count 1 /Kids [3 0 R] >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>",
    `<< /Length ${Buffer.byteLength(stream)} >>\nstream\n${stream}endstream`,
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = objects.map((object, index) => {
    const offset = Buffer.byteLength(pdf);
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
    return offset;
  });
  const xref = Buffer.byteLength(pdf);
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets) pdf += `${String(offset).padStart(10, "0")} 00000 n \n`;
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(pdf);
}

export function GET() {
  return new Response(makeSampleReport(), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": 'attachment; filename="resync-sample-comparison-draft.pdf"',
    },
  });
}
