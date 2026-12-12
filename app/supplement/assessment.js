import { rowTitle, toCents } from "../comparison-values";

// Fictional rates for demonstrating the estimator. These are not carrier outcomes or training data.
const demoRates = { documented: 0.82, missingEvidence: 0.52, unresolved: 0.27 };
const dollars = (cents) => (cents / 100).toFixed(2);

export function assessSupplement(entries, comparison) {
  let total = 0;
  let documented = 0;
  let expected = 0;
  const insurerQuestions = [];

  for (const { row, cents, note, evidence } of entries) {
    const questions = [];
    const gap = toCents(row.gap);
    const unresolved = row.category === "needs_review" || gap == null || cents > gap;
    if (row.category === "needs_review") questions.push("Explain how the original entries support this scope and amount.");
    else if (gap == null) questions.push("Show the amount supported by the original estimates.");
    else if (cents > gap) questions.push("Explain the amount requested above the difference shown in the estimates.");
    if (!note?.trim()) questions.push("Explain why the work is necessary for this loss.");
    if (!evidence?.trim()) questions.push("Reference supporting photos, measurements, invoices, or an itemized estimate.");

    total += cents;
    if (questions.length) insurerQuestions.push({ id: row.id, title: rowTitle(row), amount: dollars(cents), questions });
    else documented += cents;
    if (comparison.is_sample) {
      const rate = unresolved ? demoRates.unresolved : questions.length ? demoRates.missingEvidence : demoRates.documented;
      expected += cents * rate;
    }
  }

  return {
    total: dollars(total), documented: dollars(documented), needsReview: dollars(total - documented), insurerQuestions,
    totalsNeedReview: Object.values(comparison.documents ?? {}).some((doc) => doc.stated_total_matches === false),
    demo: comparison.is_sample && total > 0 ? { percent: Math.round(100 * expected / total), amount: dollars(Math.round(expected)) } : null,
    supportPercent: total > 0 ? Math.round(100 * documented / total) : null,
  };
}
