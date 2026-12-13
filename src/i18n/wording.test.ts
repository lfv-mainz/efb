import { expect, it } from 'vitest';
import { en } from './en';

it('uses English that cannot be taken for something else', () => {
  expect(en.data['Flugleitung']).toBe('Airfield'); // not "Flight info", which reads as the FIS frequency
  expect(en.data['1. Vorsitzende']).toBe('Chair');
});
