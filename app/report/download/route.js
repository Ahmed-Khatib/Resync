import { carrierTotal, contractorTotal, estimateGap, formatMoney, reportClaim, reportIntro, reportItems, reportTitle, sourceFiles } from "../report-data";
import { buildPdf, pdfText as text } from "../../pdf";

const muted = "0.36 0.32 0.30";
const accent = "0.60 0.18 0.10";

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
  return commands.join("\n");
}

export function GET() {
  return new Response(buildPdf([sampleDraftCommands()]), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": 'attachment; filename="resync-sample-comparison-draft.pdf"',
    },
  });
}
