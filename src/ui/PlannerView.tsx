import type { Temple } from '../content/schema';
import { loc, t } from '../i18n';
import { clearPlanner, movePlanner, planner, removeFromPlanner } from '../planner';
import { routeHash } from '../router';

export function PlannerView({ temples }: { temples: Temple[] }) {
  const byId = new Map(temples.map((x) => [x.id, x]));
  const items = planner.value.flatMap((id) => {
    const temple = byId.get(id);
    return temple ? [temple] : [];
  });

  return (
    <div class="page">
      <header class="page__head">
        <h2 tabIndex={-1}>{t('planner.title')}</h2>
        <p>{t('planner.intro')}</p>
        {items.length > 0 && <p>{items.length === 1 ? t('planner.countOne') : t('planner.count', { n: items.length })}</p>}
      </header>
      {items.length === 0 ? (
        <div class="empty">
          <p>{t('planner.empty')}</p>
          <a class="button button--primary" href={routeHash({ kind: 'browse' })}>
            {t('planner.browse')}
          </a>
        </div>
      ) : (
        <>
          <ol class="planner-list">
            {items.map((temple, i) => {
              const name = loc(temple.name).text;
              return (
                <li key={temple.id} class="planner-item">
                  <div>
                    <p class="kicker">{t('planner.stop', { n: i + 1 })}</p>
                    <h3>
                      <a href={routeHash({ kind: 'temple', id: temple.id })}>{name}</a>
                    </h3>
                    <p>
                      {loc(temple.deity).text} · {temple.location.region}
                    </p>
                  </div>
                  <div class="planner-item__actions">
                    <button type="button" disabled={i === 0} onClick={() => movePlanner(temple.id, -1)} aria-label={t('planner.moveUp', { name })}>
                      {t('planner.up')}
                    </button>
                    <button
                      type="button"
                      disabled={i === items.length - 1}
                      onClick={() => movePlanner(temple.id, 1)}
                      aria-label={t('planner.moveDown', { name })}
                    >
                      {t('planner.down')}
                    </button>
                    <button type="button" onClick={() => removeFromPlanner(temple.id)} aria-label={t('planner.remove', { name })}>
                      {t('planner.removeShort')}
                    </button>
                  </div>
                </li>
              );
            })}
          </ol>
          <p>
            <button type="button" onClick={() => clearPlanner()}>
              {t('planner.clear')}
            </button>
          </p>
        </>
      )}
    </div>
  );
}
