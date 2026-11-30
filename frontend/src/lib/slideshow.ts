/** How long each photo stays before the next one is shown. */
export const SLIDE_MS = 3000;

export const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
