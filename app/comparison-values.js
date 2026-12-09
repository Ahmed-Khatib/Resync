// The API transmits decimals as strings. Keep supplement arithmetic in integer cents.
export function toCents(value) {
  if (value == null) return null;
  const clean = String(value).replace(/[$,\s]/g, "");
  if (!/^-?\d+(\.\d{1,2})?$/.test(clean)) return null;
  const [whole, fraction = ""] = clean.replace("-", "").split(".");
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  return Number.isSafeInteger(cents) ? (clean.startsWith("-") ? -cents : cents) : null;
}

const dollars = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

export function money(value, signed = false) {
  const cents = toCents(value);
  return cents == null ? "—" : (signed && cents > 0 ? "+" : "") + dollars.format(cents / 100);
}

export const categories = {
  contractor_higher: ["Contractor higher", "cc-pink"],
  adjuster_higher: ["Insurance higher", "cc-blue"],
  needs_review: ["Needs review", "cc-purple"],
  possible_duplicate: ["Possible duplicate", "cc-ocker"],
  no_difference: ["Matched", "cc-green"],
};

const typeLabels = {
  missing_from_adjuster: "Missing from insurance",
  missing_from_contractor: "Missing from contractor",
  quantity_difference: "Quantity differs",
  unit_price_difference: "Unit price differs",
  total_difference: "Line total differs",
  ambiguous_match: "Ambiguous match",
  incompatible_units: "Incompatible units",
  scope_conflict: "Conflicting repair scope",
  uncertain_match: "Uncertain match",
  insufficient_data: "Insufficient data",
  possible_duplicate: "Possible duplicate",
  none: "No difference",
};

export function typeLabel(type) {
  return typeLabels[type] ?? type.replaceAll("_", " ");
}

export function rowTitle(row) {
  return row.contractor?.description || row.adjuster?.description || row.id;
}

export function filterRows(rows, query, filter) {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return rows.filter((row) => {
    if (filter === "differences" && row.category === "no_difference") return false;
    if (filter !== "all" && filter !== "differences" && row.category !== filter) return false;
    if (!terms.length) return true;
    const entries = [row.contractor, row.adjuster, ...row.candidates.map(({ item }) => item)].filter(Boolean);
    const haystack = [row.id, ...row.discrepancy_types.map(typeLabel), ...entries.flatMap((entry) =>
      [entry.description, entry.code, entry.room, entry.raw_text]
    )].join(" ").toLowerCase();
    return terms.every((term) => haystack.includes(term));
  });
}
