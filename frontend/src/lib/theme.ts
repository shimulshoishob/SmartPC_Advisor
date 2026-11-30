export const THEMES = ["light", "dark", "pink"] as const;
export type Theme = (typeof THEMES)[number];
export const THEME_KEY = "spa:theme";

/** Runs before the page is drawn, so the saved theme never flashes. Without a saved choice
 *  the device's light or dark setting is followed. */
export const THEME_SCRIPT = `(function(){var t;try{t=localStorage.getItem("${THEME_KEY}")}catch(e){}
if(${JSON.stringify(THEMES)}.indexOf(t)<0){t=window.matchMedia&&matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}
document.documentElement.setAttribute("data-theme",t)})()`;
