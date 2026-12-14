import { z } from 'zod';

// Zod probes for eval to speed itself up; the Content Security Policy forbids it, so do not try.
z.config({ jitless: true });
