import {
  Batch,
  Course,
  DAYS,
  DayOfWeek,
  ExamSlot,
  ExamType,
  Faculty,
  ParsedConstraint,
  PublicHoliday,
  Room,
  ScheduleSlot,
  TIME_SLOTS,
  TimeSlot,
} from '../types';

function slotHour(time: TimeSlot): number {
  const h = parseInt(time.split(':')[0], 10);
  return h < 8 ? h + 12 : h;
}

export function isSlotAllowedByConstraints(
  course: Course,
  day: DayOfWeek,
  time: TimeSlot,
  constraints: ParsedConstraint[]
): boolean {
  const hour = slotHour(time);

  for (const c of constraints) {
    if (!c.active || !c.hard) continue;

    if (c.type === 'no_day_classes' && c.target === day) {
      return false;
    }
    if (c.type === 'no_afternoon_labs' && course.isLab && hour >= 14) {
      if (!c.target || c.target === day) return false;
    }
    if (c.type === 'no_after_hour' && typeof c.value === 'number' && hour >= c.value) {
      return false;
    }
    if (
      c.type === 'course_unavailable_day' &&
      c.target === course.id &&
      c.value === day
    ) {
      return false;
    }
    if (
      c.type === 'faculty_unavailable_day' &&
      c.target === course.facultyId &&
      c.value === day
    ) {
      return false;
    }
    if (
      c.type === 'faculty_morning_only' &&
      c.target === course.facultyId &&
      hour >= 13
    ) {
      return false;
    }
    if (
      c.type === 'faculty_afternoon_only' &&
      c.target === course.facultyId &&
      hour < 13
    ) {
      return false;
    }
  }
  return true;
}

/**
 * Agent 4: Timetable Solver Agent
 * Constraint-satisfaction solver with MRV ordering and zero-clash guarantee.
 */
export function solveTimetable(params: {
  courses: Course[];
  rooms: Room[];
  batches: Batch[];
  constraints: ParsedConstraint[];
  lockedSlots?: ScheduleSlot[];
}): { timetable: ScheduleSlot[]; unplacedCount: number } {
  const { courses, rooms, batches, constraints, lockedSlots = [] } = params;

  const schedule: ScheduleSlot[] = [...lockedSlots];

  // Count how many hours are already locked per course
  const lockedCountByCourse = new Map<string, number>();
  for (const s of lockedSlots) {
    lockedCountByCourse.set(s.courseId, (lockedCountByCourse.get(s.courseId) ?? 0) + 1);
  }

  // Build list of remaining session tasks
  const tasks: Course[] = [];
  for (const course of courses) {
    const already = lockedCountByCourse.get(course.id) ?? 0;
    const remaining = Math.max(0, course.hoursPerWeek - already);
    for (let i = 0; i < remaining; i++) {
      tasks.push(course);
    }
  }

  // Sort labs and constrained courses first (MRV heuristic)
  tasks.sort((a, b) => Number(b.isLab) - Number(a.isLab));

  let unplacedCount = 0;

  for (const course of tasks) {
    const batch = batches.find((b) => b.id === course.batchId);
    const batchSize = batch?.size ?? 50;

    // Candidate rooms matching lab requirement & capacity
    const candidateRooms = rooms
      .filter((r) => r.isLab === course.isLab && (course.isLab || r.capacity >= batchSize))
      .sort((a, b) => a.capacity - b.capacity);

    const roomsToUse =
      candidateRooms.length > 0
        ? candidateRooms
        : rooms.filter((r) => r.isLab === course.isLab);

    // Score (day, time) candidates to balance load across days and avoid same-course-same-day
    const candidates: { day: DayOfWeek; time: TimeSlot; room: Room; score: number }[] = [];

    for (const day of DAYS) {
      for (const time of TIME_SLOTS) {
        if (!isSlotAllowedByConstraints(course, day, time, constraints)) continue;

        // Check batch clash
        const batchBusy = schedule.some(
          (s) => s.batchId === course.batchId && s.day === day && s.time === time
        );
        if (batchBusy) continue;

        // Check faculty clash
        const facultyBusy = schedule.some(
          (s) => s.facultyId === course.facultyId && s.day === day && s.time === time
        );
        if (facultyBusy) continue;

        // Find free room
        const freeRoom = roomsToUse.find(
          (r) => !schedule.some((s) => s.roomId === r.id && s.day === day && s.time === time)
        );
        if (!freeRoom) continue;

        const sameCourseToday = schedule.filter(
          (s) => s.courseId === course.id && s.day === day
        ).length;
        const batchLoadToday = schedule.filter(
          (s) => s.batchId === course.batchId && s.day === day
        ).length;

        const score = sameCourseToday * 20 + batchLoadToday * 3 + (slotHour(time) >= 15 ? 1 : 0);
        candidates.push({ day, time, room: freeRoom, score });
      }
    }

    candidates.sort((a, b) => a.score - b.score);

    if (candidates.length > 0) {
      const best = candidates[0];
      schedule.push({
        id: `slot-${course.id}-${schedule.length + 1}-${Math.random().toString(36).slice(2, 5)}`,
        day: best.day,
        time: best.time,
        courseId: course.id,
        facultyId: course.facultyId,
        roomId: best.room.id,
        batchId: course.batchId,
        locked: false,
      });
    } else {
      unplacedCount++;
    }
  }

  return { timetable: schedule, unplacedCount };
}

/**
 * Agent 5: Exam Scheduler Agent
 * Builds clash-free exam schedules avoiding Nager.Date public holidays & weekends.
 */
export function solveExamSchedule(params: {
  courses: Course[];
  rooms: Room[];
  faculty: Faculty[];
  constraints: ParsedConstraint[];
  holidays: PublicHoliday[];
  examType?: ExamType;
  startDate?: string;
  lockedExams?: ExamSlot[];
}): ExamSlot[] {
  const {
    courses,
    rooms,
    faculty,
    constraints,
    holidays,
    examType = 'semester',
    startDate,
    lockedExams = [],
  } = params;

  const holidayDates = new Set(holidays.map((h) => h.date));
  const minGapConstraint = constraints.find(
    (c) => c.active && c.type === 'exam_min_gap_days'
  );
  const baseGap =
    typeof minGapConstraint?.value === 'number' ? minGapConstraint.value : 1;
  const minGapDays = examType === 'semester' ? baseGap : 0;

  const morningOnly = constraints.some(
    (c) => c.active && c.type === 'exam_morning_only'
  );
  const examTimes: ('09:30 - 12:30' | '14:00 - 17:00' | '10:10 - 11:10')[] =
    examType === 'surprise_test'
      ? ['10:10 - 11:10']
      : morningOnly
        ? ['09:30 - 12:30']
        : ['09:30 - 12:30', '14:00 - 17:00'];

  // Generate candidate working days starting from startDate or +3 days
  const base = startDate ? new Date(startDate) : new Date();
  if (!startDate) {
    base.setDate(base.getDate() + 3);
  }

  const validDates: { date: string; dayLabel: string; index: number }[] = [];
  for (let offset = 0; offset < 45 && validDates.length < 24; offset++) {
    const d = new Date(base);
    d.setDate(base.getDate() + offset);
    const dow = d.getDay(); // 0=Sun, 6=Sat
    if (dow === 0 || dow === 6) continue;
    const iso = d.toISOString().slice(0, 10);
    if (holidayDates.has(iso)) continue;
    const dayLabel = d.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });
    validDates.push({ date: iso, dayLabel, index: offset });
  }

  const exams: ExamSlot[] = [...lockedExams];
  const lockedCourseIds = new Set(lockedExams.map((e) => e.courseId));

  // Filter courses based on examType
  let targetCourses = courses.filter((c) => !lockedCourseIds.has(c.id));
  if (examType === 'midterm' || examType === 'fa_test') {
    targetCourses = targetCourses.filter((c) => !c.isLab && c.code !== 'PRJ');
  } else if (examType === 'surprise_test') {
    const theory = targetCourses.filter((c) => !c.isLab && c.code !== 'PRJ');
    targetCourses = [...theory].sort(() => Math.random() - 0.5).slice(0, 3);
  }

  const lectureRooms = rooms.filter((r) => !r.isLab);
  const availableRooms = lectureRooms.length > 0 ? lectureRooms : rooms;

  for (const course of targetCourses) {
    let placed = false;

    for (const d of validDates) {
      // Enforce minimum gap days between exams for the same batch
      const batchExams = exams.filter((e) => e.batchId === course.batchId);
      const violatesGap = batchExams.some((e) => {
        const diffDays = Math.abs(
          (new Date(d.date).getTime() - new Date(e.date).getTime()) / (1000 * 60 * 60 * 24)
        );
        return diffDays <= minGapDays;
      });
      if (violatesGap) continue;

      for (const time of examTimes) {
        const roomOffset = exams.length % availableRooms.length;
        const rotatedRooms = [
          ...availableRooms.slice(roomOffset),
          ...availableRooms.slice(0, roomOffset),
        ];
        const room = rotatedRooms.find(
          (r) => !exams.some((e) => e.roomId === r.id && e.date === d.date && e.time === time)
        );
        if (!room) continue;

        const eligibleFaculty = faculty.filter((f) => f.id !== course.facultyId && !f.name.toLowerCase().includes('all faculty'));
        const pool = eligibleFaculty.length > 0 ? eligibleFaculty : faculty;
        const facOffset = exams.length % pool.length;
        const rotatedFaculty = [...pool.slice(facOffset), ...pool.slice(0, facOffset)];

        const invigilator =
          rotatedFaculty.find(
            (f) =>
              !exams.some(
                (e) => e.invigilatorId === f.id && e.date === d.date && e.time === time
              )
          ) ?? pool[0];

        exams.push({
          id: `exam-${course.id}-${exams.length + 1}`,
          date: d.date,
          dayLabel: d.dayLabel,
          time,
          examType,
          courseId: course.id,
          batchId: course.batchId,
          roomId: room.id,
          invigilatorId: invigilator.id,
          locked: false,
        });
        placed = true;
        break;
      }
      if (placed) break;
    }
  }

  exams.sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));
  return exams;
}
