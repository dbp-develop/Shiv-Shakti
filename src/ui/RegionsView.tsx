import { regionsOf, shrineCount, templesInRegion } from '../content/browse';
import type { Temple } from '../content/schema';
import { t } from '../i18n';
import { routeHash } from '../router';
import { TempleCard } from './TempleCard';

export function RegionsView({ temples }: { temples: Temple[] }) {
  const regions = regionsOf(temples);
  return (
    <div class="page">
      <header class="page__head">
        <h2 tabIndex={-1}>{t('regions.title')}</h2>
        <p>{t('regions.intro')}</p>
      </header>
      <ul class="region-grid">
        {regions.map(({ region, count }) => (
          <li key={region}>
            <a class="region-card" href={routeHash({ kind: 'region', id: region })}>
              <strong>{region}</strong>
              <span>{shrineCount(count, 'regions.countOne', 'regions.count', t)}</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function RegionView({
  temples,
  region,
  onShowMap,
}: {
  temples: Temple[];
  region: string;
  onShowMap: () => void;
}) {
  const list = templesInRegion(temples, region);
  if (list.length === 0) {
    return (
      <div class="page">
        <h2>{t('regions.notFound')}</h2>
        <p>
          <a href={routeHash({ kind: 'regions' })}>{t('regions.back')}</a>
        </p>
      </div>
    );
  }
  return (
    <div class="page">
      <header class="page__head">
        <p>
          <a href={routeHash({ kind: 'regions' })}>{t('regions.back')}</a>
        </p>
        <h2 tabIndex={-1}>{t('regions.pageTitle', { region })}</h2>
        <p>{shrineCount(list.length, 'regions.countOne', 'regions.count', t)}</p>
        <p>
          <button type="button" class="button button--primary" onClick={onShowMap}>
            {t('regions.showOnMap')}
          </button>
        </p>
      </header>
      <div class="card-grid">
        {list.map((temple) => (
          <TempleCard key={temple.id} temple={temple} />
        ))}
      </div>
    </div>
  );
}
