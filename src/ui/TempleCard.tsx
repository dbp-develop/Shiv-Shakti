import type { Temple } from '../content/schema';
import { categoryKey } from '../content/browse';
import { loc, t } from '../i18n';
import { addToPlanner, inPlanner, removeFromPlanner } from '../planner';
import { routeHash } from '../router';

export function TempleCard({ temple }: { temple: Temple }) {
  const name = loc(temple.name).text;
  const saved = inPlanner(temple.id);
  return (
    <article class="temple-card">
      <p class="temple-card__kicker">{t(categoryKey(temple))}</p>
      <p class="temple-card__title">
        <a href={routeHash({ kind: 'temple', id: temple.id })}>{name}</a>
      </p>
      <p class="temple-card__meta">
        {loc(temple.deity).text}
        <span aria-hidden="true"> · </span>
        {temple.location.region}
      </p>
      <div class="temple-card__actions">
        <a class="button" href={routeHash({ kind: 'temple', id: temple.id })}>
          {t('browse.open')}
        </a>
        <button
          type="button"
          aria-pressed={saved}
          onClick={() => (saved ? removeFromPlanner(temple.id) : addToPlanner(temple.id))}
        >
          {saved ? t('planner.remove', { name }) : t('planner.add', { name })}
        </button>
      </div>
    </article>
  );
}
