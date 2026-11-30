"use client";
import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";

/** Loads `path`, ignoring answers that arrive after the path has changed.
 *  The previous data stays available (with `loading` true) until the new answer arrives. */
export function useApi<T = any>(path: string, delayMs = 0) {
  const [state, setState] = useState<{ data: T | null; error: string; loading: boolean; path: string }>({ data: null, error: "", loading: true, path: "" });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setState((s) => ({ ...s, error: "", loading: true }));
    const timer = setTimeout(() => {
      api<T>(path, { signal: controller.signal })
        .then((data) => { if (!controller.signal.aborted) setState({ data, error: "", loading: false, path }); })
        .catch((e) => { if (!controller.signal.aborted) setState({ data: null, error: e.message, loading: false, path }); });
    }, delayMs);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [path, delayMs, attempt]);
  const reload = useCallback(() => setAttempt((n) => n + 1), []);
  return { ...state, reload };
}
