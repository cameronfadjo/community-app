/**
 * Poster art for events that have no photo.
 *
 * Each event gets a small poster drawn from its activity's color. Which layout
 * it gets is worked out from the event's ID, so the same event always looks
 * the same and a list of events does not look like one picture repeated.
 */

export const POSTER_LAYOUTS = ['rays', 'arches', 'confetti', 'orbit'] as const;

export type PosterLayout = (typeof POSTER_LAYOUTS)[number];

export interface Poster {
  layout: PosterLayout;
  /** From 0 up to, but not including, 1. Varies posters that share a layout. */
  turn: number;
}

// FNV-1a, with a final scramble so IDs that differ only at the end spread out
const hash = (text: string): number => {
  let value = 0x811c9dc5;
  for (let index = 0; index < text.length; index += 1) {
    value ^= text.charCodeAt(index);
    value = Math.imul(value, 0x01000193);
  }
  value ^= value >>> 16;
  value = Math.imul(value, 0x85ebca6b);
  value ^= value >>> 13;
  return value >>> 0;
};

export const getPoster = (eventId: string): Poster => {
  const value = hash(eventId);
  return {
    layout: POSTER_LAYOUTS[value % POSTER_LAYOUTS.length]!,
    turn: ((value >>> 8) % 1000) / 1000,
  };
};
