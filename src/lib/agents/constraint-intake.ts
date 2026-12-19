import { Course, DAYS, DayOfWeek, Faculty, ParsedConstraint } from '../types';

const DAY_ALIASES: Record<string, DayOfWeek> = {
  monday: 'Mon',
  mon: 'Mon',
  tuesday: 'Tue',
  tue: 'Tue',
  tues: 'Tue',
  wednesday: 'Wed',
  wed: 'Wed',
  thursday: 'Thu',
  thu: 'Thu',
  thur: 'Thu',
  friday: 'Fri',
  fri: 'Fri',
  saturday: 'Sat',
  sat: 'Sat',
};

function detectDay(text: string): DayOfWeek | undefined {
  const lower = text.toLowerCase();
  for (const [alias, day] of Object.entries(DAY_ALIASES)) {
    const regex = new RegExp(`\\b${alias}\\b`, 'i');
    if (regex.test(lower)) return day;
  }
  return undefined;
}

function detectFaculty(text: string, facultyList: Faculty[]): Faculty | undefined {
  const lower = text.toLowerCase();
  return facultyList.find((f) => {
    const parts = f.name
      .toLowerCase()
      .replace(/\./g, '')
      .split(/\s+/)
      .filter((p) => p.length > 2 && !['dr', 'prof', 'mr', 'ms', 'sir', 'all'].includes(p));
    return parts.some((part) => lower.includes(part));
  });
}

function detectCourse(text: string, courses: Course[]): Course | undefined {
  const lower = text.toLowerCase();
  return courses.find((c) => {
    if (lower.includes(c.code.toLowerCase())) return true;
    const cleanName = c.name.replace(/\(.*?\)/g, '').trim().toLowerCase();
    return cleanName.length > 2 && lower.includes(cleanName);
  });
}

/**
 * Agent 2: Constraint Intake Agent (Plain Language NLP)
 * Deterministic parser + optional free Gemini API enhancement when key is provided.
 */
export async function parsePlainLanguageConstraint(
  rawText: string,
  facultyList: Faculty[],
  courses: Course[] = [],
  geminiApiKey?: string
): Promise<ParsedConstraint> {
  const trimmed = rawText.trim();
  const lower = trimmed.toLowerCase();
  const id = `con-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

  // Optional free-tier Gemini API enhancement if user provides a key
  if (geminiApiKey && geminiApiKey.trim().length > 10) {
    try {
      const llmParsed = await tryGeminiParse(trimmed, facultyList, courses, geminiApiKey.trim(), id);
      if (llmParsed) return llmParsed;
    } catch {
      // Fall back seamlessly to deterministic NLP parser
    }
  }

  const matchedFaculty = detectFaculty(trimmed, facultyList);
  const matchedCourse = detectCourse(trimmed, courses);
  const matchedDay = detectDay(trimmed);

  // 0. Subject/Course unavailable on a specific day (e.g. "Don't schedule Data Visualization on Wednesday")
  if (matchedCourse && matchedDay && /(don't|dont|do not|no|avoid|skip|not|never)/i.test(lower)) {
    return {
      id,
      rawText: trimmed,
      type: 'course_unavailable_day',
      target: matchedCourse.id,
      value: matchedDay,
      hard: true,
      active: true,
    };
  }

  // 1. Faculty morning/afternoon preference
  if (matchedFaculty && /\bmorning\b/i.test(lower)) {
    return {
      id,
      rawText: trimmed,
      type: 'faculty_morning_only',
      target: matchedFaculty.id,
      hard: true,
      active: true,
    };
  }

  if (matchedFaculty && /\bafternoon\b/i.test(lower)) {
    return {
      id,
      rawText: trimmed,
      type: 'faculty_afternoon_only',
      target: matchedFaculty.id,
      hard: true,
      active: true,
    };
  }

  // 2. Faculty unavailable on a specific day
  if (matchedFaculty && matchedDay && /(unavailable|leave|off|no|not|busy|free)/i.test(lower)) {
    return {
      id,
      rawText: trimmed,
      type: 'faculty_unavailable_day',
      target: matchedFaculty.id,
      value: matchedDay,
      hard: true,
      active: true,
    };
  }

  // 3. No labs on afternoon (optionally specific day)
  if (/\blab/i.test(lower) && /\bafternoon\b/i.test(lower) && /(no|avoid|skip|never)/i.test(lower)) {
    return {
      id,
      rawText: trimmed,
      type: 'no_afternoon_labs',
      target: matchedDay ?? 'Fri',
      hard: true,
      active: true,
    };
  }

  // 4. No classes on a specific day
  if (matchedDay && /(no class|no lecture|off|holiday|free|block|avoid)/i.test(lower)) {
    return {
      id,
      rawText: trimmed,
      type: 'no_day_classes',
      target: matchedDay,
      hard: true,
      active: true,
    };
  }

  // 5. No classes after a certain hour (e.g. "no classes after 3 pm" or "after 15:00")
  const afterMatch = lower.match(/after\s+(\d{1,2})(?::00)?\s*(am|pm)?/i);
  if (afterMatch) {
    let hour = parseInt(afterMatch[1], 10);
    if (afterMatch[2]?.toLowerCase() === 'pm' && hour < 12) hour += 12;
    if (!afterMatch[2] && hour >= 1 && hour <= 6) hour += 12;
    return {
      id,
      rawText: trimmed,
      type: 'no_after_hour',
      value: hour,
      hard: true,
      active: true,
    };
  }

  // 6. Exam minimum gap days
  const gapMatch = lower.match(/(\d+)\s*day(?:s)?\s*gap/i);
  if (gapMatch || (/exam/i.test(lower) && /gap/i.test(lower))) {
    return {
      id,
      rawText: trimmed,
      type: 'exam_min_gap_days',
      value: gapMatch ? parseInt(gapMatch[1], 10) : 1,
      hard: true,
      active: true,
    };
  }

  // 7. Morning exams only
  if (/exam/i.test(lower) && /morning/i.test(lower)) {
    return {
      id,
      rawText: trimmed,
      type: 'exam_morning_only',
      hard: true,
      active: true,
    };
  }

  // Fallback soft constraint
  return {
    id,
    rawText: trimmed,
    type: 'custom_soft',
    target: matchedDay && DAYS.includes(matchedDay) ? matchedDay : undefined,
    hard: false,
    active: true,
  };
}

async function tryGeminiParse(
  rawText: string,
  facultyList: Faculty[],
  courses: Course[],
  apiKey: string,
  id: string
): Promise<ParsedConstraint | null> {
  const facultySummary = facultyList.map((f) => `${f.id}:${f.name}`).join(', ');
  const courseSummary = courses.map((c) => `${c.id}:${c.code} ${c.name}`).join(', ');
  const prompt = `Convert this scheduling constraint into JSON.
Constraint: "${rawText}"
Faculty list: ${facultySummary}
Course list: ${courseSummary}
Allowed types: faculty_unavailable_day, faculty_morning_only, faculty_afternoon_only, course_unavailable_day, no_day_classes, no_afternoon_labs, no_after_hour, exam_min_gap_days, exam_morning_only, custom_soft.
Days: Mon, Tue, Wed, Thu, Fri, Sat.
Return ONLY valid JSON: {"type": "...", "target": "optional faculty/course id or day", "value": "optional day or number", "hard": true}`;

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0, responseMimeType: 'application/json' },
      }),
    }
  );
  if (!res.ok) return null;
  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) return null;
  const parsed = JSON.parse(text);
  if (!parsed?.type) return null;
  return {
    id,
    rawText,
    type: parsed.type,
    target: parsed.target,
    value: parsed.value,
    hard: Boolean(parsed.hard ?? true),
    active: true,
  };
}
