import { groupedTemples, shrineCount } from '../content/browse';
import type { Temple } from '../content/schema';
import { t } from '../i18n';
import { routeHash } from '../router';
import { TempleCard } from './TempleCard';

export function BrowseView({ temples }: { temples: Temple[] }) {
  const groups = groupedTemples(temples);
  return (
    <div class="page">
      <header class="page__head">
        <h2 tabIndex={-1}>{t('browse.title')}</h2>
        <p>{t('browse.intro')}</p>
        <p>
          <a class="button" href={routeHash({ kind: 'regions' })}>
            {t('browse.regions')}
          </a>
        </p>
      </header>
      {groups.map((g) => (
        <section key={g.id} class="page__section" aria-labelledby={`group-${g.id}`}>
          <div class="page__section-head">
            <h3 id={`group-${g.id}`}>{t(g.titleKey)}</h3>
            <p>{shrineCount(g.temples.length, 'browse.countOne', 'browse.count', t)}</p>
          </div>
          <div class="card-grid">
            {g.temples.map((temple) => (
              <TempleCard key={temple.id} temple={temple} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
