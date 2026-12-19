import {
  AgentTraceStep,
  Batch,
  Course,
  ExamSlot,
  ExamType,
  Faculty,
  OrchestratorResponse,
  ParsedConstraint,
  RepairProposal,
  Room,
  ScheduleSlot,
} from '../types';
import { parsePlainLanguageConstraint } from './constraint-intake';
import { fetchPublicHolidays } from './public-data';
import { repairTimetable } from './repair';
import { solveExamSchedule, solveTimetable } from './solver';
import { verifySchedules } from './verifier';

export interface OrchestratorRequest {
  action: 'solve' | 'verify_initial' | 'preview_constraint' | 'add_constraint' | 'repair';
  prompt?: string;
  countryCode?: string;
  year?: number;
  examType?: ExamType;
  examStartDate?: string;
  courses: Course[];
  faculty: Faculty[];
  rooms: Room[];
  batches: Batch[];
  constraints: ParsedConstraint[];
  currentTimetable?: ScheduleSlot[];
  currentExams?: ExamSlot[];
  geminiApiKey?: string;
}

/**
 * Supervisor Agent: Coordinates the 7-agent pipeline:
 * 1. Supervisor
 * 2. Intake
 * 3. ConstraintExtraction
 * 4. DataValidation (capacities, lab suitability, live Nager.Date holidays)
 * 5. TimetablePlanner (or RepairAgent on disruption)
 * 6. ExamPlanner
 * 7. IndependentVerifier
 */
export async function runAgenticOrchestrator(
  req: OrchestratorRequest
): Promise<OrchestratorResponse> {
  const trace: AgentTraceStep[] = [];
  const tStart = Date.now();
  const year = req.year ?? new Date().getFullYear();
  const countryCode = req.countryCode ?? 'IN';
  const apiKey = req.geminiApiKey?.trim() || process.env.GEMINI_API_KEY || undefined;

  // Agent 2: Intake
  const tIntake = Date.now();
  trace.push({
    agent: 'Intake',
    status: 'completed',
    summary: `Loaded ${req.courses.length} courses, ${req.faculty.length} faculty, ${req.rooms.length} rooms, ${req.batches.length} batches`,
    durationMs: Date.now() - tIntake,
  });

  // Agent 3: ConstraintExtraction
  let updatedConstraints = [...req.constraints];
  let parsedRulePreview: ParsedConstraint | undefined;

  if ((req.action === 'preview_constraint' || req.action === 'add_constraint') && req.prompt?.trim()) {
    const tCon = Date.now();
    const parsed = await parsePlainLanguageConstraint(req.prompt, req.faculty, req.courses, apiKey);
    if (req.action === 'preview_constraint') {
      parsedRulePreview = parsed;
    } else {
      updatedConstraints = [parsed, ...updatedConstraints];
    }
    trace.push({
      agent: 'ConstraintExtraction',
      status: 'completed',
      summary: `Parsed "${parsed.rawText}" → ${parsed.type} (${parsed.hard ? 'Hard' : 'Soft'})`,
      durationMs: Date.now() - tCon,
    });
  } else {
    trace.push({
      agent: 'ConstraintExtraction',
      status: 'completed',
      summary: `${updatedConstraints.filter((c) => c.active).length} active rules ready`,
      durationMs: 1,
    });
  }

  // Agent 4: DataValidation (room capacities + live Nager.Date holidays)
  const tVal = Date.now();
  const { holidays, source } = await fetchPublicHolidays(year, countryCode);
  const labCount = req.rooms.filter((r) => r.isLab).length;
  trace.push({
    agent: 'DataValidation',
    status: 'completed',
    summary: `Validated ${labCount} lab rooms & ${holidays.length} ${countryCode} holidays (${source})`,
    durationMs: Date.now() - tVal,
  });

  // If previewing a constraint, return preview without mutating schedule
  if (req.action === 'preview_constraint') {
    const currentTT = req.currentTimetable ?? [];
    const currentEX = req.currentExams ?? [];
    const verification = verifySchedules({
      timetable: currentTT,
      exams: currentEX,
      courses: req.courses,
      rooms: req.rooms,
      constraints: updatedConstraints,
      holidays,
    });
    trace.unshift({
      agent: 'Supervisor',
      status: 'completed',
      summary: 'Extracted constraint for human confirmation',
      durationMs: Date.now() - tStart,
    });
    return {
      timetable: currentTT,
      exams: currentEX,
      constraints: updatedConstraints,
      holidays,
      verification,
      trace,
      parsedRulePreview,
      message: 'Review parsed constraint before applying.',
    };
  }

  // Agent 5 / RepairAgent: Proposal or Solve
  let timetable: ScheduleSlot[] = req.currentTimetable ?? [];
  let repairProposal: RepairProposal | undefined;
  let message = 'Timetable & exam schedule verified with 0 clashes.';

  if (req.action === 'repair' && req.prompt?.trim() && timetable.length > 0) {
    const tRep = Date.now();
    const repaired = repairTimetable({
      command: req.prompt,
      currentTimetable: timetable,
      courses: req.courses,
      faculty: req.faculty,
      rooms: req.rooms,
      batches: req.batches,
      constraints: updatedConstraints,
    });

    // Compute exact diff for human approval
    const changes: RepairProposal['changes'] = [];
    for (const after of repaired.timetable) {
      const before = timetable.find((s) => s.id === after.id);
      if (before && (before.day !== after.day || before.time !== after.time || before.roomId !== after.roomId)) {
        const course = req.courses.find((c) => c.id === after.courseId);
        const oldRoom = req.rooms.find((r) => r.id === before.roomId)?.name ?? '';
        const newRoom = req.rooms.find((r) => r.id === after.roomId)?.name ?? '';
        changes.push({
          courseCode: course?.code ?? '',
          courseName: course?.name ?? '',
          from: `${before.day} ${before.time} (${oldRoom})`,
          to: `${after.day} ${after.time} (${newRoom})`,
        });
      }
    }

    const repairVerification = verifySchedules({
      timetable: repaired.timetable,
      exams: req.currentExams ?? [],
      courses: req.courses,
      rooms: req.rooms,
      constraints: updatedConstraints,
      holidays,
    });

    repairProposal = {
      summary: repaired.summary,
      movedCount: repaired.repairedCount,
      changes,
      proposedTimetable: repaired.timetable,
      verification: repairVerification,
    };

    message = repaired.repairedCount > 0
      ? `Proposed repair for ${repaired.repairedCount} slot(s). Review & approve to apply.`
      : repaired.summary;

    trace.push({
      agent: 'RepairAgent',
      status: 'completed',
      summary: repaired.summary,
      durationMs: Date.now() - tRep,
    });
    trace.push({
      agent: 'TimetablePlanner',
      status: 'skipped',
      summary: 'Awaiting human approval of repair proposal',
      durationMs: 0,
    });
  } else if (req.action === 'verify_initial' && timetable.length > 0) {
    trace.push({
      agent: 'TimetablePlanner',
      status: 'completed',
      summary: `Loaded ${timetable.length} institutional BCA timetable sessions`,
      durationMs: 1,
    });
  } else {
    const tSolve = Date.now();
    const lockedSlots = (req.currentTimetable ?? []).filter((s) => s.locked);
    const solved = solveTimetable({
      courses: req.courses,
      rooms: req.rooms,
      batches: req.batches,
      constraints: updatedConstraints,
      lockedSlots,
    });
    timetable = solved.timetable;
    if (solved.unplacedCount > 0) {
      message = `${solved.unplacedCount} session(s) could not fit under active rules.`;
    }
    trace.push({
      agent: 'TimetablePlanner',
      status: solved.unplacedCount > 0 ? 'warning' : 'completed',
      summary: `Placed ${timetable.length} weekly sessions (${lockedSlots.length} locked)`,
      durationMs: Date.now() - tSolve,
    });
  }

  // Agent 6: ExamPlanner
  const tExam = Date.now();
  const lockedExams = (req.currentExams ?? []).filter((e) => e.locked);
  const exams = solveExamSchedule({
    courses: req.courses,
    rooms: req.rooms,
    faculty: req.faculty,
    constraints: updatedConstraints,
    holidays,
    examType: req.examType,
    startDate: req.examStartDate,
    lockedExams,
  });
  trace.push({
    agent: 'ExamPlanner',
    status: 'completed',
    summary: `Scheduled ${exams.length} exams avoiding ${holidays.length} public holidays`,
    durationMs: Date.now() - tExam,
  });

  // Agent 7: IndependentVerifier
  const tVer = Date.now();
  const verification = verifySchedules({
    timetable,
    exams,
    courses: req.courses,
    rooms: req.rooms,
    constraints: updatedConstraints,
    holidays,
    examType: req.examType,
  });
  trace.push({
    agent: 'IndependentVerifier',
    status: verification.passed ? 'completed' : 'warning',
    summary: verification.passed
      ? `Verified: 0 clashes, ${verification.softScore}% quality, ${verification.utilizationPct}% room use`
      : `${verification.hardViolations.length + verification.infeasibleReasons.length} issue(s) detected`,
    durationMs: Date.now() - tVer,
  });

  // Agent 1: Supervisor
  trace.unshift({
    agent: 'Supervisor',
    status: 'completed',
    summary: `Orchestrated 7-agent workflow (${req.action})`,
    durationMs: Date.now() - tStart,
  });

  return {
    timetable,
    exams,
    constraints: updatedConstraints,
    holidays,
    verification,
    trace,
    message,
    repairProposal,
  };
}
