import {
  Course,
  DAYS,
  ExamSlot,
  ExamType,
  ParsedConstraint,
  PublicHoliday,
  Room,
  ScheduleSlot,
  TIME_SLOTS,
  VerificationReport,
} from '../types';
import { isSlotAllowedByConstraints } from './solver';

/**
 * Independent Verifier Agent
 * Audits zero clashes, constraint satisfaction, holiday compliance,
 * infeasibility diagnostics, and real utilization/quality metrics.
 */
export function verifySchedules(params: {
  timetable: ScheduleSlot[];
  exams: ExamSlot[];
  courses: Course[];
  rooms: Room[];
  constraints: ParsedConstraint[];
  holidays: PublicHoliday[];
  examType?: ExamType;
}): VerificationReport {
  const { timetable, exams, courses, rooms, constraints, holidays, examType = 'semester' } = params;

  let clashes = 0;
  const hardViolations: string[] = [];
  const infeasibleReasons: string[] = [];

  // 1. Check class timetable clashes (faculty, room, batch)
  for (let i = 0; i < timetable.length; i++) {
    const a = timetable[i];
    const course = courses.find((c) => c.id === a.courseId);
    const room = rooms.find((r) => r.id === a.roomId);

    if (course && room && course.isLab && !room.isLab) {
      hardViolations.push(`Lab ${course.code} assigned to non-lab room ${room.name}`);
    }

    if (course && !isSlotAllowedByConstraints(course, a.day, a.time, constraints)) {
      hardViolations.push(`${course.code} on ${a.day} ${a.time} violates active constraint`);
    }

    for (let j = i + 1; j < timetable.length; j++) {
      const b = timetable[j];
      if (a.day !== b.day || a.time !== b.time) continue;

      if (a.facultyId === b.facultyId) {
        clashes++;
        hardViolations.push(`Faculty clash on ${a.day} ${a.time}`);
      }
      if (a.roomId === b.roomId) {
        clashes++;
        hardViolations.push(`Room clash on ${a.day} ${a.time}`);
      }
      if (a.batchId === b.batchId) {
        clashes++;
        hardViolations.push(`Batch clash on ${a.day} ${a.time}`);
      }
    }
  }

  // 2. Check completeness (unplaced hours = infeasibility under current rules)
  for (const course of courses) {
    const placed = timetable.filter((s) => s.courseId === course.id).length;
    if (placed < course.hoursPerWeek) {
      infeasibleReasons.push(
        `${course.code} (${course.name}): placed ${placed}/${course.hoursPerWeek} hrs`
      );
    }
    if (examType === 'semester') {
      const hasExam = exams.some((e) => e.courseId === course.id);
      if (!hasExam) {
        infeasibleReasons.push(`Exam for ${course.code} could not fit within window`);
      }
    }
  }

  // 3. Check exam clashes and holiday conflicts
  const holidayDates = new Set(holidays.map((h) => h.date));
  let holidayConflicts = 0;

  for (let i = 0; i < exams.length; i++) {
    const a = exams[i];
    if (holidayDates.has(a.date)) {
      holidayConflicts++;
      hardViolations.push(`Exam on ${a.date} conflicts with public holiday`);
    }
    for (let j = i + 1; j < exams.length; j++) {
      const b = exams[j];
      if (a.date === b.date && a.time === b.time) {
        if (a.roomId === b.roomId || a.invigilatorId === b.invigilatorId || a.batchId === b.batchId) {
          clashes++;
          hardViolations.push(`Exam clash on ${a.date} ${a.time}`);
        }
      }
    }
  }

  // 4. Soft score: penalize >1 session of same course on same day or unplaced hours
  let sameDayRepeats = 0;
  const courseDayCounts = new Map<string, number>();
  for (const s of timetable) {
    const key = `${s.courseId}-${s.day}`;
    const count = (courseDayCounts.get(key) ?? 0) + 1;
    courseDayCounts.set(key, count);
    if (count > 1) sameDayRepeats++;
  }
  const softScore = Math.max(
    0,
    100 - sameDayRepeats * 8 - hardViolations.length * 10 - infeasibleReasons.length * 12
  );

  // 5. Room utilization %
  const totalRoomSlots = Math.max(1, rooms.length * (DAYS.length - 1) * TIME_SLOTS.length);
  const utilizationPct = Math.min(100, Math.round((timetable.length / totalRoomSlots) * 100));

  return {
    clashes,
    hardViolations,
    softScore,
    utilizationPct,
    holidayConflicts,
    infeasibleReasons,
    passed:
      clashes === 0 &&
      holidayConflicts === 0 &&
      hardViolations.length === 0 &&
      infeasibleReasons.length === 0,
  };
}
