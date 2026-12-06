// Line icons for the eight PC part types, drawn on a 24px grid with one stroke weight so they sit together as a set.
const PARTS = {
  cpu: <>
    <rect x="6" y="6" width="12" height="12" rx="2" /><rect x="9.500" y="9.500" width="5" height="5" rx="1" />
    <path d="M9 3v3M12 3v3M15 3v3M9 18v3M12 18v3M15 18v3M3 9h3M3 12h3M3 15h3M18 9h3M18 12h3M18 15h3" />
  </>,
  gpu: <>
    <rect x="3" y="6.500" width="18" height="10" rx="1.500" /><circle cx="8.500" cy="11.500" r="3" /><circle cx="15.500" cy="11.500" r="3" />
    <path d="M8.500 9.500v4M6.500 11.500h4M15.500 9.500v4M13.500 11.500h4M3 4.500v14M6.500 16.500v2.500h7v-2.500" />
  </>,
  motherboard: <>
    <rect x="3" y="3" width="18" height="18" rx="2" /><rect x="6" y="6" width="5.500" height="5.500" rx="1" />
    <path d="M14.500 6v5.500M17 6v5.500M6 15.500h8M6 18h8" /><rect x="16.500" y="14.500" width="2.500" height="4" rx=".5" />
  </>,
  ram: <>
    <rect x="2" y="6.500" width="20" height="9" rx="1.500" /><rect x="5" y="9" width="3" height="4" rx=".5" /><rect x="10.500" y="9" width="3" height="4" rx=".5" /><rect x="16" y="9" width="3" height="4" rx=".5" />
    <path d="M5 15.500v2.500M8 15.500v2.500M11 15.500v2.500M14 15.500v2.500M17 15.500v2.500M20 15.500v2.500" />
  </>,
  storage: <>
    <rect x="5" y="3" width="14" height="18" rx="2.500" /><path d="M8.500 7h7M8.500 10h4.500" /><circle cx="15.500" cy="17" r=".9" /><path d="M8.500 17h3" />
  </>,
  psu: <>
    <rect x="2.500" y="5.500" width="19" height="13" rx="2" /><circle cx="9" cy="12" r="4" /><circle cx="9" cy="12" r="1" />
    <path d="M9 8v8M5 12h8M16.500 9.500H19M16.500 12H19M16.500 14.500H19" />
  </>,
  case: <>
    <rect x="6" y="2.500" width="12" height="19" rx="2" /><rect x="8.500" y="5" width="7" height="8" rx="1" /><circle cx="12" cy="17.500" r="1.800" /><path d="M9 21.500v1M15 21.500v1" />
  </>,
  cooler: <>
    <circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="1.800" />
    <path d="M12 10.200C11 7.500 11.500 5.500 14 3.800M13.800 12c2.700-1 4.800-.5 6.300 2M12 13.800c1 2.700.5 4.800-2 6.300M10.200 12C7.500 13 5.500 12.500 3.900 10" />
  </>,
} as const;
export type HardwareName = keyof typeof PARTS;
export const isHardware = (c: string): c is HardwareName => c in PARTS;

export function HardwareIcon({ name, className = "h-6 w-6", strokeWidth = 1.6 }: { name: string; className?: string; strokeWidth?: number }) {
  if (!isHardware(name)) return null;
  return <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden>{PARTS[name]}</svg>;
}
