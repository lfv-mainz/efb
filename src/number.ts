/** A typed number, with a decimal comma or point. Empty counts as zero; anything else becomes NaN. */
export const toNumber = (text: string) => (text.trim() === '' ? 0 : Number(text.trim().replace(',', '.')));

/** Like `toNumber`, but an empty field is missing rather than zero. */
export const given = (text: string) => (text.trim() === '' ? NaN : toNumber(text));
