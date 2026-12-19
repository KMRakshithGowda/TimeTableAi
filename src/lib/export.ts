import { Course, ExamSlot, Faculty, Room, ScheduleSlot } from './types';

export function exportTimetableCSV(
  slots: ScheduleSlot[],
  courses: Course[],
  faculty: Faculty[],
  rooms: Room[],
  batchName: string
) {
  const rows = [['Day', 'Time', 'Course Code', 'Course Name', 'Faculty', 'Room', 'Batch']];
  for (const s of slots) {
    const c = courses.find((x) => x.id === s.courseId);
    const f = faculty.find((x) => x.id === s.facultyId);
    const r = rooms.find((x) => x.id === s.roomId);
    rows.push([
      s.day,
      s.time,
      c?.code ?? '',
      c?.name ?? '',
      f?.name ?? '',
      r?.name ?? '',
      batchName,
    ]);
  }
  const csv = rows.map((r) => r.map((v) => `"${v.replace(/"/g, '""')}"`).join(',')).join('\n');
  downloadFile(csv, `timetable-${batchName.toLowerCase()}.csv`, 'text/csv;charset=utf-8;');
}

export function exportExamsICS(
  exams: ExamSlot[],
  courses: Course[],
  rooms: Room[],
  institution: string
) {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//TimetableAI//Agentic Scheduler//EN',
  ];

  for (const e of exams) {
    const c = courses.find((x) => x.id === e.courseId);
    const r = rooms.find((x) => x.id === e.roomId);
    const ymd = e.date.replace(/-/g, '');
    const startH = e.time.startsWith('09:30')
      ? '093000'
      : e.time.startsWith('10:10')
        ? '101000'
        : '140000';
    const endH = e.time.startsWith('09:30')
      ? '123000'
      : e.time.startsWith('10:10')
        ? '111000'
        : '170000';

    lines.push(
      'BEGIN:VEVENT',
      `UID:${e.id}@timetableai`,
      `DTSTART:${ymd}T${startH}`,
      `DTEND:${ymd}T${endH}`,
      `SUMMARY:${c?.code ?? ''} ${c?.name ?? 'Exam'} (${e.examType.replace('_', ' ')})`,
      `LOCATION:${r?.name ?? ''} (${institution})`,
      'BEGIN:VALARM',
      'TRIGGER:-P1D',
      'ACTION:DISPLAY',
      `DESCRIPTION:Reminder: ${c?.code ?? ''} ${c?.name ?? 'Exam'} tomorrow`,
      'END:VALARM',
      'END:VEVENT'
    );
  }

  lines.push('END:VCALENDAR');
  downloadFile(lines.join('\r\n'), 'exam-schedule.ics', 'text/calendar;charset=utf-8;');
}

function downloadFile(content: string, filename: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
