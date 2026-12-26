// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { addToPlanner, clearPlanner, movePlanner, planner, prunePlanner, reloadPlanner, removeFromPlanner } from '../../src/planner';

beforeEach(() => {
  localStorage.clear();
  reloadPlanner();
});

describe('visit planner', () => {
  it('adds, reorders, removes and persists', () => {
    addToPlanner('kedarnath');
    addToPlanner('kamakhya');
    addToPlanner('kedarnath');
    expect(planner.value).toEqual(['kedarnath', 'kamakhya']);
    movePlanner('kamakhya', -1);
    expect(planner.value).toEqual(['kamakhya', 'kedarnath']);
    removeFromPlanner('kamakhya');
    expect(planner.value).toEqual(['kedarnath']);
    reloadPlanner();
    expect(planner.value).toEqual(['kedarnath']);
    clearPlanner();
    expect(planner.value).toEqual([]);
  });

  it('does not erase the saved plan when no temples loaded', () => {
    addToPlanner('kedarnath');
    prunePlanner([]);
    expect(planner.value).toEqual(['kedarnath']);
    reloadPlanner();
    expect(planner.value).toEqual(['kedarnath']);
  });
});
