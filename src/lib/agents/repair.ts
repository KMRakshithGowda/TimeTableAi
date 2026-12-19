import {
  Batch,
  Course,
  DAYS,
  DayOfWeek,
  Faculty,
  ParsedConstraint,
  Room,
  ScheduleSlot,
  TIME_SLOTS,
} from '../types';
import { isSlotAllowedByConstraints } from './solver';

const DAY_MAP: Record<string, DayOfWeek> = {
  mon: 'Mon',
  monday: 'Mon',
  tue: 'Tue',
  tuesday: 'Tue',
  wed: 'Wed',
  wednesday: 'Wed',
  thu: 'Thu',
  thursday: 'Thu',
  fri: 'Fri',
  friday: 'Fri',
  sat: 'Sat',
  saturday: 'Sat',
};

/**
 * Agent 6: Repair & Re-planning Agent
 * Minimally perturbs the current timetable when a faculty member is on leave
 * or a room goes under maintenance.
 */
export function repairTimetable(params: {
  command: string;
  currentTimetable: ScheduleSlot[];
  courses: Course[];
  faculty: Faculty[];
  rooms: Room[];
  batches: Batch[];
  constraints: ParsedConstraint[];
}): { timetable: ScheduleSlot[]; repairedCount: number; summary: string } {
  const { command, currentTimetable, courses, faculty, rooms, batches, constraints } = params;
  const lower = command.toLowerCase();

  // Identify affected day (if mentioned)
  let targetDay: DayOfWeek | undefined;
  for (const [k, v] of Object.entries(DAY_MAP)) {
    if (new RegExp(`\\b${k}\\b`, 'i').test(lower)) {
      targetDay = v;
      break;
    }
  }

  // Identify affected faculty
  const affectedFaculty = faculty.find((f) => {
    const tokens = f.name
      .toLowerCase()
      .replace(/\./g, '')
      .split(/\s+/)
      .filter((t) => t.length > 2 && !['dr', 'prof', 'sir', 'all'].includes(t));
    return tokens.some((t) => lower.includes(t));
  });

  // Identify affected room
  const affectedRoom = rooms.find((r) => lower.includes(r.name.toLowerCase()));

  // Partition into unaffected (kept) vs disrupted slots
  const kept: ScheduleSlot[] = [];
  const disrupted: ScheduleSlot[] = [];

  for (const slot of currentTimetable) {
    const facultyHit =
      affectedFaculty &&
      slot.facultyId === affectedFaculty.id &&
      (!targetDay || slot.day === targetDay);
    const roomHit =
      affectedRoom &&
      slot.roomId === affectedRoom.id &&
      (!targetDay || slot.day === targetDay);

    if ((facultyHit || roomHit) && !slot.locked) {
      disrupted.push(slot);
    } else {
      kept.push(slot);
    }
  }

  if (disrupted.length === 0) {
    return {
      timetable: currentTimetable,
      repairedCount: 0,
      summary: 'No conflicting slots needed repair for that request.',
    };
  }

  let repairedCount = 0;

  for (const slot of disrupted) {
    const course = courses.find((c) => c.id === slot.courseId);
    if (!course) continue;
    const batch = batches.find((b) => b.id === slot.batchId);
    const batchSize = batch?.size ?? 50;

    const candidateRooms = rooms.filter(
      (r) =>
        r.id !== affectedRoom?.id &&
        r.isLab === course.isLab &&
        (course.isLab || r.capacity >= batchSize)
    );

    let placed = false;
    for (const day of DAYS) {
      if (affectedFaculty && targetDay && day === targetDay) continue;

      for (const time of TIME_SLOTS) {
        if (!isSlotAllowedByConstraints(course, day, time, constraints)) continue;

        const batchBusy = kept.some(
          (s) => s.batchId === slot.batchId && s.day === day && s.time === time
        );
        const facultyBusy = kept.some(
          (s) => s.facultyId === slot.facultyId && s.day === day && s.time === time
        );
        if (batchBusy || facultyBusy) continue;

        const freeRoom = candidateRooms.find(
          (r) => !kept.some((s) => s.roomId === r.id && s.day === day && s.time === time)
        );
        if (!freeRoom) continue;

        kept.push({
          ...slot,
          day,
          time,
          roomId: freeRoom.id,
        });
        repairedCount++;
        placed = true;
        break;
      }
      if (placed) break;
    }

    // If batch has 0 empty slots (full 30/30 timetable), swap with a compatible slot on another day
    if (!placed) {
      const swapIdx = kept.findIndex((other) => {
        if (other.locked || other.batchId !== slot.batchId) return false;
        if (affectedFaculty && targetDay && other.day === targetDay) return false;
        if (affectedFaculty && other.facultyId === affectedFaculty.id) return false;
        if (affectedRoom && other.roomId === affectedRoom.id) return false;
        const otherCourse = courses.find((c) => c.id === other.courseId);
        if (!otherCourse) return false;
        return (
          isSlotAllowedByConstraints(course, other.day, other.time, constraints) &&
          isSlotAllowedByConstraints(otherCourse, slot.day, slot.time, constraints)
        );
      });

      if (swapIdx !== -1) {
        const other = kept[swapIdx];
        kept[swapIdx] = { ...other, day: slot.day, time: slot.time };
        kept.push({ ...slot, day: other.day, time: other.time });
        repairedCount++;
      } else {
        kept.push(slot);
      }
    }
  }

  const reason = affectedFaculty
    ? `${affectedFaculty.name}${targetDay ? ` on ${targetDay}` : ''}`
    : affectedRoom
      ? `Room ${affectedRoom.name}`
      : 'disruption';

  return {
    timetable: kept,
    repairedCount,
    summary: `Repaired ${repairedCount} slot(s) for ${reason} with minimal schedule disruption.`,
  };
}
