import type { LoadingProfile } from '../../scripts/loading-schema';
import { t } from '../i18n';

type Caution = NonNullable<LoadingProfile['cautions']>[number];

// Doubts about the empty weight make the whole result doubtful, so they come first.
const SERIOUS: Caution[] = ['emptyCgInDoubt', 'noWeighingReport'];

export function Warnings({ profile }: { profile: LoadingProfile }) {
  return profile.cautions
    ?.filter((c) => SERIOUS.includes(c))
    .map((c) => (
      <p key={c} className="notice" role="alert">
        {t().mb[c]}
      </p>
    ));
}

export function Remarks({ profile }: { profile: LoadingProfile }) {
  return profile.cautions
    ?.filter((c) => !SERIOUS.includes(c))
    .map((c) => (
      <p key={c} className="hint">
        {t().mb[c]}
      </p>
    ));
}
