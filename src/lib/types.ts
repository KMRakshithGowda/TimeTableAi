export type DayOfWeek = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat';

export const DAYS: DayOfWeek[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const TIME_SLOTS = [
  '09:00 – 10:00',
  '10:10 – 11:10',
  '11:20 – 12:20',
  '02:00 – 03:00',
  '03:10 – 04:00',
] as const;

export type TimeSlot = (typeof TIME_SLOTS)[number];

export interface Course {
  id: string;
  code: string;
  name: string;
  facultyId: string;
  batchId: string;
  hoursPerWeek: number;
  isLab: boolean;
  color: string;
}

export interface Faculty {
  id: string;
  name: string;
  department: string;
}

export interface Room {
  id: string;
  name: string;
  capacity: number;
  isLab: boolean;
}

export interface Batch {
  id: string;
  name: string;
  size: number;
}

export type ConstraintType =
  | 'faculty_unavailable_day'
  | 'faculty_morning_only'
  | 'faculty_afternoon_only'
  | 'course_unavailable_day'
  | 'no_day_classes'
  | 'no_afternoon_labs'
  | 'no_after_hour'
  | 'exam_min_gap_days'
  | 'exam_morning_only'
  | 'custom_soft';

export interface ParsedConstraint {
  id: string;
  rawText: string;
  type: ConstraintType;
  target?: string; // e.g. facultyId, day, or hour
  value?: number | string;
  hard: boolean;
  active: boolean;
}

export interface ScheduleSlot {
  id: string;
  day: DayOfWeek;
  time: TimeSlot;
  courseId: string;
  facultyId: string;
  roomId: string;
  batchId: string;
  locked?: boolean;
}

export type ExamType = 'semester' | 'midterm' | 'fa_test' | 'surprise_test';

export interface ExamSlot {
  id: string;
  date: string; // YYYY-MM-DD
  dayLabel: string;
  time: '09:30 - 12:30' | '14:00 - 17:00' | '10:10 - 11:10';
  examType: ExamType;
  courseId: string;
  batchId: string;
  roomId: string;
  invigilatorId: string;
  locked?: boolean;
}

export interface PublicHoliday {
  date: string;
  localName: string;
  name: string;
  countryCode: string;
}

export interface UniversityResult {
  name: string;
  country: string;
  domains: string[];
  web_pages: string[];
}

export type AgentName =
  | 'Supervisor'
  | 'Intake'
  | 'ConstraintExtraction'
  | 'DataValidation'
  | 'TimetablePlanner'
  | 'ExamPlanner'
  | 'RepairAgent'
  | 'IndependentVerifier';

export interface AgentTraceStep {
  agent: AgentName;
  status: 'completed' | 'skipped' | 'warning';
  summary: string;
  durationMs: number;
}

export interface VerificationReport {
  clashes: number;
  hardViolations: string[];
  softScore: number; // 0-100
  utilizationPct: number; // 0-100
  holidayConflicts: number;
  infeasibleReasons: string[];
  passed: boolean;
}

export interface RepairProposal {
  summary: string;
  movedCount: number;
  changes: {
    courseCode: string;
    courseName: string;
    from: string;
    to: string;
  }[];
  proposedTimetable: ScheduleSlot[];
  verification: VerificationReport;
}

export interface OrchestratorResponse {
  timetable: ScheduleSlot[];
  exams: ExamSlot[];
  constraints: ParsedConstraint[];
  holidays: PublicHoliday[];
  verification: VerificationReport;
  trace: AgentTraceStep[];
  message: string;
  parsedRulePreview?: ParsedConstraint;
  repairProposal?: RepairProposal;
}
