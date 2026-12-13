import { de, type Texts } from './de';
import { en } from './en';
import { language } from './language';

/** All words of the app in the current language. */
export const t = (): Texts => (language() === 'de' ? de : en);

/** A label from the data files, which are written in German. */
export const fromData = (label: string): string => (language() === 'de' ? label : (en.data[label] ?? label));
