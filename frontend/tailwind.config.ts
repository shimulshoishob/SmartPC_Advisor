import type { Config } from "tailwindcss";

// every colour comes from a CSS variable, so each theme only redefines the variables (globals.css)
const color = (name: string) => `rgb(var(--c-${name}) / <alpha-value>)`;
const colors = Object.fromEntries(
  ["ink", "muted", "line", "surface", "page", "card", "accent", "accent2", "on-accent", "ok", "warn", "bad", "ok-soft", "warn-soft", "bad-soft"]
    .map((name) => [name, color(name)]),
);

export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors,
      fontFamily: {
        sans: ["var(--font-sans)", "-apple-system", "BlinkMacSystemFont", '"Segoe UI"', "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
      },
      borderRadius: { xl2: "14px" },
      boxShadow: {
        soft: "0 1px 2px rgb(var(--c-shadow) / .05), 0 6px 20px rgb(var(--c-shadow) / .06)",
        lift: "0 18px 40px rgb(var(--c-shadow) / .16)",
        glow: "0 8px 24px rgb(var(--c-accent) / .30)",
      },
    },
  },
  plugins: [],
} satisfies Config;
