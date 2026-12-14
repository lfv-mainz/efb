export const BANKS = [0, 30, 45, 60] as const;

/** Load factor in a level turn. */
export const loadFactor = (bankDeg: number) => 1 / Math.cos((bankDeg * Math.PI) / 180);

/** The manual's stall speed at a bank, or where it gives none, the straight one times √n. */
export function stallAt(straight: number, printed: number | string | null, bankDeg: number) {
  return printed === null
    ? { speed: Math.round(straight * Math.sqrt(loadFactor(bankDeg))), calculated: true }
    : { speed: printed, calculated: false };
}
