import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach, vi } from 'vitest';

// No test reaches the network; a test that needs an answer stubs fetch itself.
beforeEach(() => {
  vi.stubGlobal('fetch', () => Promise.reject(new Error('no network in tests')));
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  localStorage.clear();
});

// The app follows the device; the tests describe a German one unless they say otherwise.
if (typeof navigator !== 'undefined') {
  Object.defineProperty(navigator, 'language', { get: () => 'de-DE', configurable: true });
}
