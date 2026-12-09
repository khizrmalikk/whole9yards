"use client";

import { useEffect, useState } from "react";

/**
 * True when the visitor has asked their device for reduced motion.
 *
 * Always false on the server and on the first client render, then updates
 * after mount. That keeps the server and client markup identical (no
 * hydration mismatch), which the library's own hook does not guarantee.
 */
export function useReduced() {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  return reduced;
}
