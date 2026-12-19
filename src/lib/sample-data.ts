import { Batch, Course, Faculty, ParsedConstraint, Room, ScheduleSlot } from './types';

export const SAMPLE_FACULTY: Faculty[] = [
  { id: 'f1', name: 'Anirudh Sir', department: 'Computer Applications' },
  { id: 'f2', name: 'Udaya Joysa Sir', department: 'Computer Applications' },
  { id: 'f3', name: 'Manjunatha Sir', department: 'Computer Applications' },
  { id: 'f4', name: 'Ashith Sir', department: 'Computer Applications' },
  { id: 'f5', name: 'Mylara Reddy Sir', department: 'Computer Applications' },
  { id: 'f6', name: 'All Faculty', department: 'Computer Applications' },
];

export const SAMPLE_ROOMS: Room[] = [
  { id: 'r1', name: 'LH-201', capacity: 70, isLab: false },
  { id: 'r2', name: 'LH-202', capacity: 70, isLab: false },
  { id: 'r3', name: 'LH-203', capacity: 70, isLab: false },
  { id: 'r4', name: 'LH-204', capacity: 70, isLab: false },
  { id: 'r5', name: 'Seminar Hall', capacity: 120, isLab: false },
  { id: 'r6', name: 'AI-Lab-1', capacity: 45, isLab: true },
  { id: 'r7', name: 'Cloud-Lab', capacity: 45, isLab: true },
  { id: 'r8', name: 'Cyber-Lab', capacity: 45, isLab: true },
  { id: 'r9', name: 'DS-Lab-2', capacity: 45, isLab: true },
  { id: 'r10', name: 'Forensics-Lab', capacity: 45, isLab: true },
];

export const SAMPLE_BATCHES: Batch[] = [
  { id: 'b1', name: 'BCA-Sem5', size: 60 },
];

export const SAMPLE_COURSES: Course[] = [
  {
    id: 'c1',
    code: 'BCA501',
    name: 'Gen AI (Theory)',
    facultyId: 'f1',
    batchId: 'b1',
    hoursPerWeek: 2,
    isLab: false,
    color: 'indigo',
  },
  {
    id: 'c1l',
    code: 'BCA501L',
    name: 'Gen AI (Lab)',
    facultyId: 'f1',
    batchId: 'b1',
    hoursPerWeek: 3,
    isLab: true,
    color: 'indigo',
  },
  {
    id: 'c2',
    code: 'BCA502',
    name: 'Cloud Computing',
    facultyId: 'f2',
    batchId: 'b1',
    hoursPerWeek: 4,
    isLab: false,
    color: 'sky',
  },
  {
    id: 'c2l',
    code: 'BCA502L',
    name: 'Cloud Computing Lab',
    facultyId: 'f2',
    batchId: 'b1',
    hoursPerWeek: 2,
    isLab: true,
    color: 'sky',
  },
  {
    id: 'c3',
    code: 'BCA503',
    name: 'Data Ethics & Privacy',
    facultyId: 'f3',
    batchId: 'b1',
    hoursPerWeek: 3,
    isLab: false,
    color: 'emerald',
  },
  {
    id: 'c4',
    code: 'BCA504',
    name: 'Data Visualization (Th.)',
    facultyId: 'f4',
    batchId: 'b1',
    hoursPerWeek: 2,
    isLab: false,
    color: 'emerald',
  },
  {
    id: 'c4l',
    code: 'BCA504L',
    name: 'Data Visualization Lab',
    facultyId: 'f4',
    batchId: 'b1',
    hoursPerWeek: 2,
    isLab: true,
    color: 'emerald',
  },
  {
    id: 'c5',
    code: 'BCA505',
    name: 'Ethical Hacking (Th.)',
    facultyId: 'f3',
    batchId: 'b1',
    hoursPerWeek: 3,
    isLab: false,
    color: 'violet',
  },
  {
    id: 'c5l',
    code: 'BCA505L',
    name: 'Ethical Hacking Lab',
    facultyId: 'f3',
    batchId: 'b1',
    hoursPerWeek: 2,
    isLab: true,
    color: 'violet',
  },
  {
    id: 'c6',
    code: 'BCA506',
    name: 'Digital Forensics (Th.)',
    facultyId: 'f5',
    batchId: 'b1',
    hoursPerWeek: 2,
    isLab: false,
    color: 'amber',
  },
  {
    id: 'c6l',
    code: 'BCA506L',
    name: 'Digital Forensics Lab',
    facultyId: 'f5',
    batchId: 'b1',
    hoursPerWeek: 3,
    isLab: true,
    color: 'amber',
  },
  {
    id: 'c7',
    code: 'PRJ',
    name: 'Mini-Project / Seminar',
    facultyId: 'f6',
    batchId: 'b1',
    hoursPerWeek: 2,
    isLab: false,
    color: 'rose',
  },
];

export const INITIAL_TIMETABLE: ScheduleSlot[] = [
  // 09:00 - 10:00
  { id: 'bca-1', day: 'Mon', time: '09:00 – 10:00', courseId: 'c1', facultyId: 'f1', roomId: 'r1', batchId: 'b1' },
  { id: 'bca-2', day: 'Tue', time: '09:00 – 10:00', courseId: 'c2', facultyId: 'f2', roomId: 'r4', batchId: 'b1' },
  { id: 'bca-3', day: 'Wed', time: '09:00 – 10:00', courseId: 'c5', facultyId: 'f3', roomId: 'r3', batchId: 'b1' },
  { id: 'bca-4', day: 'Thu', time: '09:00 – 10:00', courseId: 'c3', facultyId: 'f3', roomId: 'r2', batchId: 'b1' },
  { id: 'bca-5', day: 'Fri', time: '09:00 – 10:00', courseId: 'c4', facultyId: 'f4', roomId: 'r2', batchId: 'b1' },
  { id: 'bca-6', day: 'Sat', time: '09:00 – 10:00', courseId: 'c1l', facultyId: 'f1', roomId: 'r6', batchId: 'b1' },

  // 10:10 - 11:10
  { id: 'bca-7', day: 'Mon', time: '10:10 – 11:10', courseId: 'c1l', facultyId: 'f1', roomId: 'r6', batchId: 'b1' },
  { id: 'bca-8', day: 'Tue', time: '10:10 – 11:10', courseId: 'c2l', facultyId: 'f2', roomId: 'r7', batchId: 'b1' },
  { id: 'bca-9', day: 'Wed', time: '10:10 – 11:10', courseId: 'c5l', facultyId: 'f3', roomId: 'r8', batchId: 'b1' },
  { id: 'bca-10', day: 'Thu', time: '10:10 – 11:10', courseId: 'c3', facultyId: 'f3', roomId: 'r2', batchId: 'b1' },
  { id: 'bca-11', day: 'Fri', time: '10:10 – 11:10', courseId: 'c4l', facultyId: 'f4', roomId: 'r9', batchId: 'b1' },
  { id: 'bca-12', day: 'Sat', time: '10:10 – 11:10', courseId: 'c1l', facultyId: 'f1', roomId: 'r6', batchId: 'b1' },

  // 11:20 - 12:20
  { id: 'bca-13', day: 'Mon', time: '11:20 – 12:20', courseId: 'c4', facultyId: 'f4', roomId: 'r2', batchId: 'b1' },
  { id: 'bca-14', day: 'Tue', time: '11:20 – 12:20', courseId: 'c6', facultyId: 'f5', roomId: 'r3', batchId: 'b1' },
  { id: 'bca-15', day: 'Wed', time: '11:20 – 12:20', courseId: 'c2', facultyId: 'f2', roomId: 'r4', batchId: 'b1' },
  { id: 'bca-16', day: 'Thu', time: '11:20 – 12:20', courseId: 'c6l', facultyId: 'f5', roomId: 'r10', batchId: 'b1' },
  { id: 'bca-17', day: 'Fri', time: '11:20 – 12:20', courseId: 'c5', facultyId: 'f3', roomId: 'r3', batchId: 'b1' },
  { id: 'bca-18', day: 'Sat', time: '11:20 – 12:20', courseId: 'c2', facultyId: 'f2', roomId: 'r4', batchId: 'b1' },

  // 02:00 - 03:00
  { id: 'bca-19', day: 'Mon', time: '02:00 – 03:00', courseId: 'c5l', facultyId: 'f3', roomId: 'r8', batchId: 'b1' },
  { id: 'bca-20', day: 'Tue', time: '02:00 – 03:00', courseId: 'c4l', facultyId: 'f4', roomId: 'r9', batchId: 'b1' },
  { id: 'bca-21', day: 'Wed', time: '02:00 – 03:00', courseId: 'c6', facultyId: 'f5', roomId: 'r3', batchId: 'b1' },
  { id: 'bca-22', day: 'Thu', time: '02:00 – 03:00', courseId: 'c1', facultyId: 'f1', roomId: 'r1', batchId: 'b1' },
  { id: 'bca-23', day: 'Fri', time: '02:00 – 03:00', courseId: 'c6l', facultyId: 'f5', roomId: 'r10', batchId: 'b1' },
  { id: 'bca-24', day: 'Sat', time: '02:00 – 03:00', courseId: 'c7', facultyId: 'f6', roomId: 'r5', batchId: 'b1' },

  // 03:10 - 04:00
  { id: 'bca-25', day: 'Mon', time: '03:10 – 04:00', courseId: 'c3', facultyId: 'f3', roomId: 'r2', batchId: 'b1' },
  { id: 'bca-26', day: 'Tue', time: '03:10 – 04:00', courseId: 'c5', facultyId: 'f3', roomId: 'r3', batchId: 'b1' },
  { id: 'bca-27', day: 'Wed', time: '03:10 – 04:00', courseId: 'c6l', facultyId: 'f5', roomId: 'r10', batchId: 'b1' },
  { id: 'bca-28', day: 'Thu', time: '03:10 – 04:00', courseId: 'c2', facultyId: 'f2', roomId: 'r4', batchId: 'b1' },
  { id: 'bca-29', day: 'Fri', time: '03:10 – 04:00', courseId: 'c2l', facultyId: 'f2', roomId: 'r7', batchId: 'b1' },
  { id: 'bca-30', day: 'Sat', time: '03:10 – 04:00', courseId: 'c7', facultyId: 'f6', roomId: 'r5', batchId: 'b1' },
];

export const DEFAULT_CONSTRAINTS: ParsedConstraint[] = [
  {
    id: 'con-1',
    rawText: 'Minimum 1 day gap between exams',
    type: 'exam_min_gap_days',
    value: 1,
    hard: true,
    active: true,
  },
];
