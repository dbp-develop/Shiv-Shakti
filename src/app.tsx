import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { templesInRegion } from './content/browse';
import { loadFestivals } from './content/festivals';
import { applyFilters, type Filters } from './content/filters';
import { nearestTemples } from './content/geo';
import { getTemple, loadTemples } from './content/load';
import { loadSaraswati } from './content/saraswati';
import type { Temple } from './content/schema';
import { t } from './i18n';
import type { MapController } from './map/controller';
import { prunePlanner } from './planner';
import { navigate, route } from './router';
import { filters, focusTempleId, is3D, lang, notice, reducedMotion, setLang, setTheme, theme } from './state';
import { BrowseView } from './ui/BrowseView';
import { FilterBar } from './ui/FilterBar';
import { BottomNav, Header } from './ui/Header';
import { ListView } from './ui/ListView';
import { MapTools } from './ui/MapTools';
import { NearestPanel, type Nearby } from './ui/NearestPanel';
import { Notice } from './ui/Notice';
import { PlannerView } from './ui/PlannerView';
import { RegionView, RegionsView } from './ui/RegionsView';
import { RiverCard } from './ui/RiverCard';
import { TemplePage } from './ui/TemplePage';

const GEO_TIMEOUT_MS = 10_000;
const ALL_CATEGORIES: Filters = { categories: new Set(['jyotirlinga', 'maha-peetha', 'peetha']) };

function getPosition(onOk: (p: { lat: number; lng: number }) => void, onDenied: () => void): void {
  const geo = typeof navigator === 'undefined' ? undefined : navigator.geolocation;
  const denied = () => {
    notice.value = t('notice.geoDenied');
    onDenied();
  };
  if (!geo) return void denied();
  geo.getCurrentPosition(
    (p) => onOk({ lat: p.coords.latitude, lng: p.coords.longitude }),
    (e: { code?: number }) => (e?.code === 2 || e?.code === 3 ? (notice.value = t('notice.geoUnavailable')) : denied()),
    { timeout: GEO_TIMEOUT_MS },
  );
}

function safely<T>(load: () => T, fallback: T): T {
  try {
    return load();
  } catch (e) {
    console.error('Content failed to load', e);
    return fallback;
  }
}

export function App() {
  const mapEl = useRef<HTMLDivElement>(null);
  const [ctl, setCtl] = useState<MapController | null>(null);
  const [failed, setFailed] = useState(false);
  const [river, setRiver] = useState<string | null>(null);
  const [nearby, setNearby] = useState<Nearby | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [geoBlocked, setGeoBlocked] = useState(false);
  const returnFocus = useRef<Element | null>(null);

  const temples = useMemo(() => safely(loadTemples, [] as Temple[]), []);
  const festivals = useMemo(() => safely(loadFestivals, []), []);
  const shown = useMemo(() => applyFilters(temples, filters.value, festivals), [temples, festivals, filters.value]);

  useEffect(() => {
    prunePlanner(temples.map((x) => x.id));
  }, [temples]);

  useEffect(() => {
    let dead = false;
    let made: MapController | undefined;
    import('./map/controller')
      .then((m) =>
        m.createMap(mapEl.current!, {
          theme: theme.value,
          lang: lang.value,
          reducedMotion: reducedMotion.value,
          onSkip: () => document.querySelector<HTMLElement>('#map-tools button')?.focus(),
        }),
      )
      .then((c) => {
        if (dead) return c.destroy();
        made = c;
        c.onSelect((id) => navigate({ kind: 'temple', id }));
        c.onRiver((id) => {
          if (id !== 'saraswati') return;
          if (safely(loadSaraswati, null) === null) return;
          returnFocus.current = document.activeElement;
          setRiver(id);
        });
        c.onTerrainFail(() => {
          c.set3D(false);
          is3D.value = false;
          notice.value = t('notice.terrainFailed');
        });
        setCtl(c);
      })
      .catch((e) => {
        if (dead) return;
        console.error('Map failed to start', e);
        setFailed(true);
      });
    return () => {
      dead = true;
      made?.destroy();
    };
  }, []);

  const r = route.value;
  const onMap = r.kind === 'map';

  useEffect(() => {
    const el = mapEl.current;
    if (!ctl || !el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => ctl.map?.resize?.());
    ro.observe(el);
    return () => ro.disconnect();
  }, [ctl, onMap, failed]);
  useEffect(() => ctl?.setLang(lang.value), [ctl, lang.value]);
  useEffect(() => ctl?.setTheme(theme.value), [ctl, theme.value]);
  useEffect(() => ctl?.setTemples(shown), [ctl, shown]);

  const routeId = r.kind === 'temple' ? r.id : null;
  const temple = useMemo(() => (routeId ? safely(() => getTemple(routeId), undefined) : undefined), [routeId]);
  const known = !!temple;
  const pendingMap = useRef<{ kind: 'temple'; id: string } | { kind: 'region'; region: string } | null>(null);

  useEffect(() => {
    if (!ctl || !onMap) return;
    ctl.map?.resize?.();
    const pending = pendingMap.current;
    if (!pending) return;
    pendingMap.current = null;
    focusTempleId.value = null;
    if (pending.kind === 'temple') {
      const target = safely(() => getTemple(pending.id), undefined);
      if (target) ctl.select(target.id, { at: { lat: target.location.lat, lng: target.location.lng } });
      return;
    }
    const pins = templesInRegion(temples, pending.region);
    if (pins.length === 0 || !ctl.map?.fitBounds) return;
    const lngs = pins.map((x) => x.location.lng);
    const lats = pins.map((x) => x.location.lat);
    ctl.map.fitBounds(
      [
        [Math.min(...lngs), Math.min(...lats)],
        [Math.max(...lngs), Math.max(...lats)],
      ],
      { padding: 48, maxZoom: 8, duration: reducedMotion.value ? 0 : 800 },
    );
  }, [ctl, onMap, temples]);

  const closeRiver = () => {
    setRiver(null);
    const el = returnFocus.current;
    if (el instanceof HTMLElement && el.isConnected) el.focus();
  };
  const pick = (id: string) => {
    setNearby(null);
    pendingMap.current = { kind: 'temple', id };
    focusTempleId.value = id;
    navigate({ kind: 'temple', id });
  };
  const showOnMap = (id?: string, region?: string) => {
    if (region) {
      filters.value = { ...ALL_CATEGORIES, region };
      pendingMap.current = { kind: 'region', region };
      focusTempleId.value = null;
    } else if (id) {
      filters.value = { ...ALL_CATEGORIES };
      pendingMap.current = { kind: 'temple', id };
      focusTempleId.value = id;
    }
    navigate({ kind: 'map' });
  };

  const message =
    notice.value ??
    (r.kind === 'temple' && !known ? t('notice.templeNotFound') : null) ??
    (r.kind === 'region' && !temples.some((x) => x.location.region === r.id) ? t('regions.notFound') : null);

  const showMapChrome = onMap || (r.kind === 'temple' && !known) || (r.kind === 'region' && !temples.some((x) => x.location.region === r.id));

  return (
    <div class="app">
      <Header
        temples={temples}
        onSelectTemple={pick}
        onLang={(l) => setLang(l)}
        onToggleTheme={() => setTheme(theme.value === 'dark' ? 'light' : 'dark')}
        onNearest={() =>
          geoBlocked
            ? undefined
            : getPosition(
                (p) => {
                  pendingMap.current = null;
                  focusTempleId.value = null;
                  navigate({ kind: 'map' });
                  setNearby(nearestTemples(temples, p, 5));
                },
                () => setGeoBlocked(true),
              )
        }
        geoBlocked={geoBlocked}
        filtersOpen={filtersOpen}
        onToggleFilters={() => setFiltersOpen(!filtersOpen)}
        showFilters={showMapChrome && !failed}
      />
      <main id="main" class="app-main" tabIndex={-1}>
        <div class="map-pane" hidden={!showMapChrome}>
          {failed ? (
            <ListView temples={shown} onSelect={pick} />
          ) : (
            <>
              {showMapChrome && (
                <FilterBar temples={temples} filters={filters.value} onChange={(f) => (filters.value = f)} open={filtersOpen} />
              )}
              <div class="map-stage">
                <div id="map" class="map" ref={mapEl} />
                {showMapChrome && (
                  <MapTools
                    ctl={ctl}
                    geoBlocked={geoBlocked}
                    onLocate={() =>
                      geoBlocked ? undefined : getPosition((p) => ctl?.map.easeTo({ center: [p.lng, p.lat], zoom: 8 }), () => setGeoBlocked(true))
                    }
                  />
                )}
              </div>
            </>
          )}
          {message && showMapChrome && <Notice text={message} onDismiss={notice.value ? () => (notice.value = null) : undefined} />}
          {nearby && showMapChrome && <NearestPanel nearby={nearby} onPick={pick} onClose={() => setNearby(null)} />}
          {river && showMapChrome && <RiverCard onClose={closeRiver} />}
        </div>
        {r.kind === 'browse' && <BrowseView temples={temples} />}
        {r.kind === 'regions' && <RegionsView temples={temples} />}
        {r.kind === 'region' && temples.some((x) => x.location.region === r.id) && (
          <RegionView temples={temples} region={r.id} onShowMap={() => showOnMap(undefined, r.id)} />
        )}
        {r.kind === 'planner' && <PlannerView temples={temples} />}
        {temple && (
          <TemplePage
            key={temple.id}
            temple={temple}
            festivals={festivals}
            onBack={() => navigate({ kind: 'map' })}
            onShowMap={() => showOnMap(temple.id)}
          />
        )}
      </main>
      <BottomNav />
    </div>
  );
}
