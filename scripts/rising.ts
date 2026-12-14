/** True if every value is above the one before. Tables are interpolated, so their order matters. */
export const rising = (values: number[]) => values.every((v, i) => i === 0 || v > values[i - 1]!);
