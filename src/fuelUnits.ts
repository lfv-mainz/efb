/** What the fuel is measured in on board; everything is calculated in litres. */
export type FuelUnit = 'l' | 'gal';

export const GAL_L = 3.785411784;

export const toLitres = (value: number, unit: FuelUnit) => (unit === 'gal' ? value * GAL_L : value);

export const fromLitres = (litres: number, unit: FuelUnit) => (unit === 'gal' ? litres / GAL_L : litres);

/** The unit as written in labels and sentences. */
export const unitName = (unit: FuelUnit) => (unit === 'gal' ? 'US gal' : 'l');

// Values typed in litres must never be read as gallons, so each unit is stored under its own key.
export const unitSuffix = (unit: FuelUnit) => (unit === 'gal' ? '.gal' : '');
