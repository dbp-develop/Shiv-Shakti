import { describe, expect, it } from 'vitest';
import { PIN_COLORS } from '../../../src/map/pinColors';

describe('pin colours', () => {
  it.each(['dark', 'light'] as const)('%s pin colours are hex values', (theme) => {
    for (const key of Object.keys(PIN_COLORS.tokens)) {
      expect(PIN_COLORS[theme][key as keyof typeof PIN_COLORS.dark]).toMatch(/^#[0-9a-fA-F]{6}$/);
    }
  });
});
