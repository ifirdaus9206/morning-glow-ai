import type { EnergyProfile, ScheduleItem } from './types';

export function timeToMinutes(hhmm: string): number {
  const parts = (hhmm || '00:00').split(':');
  const h = Number(parts[0]);
  const m = Number(parts[1]);
  return (Number.isFinite(h) ? h : 0) * 60 + (Number.isFinite(m) ? m : 0);
}

export function minutesToTime(totalMinutes: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 55, Math.round(totalMinutes)));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function getDurationMinutes(item: Pick<ScheduleItem, 'time' | 'endTime'>): number {
  const start = timeToMinutes(item.time);
  const end = timeToMinutes(item.endTime);
  if (end <= start) return 30;
  return Math.max(10, Math.min(480, end - start));
}

export interface RebalanceResult {
  schedule: ScheduleItem[];
  changedIds: string[];
  shiftedCount: number;
  resolvedOverlapCount: number;
}

/**
 * Automatically sorts the schedule chronologically and cascades overlapping
 * active (non-completed) activities so no two active tasks collide.
 * If `anchorId` is provided (e.g. the item the user just added or edited),
 * that item keeps its chosen slot and any colliding tasks flow around it.
 */
export function autoRebalanceSchedule(
  items: ScheduleItem[],
  options?: {
    anchorId?: string;
    gapMinutes?: number;
  }
): RebalanceResult {
  const gap = options?.gapMinutes ?? 5;
  const anchorId = options?.anchorId;

  const normalized = items.map((item) => {
    const start = timeToMinutes(item.time);
    const dur = getDurationMinutes(item);
    return {
      ...item,
      time: minutesToTime(start),
      endTime: minutesToTime(start + dur),
    };
  });

  // Sort chronologically; if two items start at the exact same minute, keep the anchor first,
  // then higher priority ('utama') first.
  const sorted = [...normalized].sort((a, b) => {
    const diff = timeToMinutes(a.time) - timeToMinutes(b.time);
    if (diff !== 0) return diff;
    if (anchorId && a.id === anchorId) return -1;
    if (anchorId && b.id === anchorId) return 1;
    if (a.priority !== b.priority) return a.priority === 'utama' ? -1 : 1;
    return a.id.localeCompare(b.id);
  });

  const changedIds = new Set<string>();
  let resolvedOverlapCount = 0;

  // Separate completed items (frozen) and active items (rebalanced)
  const activeIndices: number[] = [];
  sorted.forEach((item, idx) => {
    if (!item.completed) activeIndices.push(idx);
  });

  for (let k = 1; k < activeIndices.length; k++) {
    const prevIdx = activeIndices[k - 1];
    const currIdx = activeIndices[k];
    const prevItem = sorted[prevIdx];
    const currItem = sorted[currIdx];

    const prevStart = timeToMinutes(prevItem.time);
    const prevEnd = timeToMinutes(prevItem.endTime);
    const currStart = timeToMinutes(currItem.time);
    const currDur = getDurationMinutes(currItem);

    if (currStart < prevEnd) {
      resolvedOverlapCount += 1;

      // If current item is the user's anchor and prevItem is NOT anchor, push prevItem AFTER current if prevItem is lower priority or starts later
      if (anchorId && currItem.id === anchorId && prevItem.id !== anchorId && prevStart === currStart) {
        const prevDur = getDurationMinutes(prevItem);
        const newPrevStart = timeToMinutes(currItem.endTime) + gap;
        sorted[prevIdx] = {
          ...prevItem,
          time: minutesToTime(newPrevStart),
          endTime: minutesToTime(newPrevStart + prevDur),
        };
        changedIds.add(prevItem.id);
      } else {
        const newStart = prevEnd + gap;
        sorted[currIdx] = {
          ...currItem,
          time: minutesToTime(newStart),
          endTime: minutesToTime(newStart + currDur),
        };
        changedIds.add(currItem.id);
      }
    }
  }

  // Re-sort cleanly in case anchor swap reordered two items
  const finalSchedule = sorted.sort((a, b) => timeToMinutes(a.time) - timeToMinutes(b.time));

  return {
    schedule: finalSchedule,
    changedIds: Array.from(changedIds),
    shiftedCount: changedIds.size,
    resolvedOverlapCount,
  };
}

/**
 * Shifts a single activity by `deltaMinutes` (e.g. +15 or -15) and
 * automatically cascades subsequent overlapping activities.
 */
export function shiftActivityAndCascade(
  items: ScheduleItem[],
  targetId: string,
  deltaMinutes: number,
  gapMinutes = 5
): RebalanceResult {
  const updated = items.map((item) => {
    if (item.id !== targetId) return item;
    const start = Math.max(0, timeToMinutes(item.time) + deltaMinutes);
    const dur = getDurationMinutes(item);
    return {
      ...item,
      time: minutesToTime(start),
      endTime: minutesToTime(start + dur),
    };
  });

  const rebalanced = autoRebalanceSchedule(updated, { anchorId: targetId, gapMinutes });
  const changed = new Set(rebalanced.changedIds);
  changed.add(targetId);

  return {
    ...rebalanced,
    changedIds: Array.from(changed),
    shiftedCount: changed.size,
  };
}

/**
 * Shifts all uncompleted activities by `deltaMinutes` (e.g., "Woke up 15m late").
 */
export function shiftAllPendingActivities(
  items: ScheduleItem[],
  deltaMinutes: number
): RebalanceResult {
  const changedIds: string[] = [];
  const updated = items.map((item) => {
    if (item.completed) return item;
    const start = Math.max(0, timeToMinutes(item.time) + deltaMinutes);
    const dur = getDurationMinutes(item);
    changedIds.push(item.id);
    return {
      ...item,
      time: minutesToTime(start),
      endTime: minutesToTime(start + dur),
    };
  });

  const rebalanced = autoRebalanceSchedule(updated, { gapMinutes: 5 });
  const allChanged = new Set([...changedIds, ...rebalanced.changedIds]);
  return {
    ...rebalanced,
    changedIds: Array.from(allChanged),
    shiftedCount: allChanged.size,
  };
}

/**
 * Pulls up remaining uncompleted activities earlier by `savedMinutes` when
 * a task is deleted or finished early, keeping everything chronological and neat.
 */
export function compactScheduleAfterRemoval(
  items: ScheduleItem[],
  removedItem: ScheduleItem | null,
  gapMinutes = 5
): RebalanceResult {
  if (!removedItem || items.length === 0) {
    return { schedule: items, changedIds: [], shiftedCount: 0, resolvedOverlapCount: 0 };
  }

  const removedStart = timeToMinutes(removedItem.time);
  const removedEnd = timeToMinutes(removedItem.endTime);
  const removedDur = Math.max(10, removedEnd - removedStart);
  const changedIds: string[] = [];

  const sorted = [...items].sort((a, b) => timeToMinutes(a.time) - timeToMinutes(b.time));

  // Pull pending tasks that started closely after the removed task (within 30 min) earlier by its duration
  let cursorEnd = removedStart;
  const adjusted = sorted.map((item) => {
    if (item.completed) return item;
    const itemStart = timeToMinutes(item.time);
    const itemDur = getDurationMinutes(item);
    if (itemStart >= removedEnd && itemStart <= removedEnd + 30 && cursorEnd < itemStart) {
      const targetStart = Math.max(removedStart, itemStart - removedDur);
      const safeStart = Math.max(cursorEnd, targetStart);
      if (safeStart < itemStart) {
        changedIds.push(item.id);
        cursorEnd = safeStart + itemDur + gapMinutes;
        return {
          ...item,
          time: minutesToTime(safeStart),
          endTime: minutesToTime(safeStart + itemDur),
        };
      }
    }
    cursorEnd = Math.max(cursorEnd, timeToMinutes(item.endTime) + gapMinutes);
    return item;
  });

  const rebalanced = autoRebalanceSchedule(adjusted, { gapMinutes });
  const mergedChanged = new Set([...changedIds, ...rebalanced.changedIds]);
  return {
    ...rebalanced,
    changedIds: Array.from(mergedChanged),
    shiftedCount: mergedChanged.size,
  };
}

/**
 * Dynamically aligns a travel/departure block or shifts conflicting morning tasks
 * when the user's live traffic recommended departure time changes.
 */
export function alignScheduleWithDeparture(
  items: ScheduleItem[],
  recommendedDeparture: string,
  destination: string,
  travelMinutes: number,
  travelTitlePrefix: string
): RebalanceResult {
  const depStart = timeToMinutes(recommendedDeparture);
  const safeDur = Math.max(15, Math.min(180, travelMinutes || 25));
  const depEnd = depStart + safeDur;

  const existingTravelIdx = items.findIndex(
    (s) => s.category === 'perjalanan' || s.needsTravel || s.id === 'sch-auto-travel'
  );

  const travelItem: ScheduleItem =
    existingTravelIdx >= 0
      ? {
          ...items[existingTravelIdx],
          time: minutesToTime(depStart),
          endTime: minutesToTime(depEnd),
          title: destination ? `${travelTitlePrefix}: ${destination}` : items[existingTravelIdx].title,
          category: 'perjalanan',
          needsTravel: true,
        }
      : {
          id: 'sch-auto-travel',
          time: minutesToTime(depStart),
          endTime: minutesToTime(depEnd),
          title: destination ? `${travelTitlePrefix}: ${destination}` : travelTitlePrefix,
          category: 'perjalanan',
          priority: 'utama',
          energyRequired: 'rendah',
          completed: false,
          needsTravel: true,
        };

  const nextItems =
    existingTravelIdx >= 0
      ? items.map((s, idx) => (idx === existingTravelIdx ? travelItem : s))
      : [...items, travelItem];

  const rebalanced = autoRebalanceSchedule(nextItems, { anchorId: travelItem.id, gapMinutes: 5 });
  const changed = new Set(rebalanced.changedIds);
  changed.add(travelItem.id);
  return {
    ...rebalanced,
    changedIds: Array.from(changed),
    shiftedCount: changed.size,
  };
}

/**
 * Counts how many active schedule pairs currently overlap.
 */
export function countScheduleOverlaps(items: ScheduleItem[]): number {
  const active = items
    .filter((s) => !s.completed)
    .sort((a, b) => timeToMinutes(a.time) - timeToMinutes(b.time));
  let overlaps = 0;
  for (let i = 1; i < active.length; i++) {
    if (timeToMinutes(active[i].time) < timeToMinutes(active[i - 1].endTime)) {
      overlaps += 1;
    }
  }
  return overlaps;
}

/**
 * Quick local energy alignment when energy profile changes while auto-dynamic mode is active:
 * gently re-orders non-completed flexible tasks matching peak energy windows.
 */
export function alignScheduleByEnergyLocal(
  items: ScheduleItem[],
  energy: EnergyProfile
): RebalanceResult {
  if (items.length < 2) {
    return { schedule: items, changedIds: [], shiftedCount: 0, resolvedOverlapCount: 0 };
  }
  const active = items.filter((s) => !s.completed && s.category !== 'perjalanan');
  const locked = items.filter((s) => s.completed || s.category === 'perjalanan');
  if (active.length < 2) {
    return autoRebalanceSchedule(items);
  }

  const hasPeakWindow = Boolean(energy.peakStart && energy.peakEnd);
  const peakStartMins = hasPeakWindow ? timeToMinutes(energy.peakStart!) : -1;
  const peakEndMins = hasPeakWindow ? timeToMinutes(energy.peakEnd!) : -1;

  const slotScore = (hhmm: string): number => {
    const mins = timeToMinutes(hhmm);
    if (
      hasPeakWindow &&
      peakEndMins > peakStartMins &&
      mins >= peakStartMins &&
      mins < peakEndMins
    ) {
      return 4;
    }
    const level =
      mins < 12 * 60 ? energy.pagi : mins < 15 * 60 ? energy.tengahHari : energy.petang;
    return level === 'tinggi' ? 3 : level === 'sederhana' ? 2 : 1;
  };

  const taskScore = (item: ScheduleItem): number => {
    const e = item.energyRequired === 'tinggi' ? 3 : item.energyRequired === 'sederhana' ? 2 : 1;
    const p = item.priority === 'utama' ? 1.5 : 0;
    return e + p;
  };

  // Capture available start slots sorted by energy richness
  const originalStarts = [...active]
    .sort((a, b) => timeToMinutes(a.time) - timeToMinutes(b.time))
    .map((s) => s.time);

  const rankedSlots = [...originalStarts].sort((a, b) => slotScore(b) - slotScore(a));
  const rankedTasks = [...active].sort((a, b) => taskScore(b) - taskScore(a));

  const changedIds: string[] = [];
  const reassigned = rankedTasks.map((task, idx) => {
    const targetStart = rankedSlots[idx] || task.time;
    const dur = getDurationMinutes(task);
    if (targetStart !== task.time) {
      changedIds.push(task.id);
    }
    return {
      ...task,
      time: targetStart,
      endTime: minutesToTime(timeToMinutes(targetStart) + dur),
    };
  });

  const rebalanced = autoRebalanceSchedule([...locked, ...reassigned], { gapMinutes: 5 });
  const merged = new Set([...changedIds, ...rebalanced.changedIds]);
  return {
    ...rebalanced,
    changedIds: Array.from(merged),
    shiftedCount: merged.size,
  };
}
