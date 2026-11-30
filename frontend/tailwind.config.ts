import type { Config } from "tailwindcss";
export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: { ink: "#1d1d1f", muted: "#6e6e73", line: "#d2d2d7", surface: "#f5f5f7", page: "#fbfbfd", accent: "#0071e3", ok: "#1a7f37", warn: "#9a6700", bad: "#c62828" },
      fontFamily: { sans: ['-apple-system', 'BlinkMacSystemFont', '"Inter"', '"Segoe UI"', 'system-ui', 'sans-serif'] },
      borderRadius: { xl2: "20px" },
      boxShadow: { soft: "0 1px 2px rgb(0 0 0 / .04), 0 4px 16px rgb(0 0 0 / .04)", lift: "0 12px 32px rgb(0 0 0 / .10)" },
    },
  },
  plugins: [],
} satisfies Config;
