"use client";
import { useEffect, useState } from "react";
import { THEME_KEY, THEMES, type Theme } from "@/lib/theme";
import { Icon, type IconName } from "@/components/Icon";

const INFO: Record<Theme, { label: string; icon: IconName }> = {
  light: { label: "Light", icon: "sun" }, dark: { label: "Dark", icon: "moon" }, pink: { label: "Pink", icon: "heart" },
};

const show = (theme: Theme) => document.documentElement.setAttribute("data-theme", theme);

/** Light, dark and pink. Three buttons on wider screens, one button that cycles on phones. */
export function ThemeSwitcher() {
  const [theme, setTheme] = useState<Theme | null>(null);
  useEffect(() => {
    setTheme((document.documentElement.getAttribute("data-theme") as Theme) || "light");
    // keep other open tabs in step
    const sync = (e: StorageEvent) => { if (e.key === THEME_KEY && THEMES.includes(e.newValue as Theme)) { show(e.newValue as Theme); setTheme(e.newValue as Theme); } };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  const choose = (next: Theme) => { show(next); setTheme(next); try { localStorage.setItem(THEME_KEY, next); } catch {} };
  const current = theme ?? "light";
  const next = THEMES[(THEMES.indexOf(current) + 1) % THEMES.length];
  return (
    <>
      <div role="group" aria-label="Colour theme" className="hidden items-center gap-0.5 rounded-full border border-line bg-surface/70 p-0.5 sm:flex">
        {THEMES.map((t) => (
          <button key={t} type="button" aria-pressed={theme === t} aria-label={`${INFO[t].label} theme`} title={`${INFO[t].label} theme`} onClick={() => choose(t)}
            className={`grid h-7 w-8 place-items-center rounded-full transition ${theme === t ? "bg-accent text-on-accent shadow-soft" : "text-muted hover:text-accent"}`}>
            <Icon name={INFO[t].icon} className="h-4 w-4" />
          </button>
        ))}
      </div>
      <button type="button" className="grid h-9 w-9 place-items-center rounded-full border border-line bg-surface/70 text-accent sm:hidden" aria-label={`${INFO[current].label} theme. Switch to ${INFO[next].label}`} onClick={() => choose(next)}>
        <Icon name={INFO[current].icon} className="h-4 w-4" />
      </button>
    </>
  );
}
