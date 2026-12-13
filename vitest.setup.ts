import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  localStorage.clear();
});

// The app follows the device; the tests describe a German one unless they say otherwise.
if (typeof navigator !== 'undefined') {
  Object.defineProperty(navigator, 'language', { get: () => 'de-DE', configurable: true });
}
