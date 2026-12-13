import { expect, it, vi } from 'vitest';
import { checkForUpdate, lastChecked } from './updateCheck';

const first = new Date('2026-12-13T10:00:00Z');
const later = new Date('2026-12-14T10:00:00Z');
const online = { update: async () => undefined as never };
const offline = { update: () => Promise.reject(new TypeError('offline')) };

it('remembers a successful check', async () => {
  expect(lastChecked()).toBeNull();
  await checkForUpdate(online, first);
  expect(lastChecked()).toEqual(first);
});
it('keeps the earlier time when the check fails', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  await checkForUpdate(online, first);
  await checkForUpdate(offline, later);
  expect(lastChecked()).toEqual(first);
  expect(warn).toHaveBeenCalled();
});
