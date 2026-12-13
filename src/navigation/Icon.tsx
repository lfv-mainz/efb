// Own line drawings on a 24 px grid. They follow the text colour and are decorative only.
const PATHS = {
  weather: 'M7 18h10a4 4 0 0 0 .6-7.96A6 6 0 0 0 6.1 9.6 4.25 4.25 0 0 0 7 18Z',
  airport: 'M5 3v18 M5 4l14 3v4L5 13 M10 5v7 M15 6v5.5',
  aircraft:
    'M12 2.5c.9 0 1.5.9 1.5 2.2v4.8l7.5 4.3v2.2l-7.5-2.3v4.6l2.5 1.9v1.8l-4-1.2-4 1.2v-1.8l2.5-1.9v-4.6L3 16v-2.2l7.5-4.3V4.7c0-1.3.6-2.2 1.5-2.2Z',
  settings:
    'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z M10.3 3h3.4l.5 2.4 1.6.9 2.3-.8 1.7 3-1.800 1.600v1.800l1.8 1.6-1.7 3-2.3-.8-1.6.9-.5 2.4h-3.4l-.5-2.4-1.6-.9-2.3.8-1.7-3 1.8-1.6v-1.8L4.200 8.500l1.700-3 2.3.8 1.600-.9Z',
  contacts: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z M4.5 21a7.5 7.5 0 0 1 15 0',
} as const;

export function Icon({ name }: { name: keyof typeof PATHS }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
