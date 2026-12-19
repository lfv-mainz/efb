import type { Route } from '../route';

type Screen = Route['screen'];

/** Pages that belong together: one entry in the menu, tabs at the top of the page. */
export const GROUPS = {
  briefing: [
    { screen: 'weather', href: '#/wetter' },
    { screen: 'airport', href: '#/flugplatz' },
  ],
  flight: [
    { screen: 'mb', href: '#/mb' },
    { screen: 'tl', href: '#/tl' },
    { screen: 'perf', href: '#/leistung' },
    { screen: 'sheet', href: '#/blatt' },
  ],
} as const satisfies Record<string, readonly { screen: Screen; href: string }[]>;

export type Group = keyof typeof GROUPS;

export const groupOf = (screen: Screen): Group | undefined =>
  (Object.keys(GROUPS) as Group[]).find((group) => GROUPS[group].some((page) => page.screen === screen));

// The page of each group opened last, so that the menu entry leads back to it.
const last = new Map<Group, string>();

export function rememberPage(screen: Screen) {
  const group = groupOf(screen);
  const page = group && GROUPS[group].find((p) => p.screen === screen);
  if (group && page) last.set(group, page.href);
}

export const hrefOf = (group: Group) => last.get(group) ?? GROUPS[group][0].href;
