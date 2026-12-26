import type { ComponentChildren } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import { festivalWhenText, type FestivalDef } from '../content/festivals';
import { pinCategory, type PeethaList, type Temple } from '../content/schema';
import { calendarTerms, loc, t } from '../i18n';
import { addToPlanner, inPlanner, removeFromPlanner } from '../planner';
import { navigate, route, routeHash } from '../router';
import { lang } from '../state';
import { Darshan } from './Darshan';
import { hasCreditedPhotos, PhotoGallery, type PhotoCredits } from './PhotoGallery';

const CATEGORY_KEY = { jyotirlinga: 'pins.jyotirlinga', 'maha-peetha': 'pins.mahaPeetha', peetha: 'pins.peetha' } as const;
const LIST_KEY: Record<PeethaList, string> = {
  'peetha-nirnaya-51': 'lists.peethaNirnaya51',
  'ashtadasha-18': 'lists.ashtadasha18',
  'adi-4': 'lists.adi4',
};

function countryName(code: string): string {
  try {
    return new Intl.DisplayNames([lang.value], { type: 'region' }).of(code) ?? code;
  } catch {
    return code;
  }
}

const Fallback = ({ show }: { show: boolean }) => (show ? <p class="marker">{t('marker.englishFallback')}</p> : null);

function Section({ id, title, fallback, children }: { id: string; title: string; fallback?: boolean; children: ComponentChildren }) {
  return (
    <section class="temple-page__section" aria-labelledby={`temple-${id}`}>
      <h3 id={`temple-${id}`} tabIndex={-1}>
        {title}
      </h3>
      <Fallback show={!!fallback} />
      {children}
    </section>
  );
}

export function TemplePage({
  temple,
  festivals,
  credits,
  onBack,
  onShowMap,
}: {
  temple: Temple;
  festivals: FestivalDef[];
  credits?: PhotoCredits;
  onBack: () => void;
  onShowMap: () => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const opener = document.activeElement;
    heading.current?.focus();
    return () => {
      // Wait until the next view has replaced this page, then focus that view.
      requestAnimationFrame(() => {
        const dest = route.value;
        if (dest.kind === 'temple') {
          document.getElementById('temple-title')?.focus();
          return;
        }
        if (dest.kind !== 'map') {
          const pageHeading = document.querySelector<HTMLElement>('.page h2');
          if (pageHeading) {
            pageHeading.tabIndex = -1;
            pageHeading.focus();
            return;
          }
        }
        const openerOk =
          opener instanceof HTMLElement &&
          opener.isConnected &&
          opener !== document.body &&
          !opener.closest('.map-pane[hidden]');
        const back = openerOk
          ? opener
          : document.querySelector<HTMLElement>('.map-pane:not([hidden]) canvas') ?? document.getElementById('main');
        back?.focus();
      });
    };
  }, [temple.id]);

  const name = loc(temple.name);
  const deity = loc(temple.deity);
  const history = loc(temple.history);
  const story = loc(temple.story);
  const factsOwn = temple.facts[lang.value] ?? [];
  const facts = factsOwn.length > 0 ? factsOwn : temple.facts.en;
  const factsFallback = lang.value !== 'en' && factsOwn.length === 0;
  const v = temple.visiting;
  const visiting = [
    ['timings', loc(v.timings)],
    ['nearestAirport', loc(v.nearestAirport)],
    ['nearestRail', loc(v.nearestRail)],
    ['bestSeason', loc(v.bestSeason)],
  ] as const;
  const peetha = temple.peetha && {
    bodyPart: loc(temple.peetha.bodyPart),
    devi: loc(temple.peetha.devi),
    bhairava: loc(temple.peetha.bhairava),
  };
  const headFallback = name.fallback || deity.fallback || (!!peetha && Object.values(peetha).some((x) => x.fallback));
  const terms = calendarTerms();
  const fests = temple.festivals.flatMap((tf) => {
    const f = festivals.find((x) => x.id === tf.festivalId);
    return f ? [{ f, note: tf.localNote ? loc(tf.localNote) : undefined, title: loc(f.name) }] : [];
  });
  const festFallback = fests.some((x) => x.title.fallback || x.note?.fallback);
  const alts = temple.alternateSites.map((a) => ({ name: loc(a.name), note: loc(a.note) }));
  const machine = lang.value !== 'en' && !temple.translationReviewed[lang.value];
  const regionLine = [temple.location.region, countryName(temple.location.country)].join(', ');
  const saved = inPlanner(temple.id);
  const photos = hasCreditedPhotos(temple.photos, credits);

  const toc = [
    photos && ['photos', t('sheet.photos')],
    temple.darshan && ['darshan', t('sheet.liveDarshan')],
    ['history', t('sheet.history')],
    ['story', t('sheet.story')],
    fests.length > 0 && ['festivals', t('sheet.festivals')],
    ['facts', t('sheet.uniqueFacts')],
    ['visiting', t('sheet.visiting')],
    alts.length > 0 && ['alt', t('sheet.otherClaimedSites')],
    ['sources', t('sheet.sources')],
  ].filter(Boolean) as Array<[string, string]>;

  return (
    <article
      class="temple-page"
      aria-labelledby="temple-title"
      onKeyDown={(e) => {
        if (e.key === 'Escape') onBack();
      }}
    >
      <div class="temple-page__toolbar">
        <button type="button" class="text-button" onClick={onBack}>
          {t('temple.back')}
        </button>
        <a href={routeHash({ kind: 'region', id: temple.location.region })}>{t('temple.regionLink', { region: temple.location.region })}</a>
      </div>

      <header class="temple-page__hero">
        <p class="kicker">{t(CATEGORY_KEY[pinCategory(temple)])}</p>
        <h2 id="temple-title" tabIndex={-1} ref={heading}>
          {name.text}
        </h2>
        {machine && <p class="marker">{t('marker.machineTranslation')}</p>}
        <Fallback show={headFallback} />
        <p class="temple-page__deity">{deity.text}</p>
        <p class="temple-page__place">
          {regionLine}
          {temple.location.elevationM !== undefined && <> · {t('sheet.elevation', { m: temple.location.elevationM })}</>}
        </p>
        <ul class="badges">
          {temple.lists.map((l) => (
            <li key={l}>{t(LIST_KEY[l])}</li>
          ))}
        </ul>
        {peetha && (
          <dl class="fact-grid">
            <div>
              <dt>{t('sheet.bodyPart')}</dt>
              <dd>{peetha.bodyPart.text}</dd>
            </div>
            <div>
              <dt>{t('sheet.devi')}</dt>
              <dd>{peetha.devi.text}</dd>
            </div>
            <div>
              <dt>{t('sheet.bhairava')}</dt>
              <dd>{peetha.bhairava.text}</dd>
            </div>
          </dl>
        )}
        <div class="temple-page__actions">
          <button type="button" class="button button--primary" onClick={onShowMap}>
            {t('temple.viewOnMap')}
          </button>
          <button
            type="button"
            aria-pressed={saved}
            onClick={() => (saved ? removeFromPlanner(temple.id) : addToPlanner(temple.id))}
          >
            {saved ? t('temple.removePlan') : t('temple.addPlan')}
          </button>
          {saved && (
            <a href={routeHash({ kind: 'planner' })}>{t('temple.inPlan')}</a>
          )}
        </div>
      </header>

      <nav class="toc" aria-label={t('temple.onThisPage')}>
        <p>{t('temple.onThisPage')}</p>
        <ul>
          {toc.map(([id, label]) => (
            <li key={id}>
              <a href={`#temple-${id}`} onClick={(e) => {
                e.preventDefault();
                document.getElementById(`temple-${id}`)?.scrollIntoView({ block: 'start' });
                document.getElementById(`temple-${id}`)?.focus?.();
              }}>
                {label}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      {photos && (
        <Section id="photos" title={t('sheet.photos')}>
          <PhotoGallery files={temple.photos} alt={name.text} credits={credits} />
        </Section>
      )}
      {temple.darshan && (
        <Section id="darshan" title={t('sheet.liveDarshan')}>
          <Darshan darshan={temple.darshan} name={name.text} />
        </Section>
      )}
      <Section id="history" title={t('sheet.history')} fallback={history.fallback}>
        <p>{history.text}</p>
      </Section>
      <Section id="story" title={t('sheet.story')} fallback={story.fallback}>
        <p>{story.text}</p>
      </Section>
      {fests.length > 0 && (
        <Section id="festivals" title={t('sheet.festivals')} fallback={festFallback}>
          <ul class="plain-list">
            {fests.map(({ f, note, title }) => (
              <li key={f.id}>
                <p>{`${title.text} — ${festivalWhenText(f, terms, lang.value)}`}</p>
                {note && <p>{note.text}</p>}
              </li>
            ))}
          </ul>
        </Section>
      )}
      <Section id="facts" title={t('sheet.uniqueFacts')} fallback={factsFallback}>
        <ul>
          {facts.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
      </Section>
      <Section id="visiting" title={t('sheet.visiting')} fallback={visiting.some(([, x]) => x.fallback)}>
        <dl class="fact-grid">
          {visiting.map(([k, x]) => (
            <div key={k}>
              <dt>{t(`sheet.${k}`)}</dt>
              <dd>{x.text}</dd>
            </div>
          ))}
        </dl>
      </Section>
      {alts.length > 0 && (
        <Section id="alt" title={t('sheet.otherClaimedSites')} fallback={alts.some((a) => a.name.fallback || a.note.fallback)}>
          <ul class="plain-list">
            {alts.map((a) => (
              <li key={a.name.text}>
                <strong>{a.name.text}</strong>
                <p>{a.note.text}</p>
              </li>
            ))}
          </ul>
        </Section>
      )}
      <Section id="sources" title={t('sheet.sources')}>
        <ul>
          {temple.sources.map((s) => (
            <li key={s.url}>
              <a href={s.url} target="_blank" rel="noopener noreferrer">
                {s.title}
              </a>
            </li>
          ))}
        </ul>
      </Section>
    </article>
  );
}

export function openTemple(id: string): void {
  navigate({ kind: 'temple', id });
}
