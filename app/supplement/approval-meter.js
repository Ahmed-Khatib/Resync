import { money } from "../comparison-values";

export default function ApprovalMeter({ outlook, isSample }) {
  const percent = isSample ? outlook?.demo?.percent : outlook?.supportPercent;
  const label = isSample ? "Resync estimate of supplement approval" : "Resync review of supplement support";
  const metric = isSample ? "Estimated insurer approval" : "Documented support";
  const amount = isSample ? outlook?.demo?.amount : outlook?.documented;
  return (
    <section className="supplement_meter" aria-labelledby="supplement-meter-heading">
      <div className="supplement_meter_header">
        <h2 className="c-title-5" id="supplement-meter-heading">{label}</h2>
        {isSample && <span className="g_text_pill cc-black">Demo</span>}
      </div>
      {percent == null ? (
        <p className="c-text-4">Select items with a valid requested amount to see the estimate.</p>
      ) : (
        <>
          <div className="supplement_meter_figures">
            <p><strong>{percent}%</strong><span className="c-text-4">{metric}</span></p>
            <p><strong>{money(amount)}</strong><span className="c-text-4">of {money(outlook.total)} requested</span></p>
          </div>
          <meter aria-label={metric} min="0" max="100" value={percent}>{percent}%</meter>
        </>
      )}
      <p className="c-text-4">{isSample ? "Illustrative estimate based on fictional approval rates." : "Actual approval depends on policy coverage and the insurer’s review."}</p>
    </section>
  );
}
