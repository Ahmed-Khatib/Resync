"use client";

import { useEffect, useRef } from "react";

export default function EntryDialog({ title, tag, color, onClose, children }) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog.open) dialog.showModal();
  }, []);

  return (
    <dialog className="inspector_panel inspector_dialog" ref={dialogRef} id="original-entries" aria-labelledby="inspector-title" onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}>
      <div className="inspector_dialog_content">
        <div className="inspector_header">
          <div>
            <p className="c-text-4 compare_muted">Original estimate entries</p>
            <h2 className="c-title-4" id="inspector-title">{title}</h2>
          </div>
          <form method="dialog">
            <button type="submit" className="inspector_close" aria-label="Close line item details">×</button>
          </form>
        </div>
        <span className={`g_text_pill inspector_tag ${color}`}>{tag}</span>
        {children}
      </div>
    </dialog>
  );
}
