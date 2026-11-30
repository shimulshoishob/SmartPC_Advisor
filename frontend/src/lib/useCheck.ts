"use client";
import { useEffect, useState } from "react";
import { post } from "@/lib/api";

/** Sends `body` to a read-only POST endpoint whenever it changes, dropping out-of-date answers.
 *  Pass null to skip. */
export function useCheck<T = any>(path: string, body: unknown | null, attempt = 0) {
  const key = body === null ? "" : JSON.stringify(body);
  const [state, setState] = useState<{ key: string; data: T | null; error: string }>({ key: "", data: null, error: "" });
  useEffect(() => {
    if (!key) return;
    let current = true;
    const timer = setTimeout(() => {
      post<T>(path, JSON.parse(key))
        .then((data) => { if (current) setState({ key, data, error: "" }); })
        .catch((e) => { if (current) setState({ key, data: null, error: e.message }); });
    }, 150);
    return () => { current = false; clearTimeout(timer); };
  }, [path, key, attempt]);
  const fresh = state.key === key && !!key;
  return { data: fresh ? state.data : null, error: fresh ? state.error : "", loading: !!key && !fresh };
}
