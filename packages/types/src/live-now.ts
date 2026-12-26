import { getEventTiming } from './event-utils';

interface TimedEvent {
  activityIds: string[];
  startsAtMs: number;
  endsAtMs: number;
}

/** How many events are on right now under each activity, keyed by activity ID. */
export const countLiveByActivity = (
  events: TimedEvent[],
  nowMs: number,
): Record<string, number> => {
  const counts: Record<string, number> = {};
  for (const event of events) {
    if (getEventTiming(event.startsAtMs, event.endsAtMs, nowMs).state !== 'on_now') {
      continue;
    }
    for (const activityId of event.activityIds) {
      counts[activityId] = (counts[activityId] ?? 0) + 1;
    }
  }
  return counts;
};
