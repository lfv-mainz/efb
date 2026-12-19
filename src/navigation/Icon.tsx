// Own line drawings on a 24 px grid. They follow the text colour and are decorative only.
const PATHS = {
  more: 'M4 7h16 M4 12h16 M4 17h16',
  emergency: 'M12 3 2 20h20Z M12 9.5v5 M12 17.4v.1',
  weather: 'M7 18h10a4 4 0 0 0 .6-7.96A6 6 0 0 0 6.1 9.6 4.25 4.25 0 0 0 7 18Z',
  airport: 'M5 3v18 M5 4l14 3v4L5 13 M10 5v7 M15 6v5.5',
  mb: 'M12 4v16 M7 20h10 M5 7h14 M5 7l-3 6a3 3 0 0 0 6 0Z M19 7l-3 6a3 3 0 0 0 6 0Z',
  settings:
    'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z M10.3 3h3.4l.5 2.4 1.6.9 2.3-.8 1.7 3-1.800 1.600v1.800l1.8 1.6-1.7 3-2.3-.8-1.6.9-.5 2.4h-3.4l-.5-2.4-1.6-.9-2.3.8-1.7-3 1.8-1.6v-1.8L4.200 8.500l1.700-3 2.3.8 1.600-.9Z',
  phone: 'M5 3h4l2 5-2.500 1.500a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2Z',
  tl: 'M7 21 10 3 M17 21 14 3 M12 6v2 M12 11v2 M12 16v2',
  calendar: 'M4 6h16v15H4Z M4 10h16 M8 3v5 M16 3v5',
  form: 'M8 4h8v3H8Z M8 5H5v16h14V5h-3 M9 14l2 2 4-4',
  aircraft: 'M12 3l1.500 2v5l7.500 4v2l-7.500-2v4l2.500 2v1L12 20l-4 1v-1l2.500-2v-4L3 16v-2l7.500-4V5Z',
  // The attitude indicator: instrument flight.
  gauge: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z M3.5 12H8l4 3 4-3h4.5',
  speeds: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18 M12 12l4-3 M12 6v1',
  perf: 'M3 17a9 9 0 0 1 18 0 M12 17l4-6 M3 17h18',
  noise: 'M4 9v6h4l5 4V5L8 9Z M17 9a4 4 0 0 1 0 6 M20 7a8 8 0 0 1 0 10',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z M12 7v5l4 2',
  map: 'M9 4 3 6v14l6-2 6 2 6-2V4l-6 2Z M9 4v14 M15 6v14',
  folder: 'M3 6h6l2 2h10v11H3Z',
  globe: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z M3 12h18 M12 3c3 3 3 15 0 18 M12 3c-3 3-3 15 0 18',
  download: 'M12 4v11 M7 11l5 5 5-5 M5 20h14',
  export: 'M12 16V4 M7 9l5-5 5 5 M5 14v6h14v-6',
  chevron: 'M6 9l6 6 6-6',
  sheet: 'M6 3h9l4 4v14H6Z M14 3v5h5 M9 12h7 M9 16h7',
  print: 'M7 9V3h10v6 M7 17H4v-8h16v8h-3 M7 14h10v7H7Z',
  trash: 'M4 7h16 M9 7V4h6v3 M6 7l1 14h10l1-14 M10 11v6 M14 11v6',
  reload: 'M20 12a8 8 0 1 1-2.3-5.6 M20 4v5h-5',
  close: 'M6 6l12 12 M18 6L6 18',
  plus: 'M12 5v14 M5 12h14',
  minus: 'M5 12h14',
  info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z M12 11v6 M12 7.4v.1',
  contacts: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z M4.5 21a7.5 7.5 0 0 1 15 0',
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name }: { name: IconName }) {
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
