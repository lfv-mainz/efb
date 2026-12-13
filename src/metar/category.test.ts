import { expect, it } from 'vitest';
import { flightCategory } from './category';

const metar = (body: string) => `METAR EDDF 131220Z 25006KT ${body} 08/07 Q1013`;

it.each([
  ['CAVOK', 'VFR'],
  ['9999 FEW040', 'VFR'],
  ['10SM SCT006 BKN045', 'VFR'],
  ['9999 BKN030', 'MVFR'],
  ['8000 SCT040', 'MVFR'],
  ['4SM BKN100', 'MVFR'],
  ['9999 OVC009', 'IFR'],
  ['3000 BR BKN040', 'IFR'],
  ['1 1/2SM BKN040', 'IFR'],
  ['0800 FG VV002', 'LIFR'],
  ['1/2SM FG OVC010', 'LIFR'],
  ['9999 BKN004', 'LIFR'],
])('reads %s as %s', (body, category) => expect(flightCategory(metar(body))).toBe(category));

it('ignores forecasts and remarks behind the report itself', () => {
  expect(flightCategory(metar('9999 FEW040') + ' TEMPO 0800 FG VV002')).toBe('VFR');
  expect(flightCategory(metar('9999 FEW040') + ' RMK BKN004')).toBe('VFR');
});

it('says nothing when visibility or cloud is missing', () => {
  expect(flightCategory(metar('//// ///'))).toBeNull();
  expect(flightCategory('METAR EDDF 131220Z AUTO 25006KT 9999 ////// 08/07 Q1013')).toBeNull();
  expect(flightCategory('METAR EDDF 131220Z NIL')).toBeNull();
});

it('calls dense fog LIFR even when the vertical visibility is not measured', () => {
  expect(flightCategory('METAR EDFH 131420Z 24004KT 0400 FG VV/// 02/02 Q1021')).toBe('LIFR');
});
