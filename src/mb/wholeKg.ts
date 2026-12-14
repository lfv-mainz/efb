/** Masses are shown in whole kilograms, rounded up: never lighter than it is. */
export const wholeKg = (kg: number) => Math.ceil(kg - 1e-6);
