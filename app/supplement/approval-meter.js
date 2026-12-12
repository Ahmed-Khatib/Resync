import { money } from "../comparison-values";

export default function ApprovalMeter({ outlook, isSample }) {
  const percent = isSample ? outlook?.demo?.percent : outlook?.supportPercent;
  const label = isSample ? "Approval outlook · Demo" : "Share with documented support";
  return (
    <section className="supplement_meter" aria-label={label}>
      <div className="supplement_meter_header">
        <h2 className="c-title-5">{label}</h2>
        <strong>{percent == null ? "—" : `${percent}%`}</strong>
      </div>
      {percent != null ? <meter aria-label={label} min="0" max="100" value={percent}>{percent}%</meter>
        : <p className="c-text-4">Select items with a valid requested amount to see the outlook.</p>}
      {outlook?.demo && <p className="c-text-4"><strong>{money(outlook.demo.amount)}</strong> estimated approved out of {money(outlook.total)} requested</p>}
      {!isSample && percent != null && <p className="c-text-4"><strong>{money(outlook.documented)}</strong> supported out of {money(outlook.total)} requested</p>}
      <p className="c-text-4 supplement_intro">{isSample ? "Uses fictional approval rates for the selected items." : "Actual approval depends on policy coverage and the insurer’s review."}</p>
    </section>
  );
}
