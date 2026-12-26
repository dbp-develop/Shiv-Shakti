import { useState } from 'preact/hooks';
import type { Lang } from '../content/langs';
import type { Temple } from '../content/schema';
import { t } from '../i18n';
import { planner } from '../planner';
import { navigate, route, routeHash, type Route } from '../router';
import { lang, theme } from '../state';
import { SearchBox } from './SearchBox';

export const ENDONYMS: Array<[Lang, string]> = [
  ['en', 'English'],
  ['hi', 'हिन्दी'],
  ['bn', 'বাংলা'],
  ['mr', 'मराठी'],
  ['ta', 'தமிழ்'],
  ['te', 'తెలుగు'],
  ['gu', 'ગુજરાતી'],
];

const NAV: Array<{ route: Route; key: string }> = [
  { route: { kind: 'map' }, key: 'nav.map' },
  { route: { kind: 'browse' }, key: 'nav.browse' },
  { route: { kind: 'regions' }, key: 'nav.regions' },
  { route: { kind: 'planner' }, key: 'nav.planner' },
];

function currentNav(r: Route): Route['kind'] | null {
  if (r.kind === 'region') return 'regions';
  if (r.kind === 'temple') return null;
  return r.kind;
}

export interface HeaderProps {
  temples: Temple[];
  onSelectTemple: (id: string) => void;
  onLang: (l: Lang) => void;
  onToggleTheme: () => void;
  onNearest: () => void;
  geoBlocked: boolean;
  filtersOpen: boolean;
  onToggleFilters: () => void;
  showFilters: boolean;
}

export function Header(p: HeaderProps) {
  const [menu, setMenu] = useState(false);
  const active = currentNav(route.value);
  const planCount = planner.value.length;
  return (
    <header class="app-header">
      <a
        class="skip-link"
        href="#main"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById('main')?.focus();
        }}
      >
        {t('nav.skip')}
      </a>
      <div class="app-header__bar">
        <a
          class="app-header__brand"
          href={routeHash({ kind: 'map' })}
          onClick={(e) => {
            e.preventDefault();
            navigate({ kind: 'map' });
          }}
        >
          <h1 class="app-header__title">{t('app.title')}</h1>
        </a>
        <nav class="app-nav app-nav--header" aria-label={t('nav.label')}>
          {NAV.map(({ route: r, key }) => (
            <a key={key} href={routeHash(r)} aria-current={active === r.kind ? 'page' : undefined}>
              {t(key)}
              {r.kind === 'planner' && planCount > 0 ? ` (${planCount})` : ''}
            </a>
          ))}
        </nav>
        <SearchBox temples={p.temples} onSelect={p.onSelectTemple} />
        <div class="app-header__actions">
          <div class="lang-menu">
            <button
              type="button"
              aria-haspopup="true"
              aria-expanded={menu}
              aria-controls="lang-list"
              onClick={() => setMenu(!menu)}
            >
              <span class="sr-only">{t('lang.menuLabel')}:</span> {ENDONYMS.find(([l]) => l === lang.value)![1]}
            </button>
            <ul id="lang-list" hidden={!menu}>
              {ENDONYMS.map(([l, name]) => (
                <li key={l}>
                  <button
                    type="button"
                    lang={l}
                    aria-pressed={lang.value === l}
                    onClick={() => {
                      p.onLang(l);
                      setMenu(false);
                    }}
                  >
                    {name}
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <button type="button" onClick={p.onToggleTheme} aria-label={theme.value === 'dark' ? t('theme.toLight') : t('theme.toDark')}>
            {theme.value === 'dark' ? t('theme.lightShort') : t('theme.darkShort')}
          </button>
          <button type="button" onClick={p.onNearest} aria-disabled={p.geoBlocked} title={p.geoBlocked ? t('notice.geoDenied') : undefined}>
            {t('nearest.button')}
          </button>
          {p.showFilters && (
            <button type="button" class="filters-toggle" aria-expanded={p.filtersOpen} aria-controls="filter-bar" onClick={p.onToggleFilters}>
              {t('filters.toggle')}
            </button>
          )}
        </div>
      </div>
    </header>
  );
}

export function BottomNav() {
  const active = currentNav(route.value);
  const planCount = planner.value.length;
  return (
    <nav class="app-nav app-nav--bottom" aria-label={t('nav.label')}>
      {NAV.map(({ route: r, key }) => (
        <a key={key} href={routeHash(r)} aria-current={active === r.kind ? 'page' : undefined}>
          {t(key)}
          {r.kind === 'planner' && planCount > 0 ? ` (${planCount})` : ''}
        </a>
      ))}
    </nav>
  );
}
