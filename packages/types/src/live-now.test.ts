import { describe, expect, it } from 'vitest';
import { countLiveByActivity } from './live-now';

const NOW = Date.UTC(2026, 11, 26, 22, 0);
const MINUTE = 60 * 1000;

describe('countLiveByActivity', () => {
  it('counts an event that has started and not ended', () => {
    const counts = countLiveByActivity(
      [{ activityIds: ['dancing'], startsAtMs: NOW - 30 * MINUTE, endsAtMs: NOW + 60 * MINUTE }],
      NOW,
    );
    expect(counts).toEqual({ dancing: 1 });
  });

  it('counts it once under each of its activities', () => {
    const counts = countLiveByActivity(
      [
        {
          activityIds: ['drag-shows', 'dancing'],
          startsAtMs: NOW - MINUTE,
          endsAtMs: NOW + MINUTE,
        },
        { activityIds: ['dancing'], startsAtMs: NOW, endsAtMs: NOW + MINUTE },
      ],
      NOW,
    );
    expect(counts).toEqual({ 'drag-shows': 1, dancing: 2 });
  });

  it('leaves out an event that has not started, however soon', () => {
    const counts = countLiveByActivity(
      [{ activityIds: ['karaoke'], startsAtMs: NOW + MINUTE, endsAtMs: NOW + 90 * MINUTE }],
      NOW,
    );
    expect(counts).toEqual({});
  });

  it('leaves out an event that has ended', () => {
    const counts = countLiveByActivity(
      [{ activityIds: ['karaoke'], startsAtMs: NOW - 90 * MINUTE, endsAtMs: NOW }],
      NOW,
    );
    expect(counts).toEqual({});
  });
});
