"use client";

import { useEffect, useState } from "react";
import { getComparison } from "./resync-api";

export function useComparison(id) {
  const [result, setResult] = useState(null);

  useEffect(() => {
    if (!id) return;
    const controller = new AbortController();
    getComparison(id, controller.signal)
      .then((comparison) => setResult({ id, comparison }))
      .catch((error) => {
        if (!controller.signal.aborted) setResult({ id, error: error.message });
      });
    return () => controller.abort();
  }, [id]);

  return result?.id === id ? result : {};
}
