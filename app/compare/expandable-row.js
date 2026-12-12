"use client";

import { useId, useState } from "react";

export default function ExpandableRow({ title, tag, tagClass, description, children, details }) {
  const [expanded, setExpanded] = useState(false);
  const detailsId = useId();

  return (
    <>
      <tr className={`diff_row${expanded ? " is-selected" : ""}`}>
        <th scope="row">
          <div className="diff_row_label">
            <button type="button" aria-controls={detailsId} aria-expanded={expanded} onClick={() => setExpanded((open) => !open)}>
              <span className="diff_chevron" aria-hidden="true" />
              <span>{title}</span>
            </button>
            <span className={`g_text_pill diff_tag ${tagClass}`}>{tag}</span>
          </div>
          <p className="c-text-4 compare_muted diff_row_description">{description}</p>
        </th>
        {children}
      </tr>
      <tr id={detailsId} hidden={!expanded}>
        <td className="diff_details_cell" colSpan={4}>
          {expanded && <div className="diff_details">{details}</div>}
        </td>
      </tr>
    </>
  );
}
