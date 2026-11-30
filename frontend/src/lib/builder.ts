/** The hand-built selection, kept in the address so it can be bookmarked and shared:
 *  /builder?cpu=4&motherboard=25&gpu=16 */
export const SLOTS = ["cpu", "cooler", "motherboard", "ram", "storage", "gpu", "case", "psu"] as const;
export type Slot = (typeof SLOTS)[number];
export type Selection = Partial<Record<Slot, number>>;

export function readSelection(params: { get(name: string): string | null }): Selection {
  const out: Selection = {};
  for (const slot of SLOTS) {
    const id = Number(params.get(slot));
    if (Number.isInteger(id) && id > 0) out[slot] = id;
  }
  return out;
}

export function writeSelection(selection: Selection, extra: Record<string, string> = {}): string {
  const params = new URLSearchParams();
  for (const slot of SLOTS) if (selection[slot]) params.set(slot, String(selection[slot]));
  for (const [key, value] of Object.entries(extra)) if (value) params.set(key, value);
  const query = params.toString();
  return query ? `/builder?${query}` : "/builder";
}
