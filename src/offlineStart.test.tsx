import { render } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { App } from './App';

const register = vi.hoisted(() => vi.fn());
vi.mock('virtual:pwa-register/react', () => ({
  useRegisterSW: () => {
    register();
    return { needRefresh: [false], updateServiceWorker: vi.fn() };
  },
}));

it('saves the app for offline use already while the disclaimer is shown', () => {
  render(<App />);
  expect(register).toHaveBeenCalled();
});
