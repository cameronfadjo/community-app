import { describe, expect, it } from 'vitest';
import { POSTER_LAYOUTS, getPoster } from './poster';

describe('getPoster', () => {
  it('gives an event the same poster every time', () => {
    expect(getPoster('event-123')).toEqual(getPoster('event-123'));
  });

  it('always picks one of the layouts', () => {
    for (const id of ['', 'a', 'sample_event_drag_show', 'x'.repeat(200), 'événement-ñ-夜']) {
      const poster = getPoster(id);
      expect(POSTER_LAYOUTS).toContain(poster.layout);
      expect(poster.turn).toBeGreaterThanOrEqual(0);
      expect(poster.turn).toBeLessThan(1);
    }
  });

  it('spreads events across every layout, so a list does not look repeated', () => {
    const layouts = new Set(
      Array.from({ length: 60 }, (_, index) => getPoster(`event-${index}`).layout),
    );
    expect([...layouts].sort()).toEqual([...POSTER_LAYOUTS].sort());
  });

  it('gives the dates of a repeating event different posters to their neighbours', () => {
    // Dates of one series differ only at the end of the ID
    const posters = [
      'series_2026-12-04',
      'series_2026-12-11',
      'series_2026-12-18',
      'series_2026-12-25',
    ].map((id) => JSON.stringify(getPoster(id)));
    expect(new Set(posters).size).toBeGreaterThan(1);
  });
});
