import type { LoadingProfile } from '../../scripts/loading-schema';
import { t } from '../i18n';

export function Remarks({ profile }: { profile: LoadingProfile }) {
  return profile.cautions?.map((c) => (
    <p key={c} className="hint">
      {t().mb[c]}
    </p>
  ));
}
