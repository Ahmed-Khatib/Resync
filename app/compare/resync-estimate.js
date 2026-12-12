import { money, toCents } from "../comparison-values";
import { assessSupplement } from "../supplement/assessment";

export default function ResyncEstimate({ rows, isSample }) {
  const entries = rows.flatMap((row) => {
    const cents = toCents(row.gap);
    return row.contractor && row.category === "contractor_higher" && cents > 0 ? [{ row, cents }] : [];
  });
  const { total, demo } = assessSupplement(entries, { is_sample: isSample });

  return (
    <div className="compare_resync_estimate">
      <h2 className="c-title-5">Resync estimates</h2>
      <strong className="compare_resync_amount">{money(demo?.amount ?? total)}</strong>
      {demo ? (
        <p className="c-text-4">Estimated approval · Demo<br />{demo.percent}% of {money(total)} in confirmed supplement items, using fictional approval rates.</p>
      ) : entries.length ? (
        <p className="c-text-4">To review for a supplement. Approval is undetermined from estimates alone.</p>
      ) : (
        <p className="c-text-4">No confirmed items to review for a supplement.</p>
      )}
    </div>
  );
}
