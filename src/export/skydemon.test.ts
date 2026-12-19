import { expect, it } from 'vitest';
import { fleet } from '../data';
import { skydemonAircraft, skydemonFileName } from './skydemon';

const MADE = new Date(2026, 11, 19, 14, 5);

const of = (registration: string) => fleet.find((a) => a.registration === registration)!;
const parsed = (registration: string, aircraft = of(registration)) => {
  const xml = skydemonAircraft(aircraft, MADE)!;
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  expect(doc.querySelector('parsererror')).toBeNull();
  return doc.documentElement;
};
const numbers = (text: string) => text.split(',').map(Number);

it('writes the weighing, the fuel in litres and the ICAO type as SkyDemon reads them', () => {
  const root = parsed('D-EUKS');
  expect(root.tagName).toBe('Aircraft');
  expect(root.getAttribute('Registration')).toBe('D-EUKS');
  expect(root.getAttribute('Type')).toBe('A210');
  expect(root.getAttribute('FuelType')).toBe('Mogas');
  expect(root.getAttribute('AlternateFuelType')).toBe('AvGas100LL');
  expect(root.getAttribute('FuelMeasurementVolumeType')).toBe('Litres');
  expect(Number(root.getAttribute('EmptyWeight'))).toBe(525.9);
  expect(Number(root.getAttribute('EmptyArmLon'))).toBe(0.461);
  expect(Number(root.getAttribute('MaximumWeight'))).toBe(750);
  expect(Number(root.getAttribute('MaxFuel'))).toBe(109.6);
});
it('draws the envelope as arm and mass pairs, forward limit up and aft limit down', () => {
  const values = numbers(parsed('D-ELHW').getAttribute('Envelope')!);
  const pairs = values.flatMap((_, i) => (i % 2 ? [] : [[values[i]!, values[i + 1]!] as const]));
  expect(pairs[0]![1]).toBeLessThanOrEqual(pairs.at(-1)![1]);
  expect(Math.max(...pairs.map(([, mass]) => mass))).toBeCloseTo(1428.8, 1);
  // Metres from the datum, as the weighing.
  for (const [arm] of pairs) expect(arm).toBeGreaterThan(3.4);
  for (const [arm] of pairs) expect(arm).toBeLessThan(3.8);
});
it('gives the gauges gallons where the aircraft shows them, the figures still in litres', () => {
  const root = parsed('D-ELHW');
  expect(root.getAttribute('FuelMeasurementVolumeType')).toBe('USGallons');
  expect(Number(root.getAttribute('MaxFuel'))).toBe(212);
  expect(root.getAttribute('FuelType')).toBe('AvGas100LL');
});
it('names a loading point for each seat row, the baggage and each tank', () => {
  const names = [...parsed('D-EUPS').querySelectorAll('LoadingPoints > *')].map((p) => p.getAttribute('Name'));
  expect(names).toEqual(['Fuel', 'Wing tanks', 'Pilot', 'Front Passenger', 'Rear Passengers', 'Baggage']);
});
it('lists cruise figures per level for each power setting, at standard temperature', () => {
  const root = parsed('D-EUKS');
  const profiles = [...root.querySelectorAll('CruiseProfile')];
  expect(profiles.length).toBeGreaterThan(1);
  for (const profile of profiles) {
    const levels = [...profile.querySelectorAll('Entry')].map((e) => Number(e.getAttribute('Level')));
    expect(levels).toEqual(levels.toSorted((a, b) => a - b));
    expect(Number(profile.querySelector('Entry')!.getAttribute('Airspeed'))).toBeGreaterThan(80);
  }
  expect(Number(root.querySelector('ClimbProfile')!.getAttribute('FpmSL'))).toBeGreaterThan(300);
  expect(Number(root.querySelector('DescentProfile')!.getAttribute('Fpm'))).toBeLessThan(0);
});
it('files power settings that change with the level under 55, 65 and 75 %', () => {
  const names = [...parsed('D-EUPS').querySelectorAll('CruiseProfile')].map((p) => p.getAttribute('Name'));
  for (const name of names) expect(['55 %', '65 %', '75 %']).toContain(name);
});
it('makes no profile for an aircraft without figures', () => {
  expect(skydemonAircraft(of('D-MMZI'), MADE)).toBeNull();
});
it('marks the day it was made in the profile name and the file name', () => {
  expect(parsed('D-EUKS').getAttribute('Name')).toBe('Aquila A211 GX (LFV Mainz, Stand 19.12.2026)');
  expect(skydemonFileName('D-EUKS', MADE)).toBe('D-EUKS 2026-12-19.aircraft');
});
it('writes ceiling, glide ratio and equipment only where the data has them', () => {
  const bare = parsed('D-EUKS', {
    ...of('D-EUKS'),
    serviceCeilingFt: undefined,
    glideRatio: undefined,
    equipment: undefined,
  });
  for (const name of ['ServiceCeiling', 'GlideRatio', 'Equipment1', 'Equipment2', 'PbnEquipment']) {
    expect(bare.hasAttribute(name)).toBe(false);
  }
  const full = parsed('D-EUKS', {
    ...of('D-EUKS'),
    serviceCeilingFt: 15_000,
    glideRatio: 14,
    equipment: { codes: 'SDFGORY', surveillance: 'S', pbn: 'B2D2' },
  });
  expect(full.getAttribute('ServiceCeiling')).toBe('15000');
  expect(Number(full.getAttribute('GlideRatio'))).toBe(14);
  expect(full.getAttribute('Equipment1')).toBe('SDFGORY');
  expect(full.getAttribute('Equipment2')).toBe('S');
  expect(full.getAttribute('PbnEquipment')).toBe('B2D2');
});
