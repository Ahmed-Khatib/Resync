import { sampleItems } from "../compare/sample-estimates";

export const formatMoney = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
}).format;

export const contractorTotal = sampleItems.reduce((total, item) => total + item.contractor.total, 0);
export const carrierTotal = sampleItems.reduce((total, item) => total + item.carrier.total, 0);
export const estimateGap = contractorTotal - carrierTotal;

const reviewNotes = {
  baseboard: "Confirm whether the missing 185 LF of baseboard belongs in the repair scope.",
  flooring: "Check measurements for the 110 SF difference in flooring removal.",
  cabinets: "Verify whether the cabinets need replacing or can be detached and reset.",
  drywall: "Check which unit price applies: $4.10 or $3.10 per SF.",
};

export const reportItems = sampleItems
  .filter((item) => item.category !== "matched")
  .map((item) => ({
    ...item,
    difference: item.contractor.total - item.carrier.total,
    reviewNote: reviewNotes[item.id],
  }));

export const reportTitle = "Estimate comparison draft";
export const reportClaim = "Sample water loss claim · Revision 1";
export const reportIntro = "Review these differences against both estimates before preparing your supplement request.";
export const sourceFiles = ["contractor-estimate.pdf", "carrier-estimate-rev1.pdf"];
