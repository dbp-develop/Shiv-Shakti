// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/preact';
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadFestivals } from '../../../src/content/festivals';
import type { Temple } from '../../../src/content/schema';
import { t } from '../../../src/i18n';
import { clearPlanner, planner, reloadPlanner } from '../../../src/planner';
import { route } from '../../../src/router';
import { setLang } from '../../../src/state';
import { TemplePage } from '../../../src/ui/TemplePage';

const fx = (n: string): Temple => JSON.parse(readFileSync(`tests/fixtures/temples/${n}.json`, 'utf8'));
const L = (en: string, extra: Partial<Record<string, string>> = {}) => ({
  en, hi: '', bn: '', mr: '', ta: '', te: '', gu: '', ...extra,
});
const credit = (n: number) => ({
  thumb: `https://upload.wikimedia.org/thumb${n}.jpg`,
  full: `https://upload.wikimedia.org/full${n}.jpg`,
  author: `Author ${n}`,
  licence: 'CC BY-SA 4.0',
  licenceUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
  page: `https://commons.wikimedia.org/wiki/File:P${n}.jpg`,
});
const CREDITS = { 'File:A.jpg': credit(1), 'File:B.jpg': credit(2) };

const kedar = (over: Partial<Temple> = {}): Temple => ({
  ...fx('kedarnath'),
  festivals: [{ festivalId: 'maha-shivaratri', localNote: L('Night vigil at the shrine.') }],
  ...over,
});
const show = (temple: Temple, onBack = () => {}) =>
  render(<TemplePage temple={temple} festivals={loadFestivals()} credits={CREDITS} onBack={onBack} onShowMap={() => {}} />);

beforeEach(() => {
  setLang('en');
  localStorage.clear();
  reloadPlanner();
});
afterEach(() => {
  cleanup();
  setLang('en');
});

describe('TemplePage', () => {
  it('shows the temple name and the content sections', () => {
    show(
      kedar({
        photos: ['File:A.jpg'],
        alternateSites: [{ name: L('Other'), lat: 20, lng: 80, note: L('A rival claim.') }],
      }),
    );
    const page = screen.getByRole('article');
    expect(within(page).getByRole('heading', { name: 'Kedarnath' })).toBeTruthy();
    const headings = within(page).getAllByRole('heading', { level: 3 }).map((h) => h.textContent);
    expect(headings).toEqual(
      ['photos', 'liveDarshan', 'history', 'story', 'festivals', 'uniqueFacts', 'visiting', 'otherClaimedSites', 'sources'].map(
        (k) => t(`sheet.${k}`),
      ),
    );
  });

  it('shows the badges, region, country and elevation', () => {
    show(kedar());
    const page = screen.getByRole('article');
    expect(within(page).getByText(t('pins.jyotirlinga'))).toBeTruthy();
    expect(within(page).getByText(/Uttarakhand, India/)).toBeTruthy();
    expect(within(page).getByText(/3583 m/)).toBeTruthy();
    expect(within(page).getByText('Shiva as Kedara')).toBeTruthy();
  });

  it('renders each festival as name — when, then the temple note', () => {
    show(kedar());
    const sec = screen.getByRole('region', { name: t('sheet.festivals') });
    expect(within(sec).getByText('Maha Shivaratri — Phalguna Krishna 14 (Feb–Mar)')).toBeTruthy();
    expect(within(sec).getByText('Night vigil at the shrine.')).toBeTruthy();
  });

  it('omits the festivals section when the temple lists none', () => {
    show(kedar({ festivals: [] }));
    expect(screen.queryByRole('region', { name: t('sheet.festivals') })).toBeNull();
  });

  it('embeds the youtube-channel live stream and always offers the official site', () => {
    const d = { kind: 'youtube-channel', channelId: 'UC123', url: 'https://example.org/live', official: true, lastVerified: '2026-10-25', verifiedVia: 'https://example.org' } as const;
    show(kedar({ darshan: d }));
    const sec = screen.getByRole('region', { name: t('sheet.liveDarshan') });
    const frame = sec.querySelector('iframe')!;
    expect(frame.getAttribute('src')).toContain('embed/live_stream?channel=UC123');
    expect(within(sec).getByRole('link', { name: t('sheet.openOfficial') }).getAttribute('href')).toBe('https://example.org/live');
  });

  it('shows author and licence credit under each photo and skips photos without a credit', () => {
    show(kedar({ photos: ['File:A.jpg', 'File:B.jpg', 'File:Missing.jpg'] }));
    const sec = screen.getByRole('region', { name: t('sheet.photos') });
    expect(within(sec).getAllByRole('figure')).toHaveLength(2);
  });

  it('shows Other claimed sites only when alternateSites is non-empty', () => {
    const { unmount } = show(kedar());
    expect(screen.queryByRole('region', { name: t('sheet.otherClaimedSites') })).toBeNull();
    unmount();
    show(kedar({ alternateSites: [{ name: L('Guptakashi'), lat: 30, lng: 79, note: L('Also claimed.') }] }));
    expect(screen.getByRole('region', { name: t('sheet.otherClaimedSites') })).toBeTruthy();
  });

  it('shows the body part, Devi, Bhairava and scriptures for a Shakti Peetha', () => {
    show(fx('kamakhya'));
    const page = screen.getByRole('article');
    expect(within(page).getByText('Yoni')).toBeTruthy();
    expect(within(page).getByText('Umananda')).toBeTruthy();
    expect(within(page).getByText(t('pins.mahaPeetha'))).toBeTruthy();
  });

  it('marks English fallback once per section and shows the machine-translation note once', () => {
    setLang('hi');
    show(kedar());
    const hist = screen.getByRole('region', { name: t('sheet.history') });
    expect(within(hist).getAllByText(t('marker.englishFallback'))).toHaveLength(1);
    expect(screen.getAllByText(t('marker.machineTranslation'))).toHaveLength(1);
  });

  it('adds and removes the shrine from the visit plan', () => {
    show(kedar());
    fireEvent.click(screen.getByRole('button', { name: t('temple.addPlan') }));
    expect(planner.value).toEqual(['kedarnath']);
    fireEvent.click(screen.getByRole('button', { name: t('temple.removePlan') }));
    expect(planner.value).toEqual([]);
    clearPlanner();
  });

  it('moves focus to the heading and restores it when the page closes', async () => {
    const opener = document.createElement('button');
    document.body.append(opener);
    opener.focus();
    const onBack = vi.fn();
    const { unmount } = show(kedar(), onBack);
    expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Kedarnath' }));
    fireEvent.keyDown(screen.getByRole('article'), { key: 'Escape' });
    fireEvent.click(screen.getByRole('button', { name: t('temple.back') }));
    expect(onBack).toHaveBeenCalledTimes(2);
    route.value = { kind: 'map' };
    unmount();
    await vi.waitFor(() => expect(document.activeElement).toBe(opener));
    opener.remove();
  });

  it('moves focus to the next page heading when leaving for browse', async () => {
    const page = document.createElement('div');
    page.className = 'page';
    const title = document.createElement('h2');
    title.textContent = 'Browse shrines';
    page.append(title);
    document.body.append(page);
    const { unmount } = show(kedar());
    route.value = { kind: 'browse' };
    unmount();
    await vi.waitFor(() => expect(document.activeElement).toBe(title));
    page.remove();
    route.value = { kind: 'map' };
  });
});
