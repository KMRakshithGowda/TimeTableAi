'use client';

import React, { useEffect, useState } from 'react';
import {
  Activity,
  Bell,
  Building2,
  Calendar,
  CheckCircle2,
  Download,
  Lock,
  Printer,
  RefreshCw,
  Settings,
  Sparkles,
  Trash2,
  Unlock,
  Wrench,
  X,
} from 'lucide-react';
import {
  AgentTraceStep,
  Batch,
  Course,
  DAYS,
  ExamSlot,
  ExamType,
  Faculty,
  OrchestratorResponse,
  ParsedConstraint,
  PublicHoliday,
  RepairProposal,
  Room,
  ScheduleSlot,
  TIME_SLOTS,
  UniversityResult,
  VerificationReport,
} from '@/lib/types';
import {
  DEFAULT_CONSTRAINTS,
  INITIAL_TIMETABLE,
  SAMPLE_BATCHES,
  SAMPLE_COURSES,
  SAMPLE_FACULTY,
  SAMPLE_ROOMS,
} from '@/lib/sample-data';
import { exportExamsICS, exportTimetableCSV } from '@/lib/export';
import SetupPanel from '@/components/SetupPanel';

const COLOR_STYLES: Record<string, string> = {
  indigo: 'bg-indigo-50/90 border-indigo-200 text-indigo-950',
  sky: 'bg-sky-50/90 border-sky-200 text-sky-950',
  emerald: 'bg-emerald-50/90 border-emerald-200 text-emerald-950',
  amber: 'bg-amber-50/90 border-amber-200 text-amber-950',
  violet: 'bg-violet-50/90 border-violet-200 text-violet-950',
  rose: 'bg-rose-50/90 border-rose-200 text-rose-950',
};

export default function TimetableApp() {
  const [tab, setTab] = useState<'timetable' | 'exams' | 'rules' | 'setup'>('timetable');
  const [commandMode, setCommandMode] = useState<'add_constraint' | 'repair'>('add_constraint');
  const [prompt, setPrompt] = useState('');
  const [selectedBatchId, setSelectedBatchId] = useState<string>(SAMPLE_BATCHES[0].id);
  const countryCode = 'IN';
  const [institution, setInstitution] = useState<string>('Dept. of Computer Applications');

  // Data state
  const [courses, setCourses] = useState<Course[]>(SAMPLE_COURSES);
  const [faculty, setFaculty] = useState<Faculty[]>(SAMPLE_FACULTY);
  const [rooms, setRooms] = useState<Room[]>(SAMPLE_ROOMS);
  const [batches, setBatches] = useState<Batch[]>(SAMPLE_BATCHES);
  const [constraints, setConstraints] = useState<ParsedConstraint[]>(DEFAULT_CONSTRAINTS);
  const [timetable, setTimetable] = useState<ScheduleSlot[]>(INITIAL_TIMETABLE);
  const [exams, setExams] = useState<ExamSlot[]>([]);
  const [holidays, setHolidays] = useState<PublicHoliday[]>([]);
  const [verification, setVerification] = useState<VerificationReport | null>(null);
  const [trace, setTrace] = useState<AgentTraceStep[]>([]);

  // UI overlays
  const [loading, setLoading] = useState(false);
  const [statusToast, setStatusToast] = useState<string | null>(null);
  const [showTraceModal, setShowTraceModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [geminiKey, setGeminiKey] = useState('');
  const [examType, setExamType] = useState<ExamType>('semester');
  const [examStartDate, setExamStartDate] = useState<string>('');
  const [pendingRule, setPendingRule] = useState<ParsedConstraint | null>(null);
  const [repairProposal, setRepairProposal] = useState<RepairProposal | null>(null);

  // University search (Hipolabs Public API)
  const [uniQuery, setUniQuery] = useState('');
  const [uniResults, setUniResults] = useState<UniversityResult[]>([]);
  const [showUniDropdown, setShowUniDropdown] = useState(false);

  async function runOrchestrator(
    action: 'solve' | 'preview_constraint' | 'add_constraint' | 'repair',
    customPrompt?: string,
    overrideConstraints?: ParsedConstraint[],
    overrideExamStartDate?: string,
    overrideExamType?: ExamType
  ) {
    setLoading(true);
    try {
      const res = await fetch('/api/orchestrate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action,
          prompt: customPrompt,
          countryCode,
          examType: overrideExamType ?? examType,
          examStartDate: overrideExamStartDate ?? (examStartDate || undefined),
          courses,
          faculty,
          rooms,
          batches,
          constraints: overrideConstraints ?? constraints,
          currentTimetable: timetable,
          currentExams: exams,
          geminiApiKey: geminiKey || undefined,
        }),
      });
      if (!res.ok) throw new Error('Solver request failed');
      const data = (await res.json()) as OrchestratorResponse;
      if (action === 'preview_constraint' && data.parsedRulePreview) {
        setPendingRule(data.parsedRulePreview);
        setTrace(data.trace);
      } else if (action === 'repair' && data.repairProposal) {
        if (data.repairProposal.movedCount > 0) {
          setRepairProposal(data.repairProposal);
        }
        setTrace(data.trace);
      } else {
        setTimetable(data.timetable);
        setExams(data.exams);
        setConstraints(data.constraints);
        setHolidays(data.holidays);
        setVerification(data.verification);
        setTrace(data.trace);
      }
      setStatusToast(data.message);
      setTimeout(() => setStatusToast(null), 4000);
    } catch {
      setStatusToast('Could not complete scheduling request.');
      setTimeout(() => setStatusToast(null), 4000);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    const init = async () => {
      try {
        const res = await fetch('/api/orchestrate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'verify_initial',
            countryCode,
            courses,
            faculty,
            rooms,
            batches,
            constraints,
            currentTimetable: timetable,
            currentExams: exams,
            geminiApiKey: geminiKey || undefined,
          }),
        });
        if (!res.ok || !active) return;
        const data = (await res.json()) as OrchestratorResponse;
        if (!active) return;
        setTimetable(data.timetable);
        setExams(data.exams);
        setConstraints(data.constraints);
        setHolidays(data.holidays);
        setVerification(data.verification);
        setTrace(data.trace);
      } catch {
        // Initial load fallback
      }
    };
    void init();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [countryCode]);

  useEffect(() => {
    if (uniQuery.trim().length < 3) return;
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/universities?q=${encodeURIComponent(uniQuery)}`);
        if (res.ok) {
          const data = await res.json();
          setUniResults(data.universities ?? []);
        }
      } catch {
        setUniResults([]);
      }
    }, 350);
    return () => clearTimeout(t);
  }, [uniQuery]);

  function handleCommandSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!prompt.trim()) return;
    if (commandMode === 'add_constraint') {
      runOrchestrator('preview_constraint', prompt);
    } else {
      runOrchestrator('repair', prompt);
    }
    setPrompt('');
  }

  function confirmPendingRule() {
    if (!pendingRule) return;
    const next = [pendingRule, ...constraints];
    setConstraints(next);
    setPendingRule(null);
    runOrchestrator('solve', undefined, next);
  }

  function approveRepairProposal() {
    if (!repairProposal) return;
    setTimetable(repairProposal.proposedTimetable);
    setVerification(repairProposal.verification);
    setRepairProposal(null);
    setStatusToast(`Applied repair (${repairProposal.movedCount} slot(s) updated).`);
    setTimeout(() => setStatusToast(null), 4000);
  }

  function notifyExamAlert() {
    const summary = exams
      .map((e) => {
        const c = courses.find((x) => x.id === e.courseId);
        const r = rooms.find((x) => x.id === e.roomId);
        return `${e.dayLabel} (${e.time}) — ${c?.code} ${c?.name} @ ${r?.name}`;
      })
      .join('\n');

    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(`Exam Schedule (${examType.replace('_', ' ')}):\n${summary}`);
    }
    if (typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission === 'granted') {
        new Notification('TimetableAI Exam Alert', {
          body: `${exams.length} exam(s) scheduled. Summary copied to clipboard.`,
        });
      } else if (Notification.permission !== 'denied') {
        void Notification.requestPermission();
      }
    }
    setStatusToast('Exam alert copied & browser notification triggered.');
    setTimeout(() => setStatusToast(null), 4000);
  }

  function relaxLatestRule() {
    const idx = constraints.findIndex((c) => c.active);
    if (idx === -1) return;
    const next = constraints.map((c, i) => (i === idx ? { ...c, active: false } : c));
    setConstraints(next);
    runOrchestrator('solve', undefined, next);
  }

  function resetToDefault() {
    setCourses(SAMPLE_COURSES);
    setFaculty(SAMPLE_FACULTY);
    setRooms(SAMPLE_ROOMS);
    setBatches(SAMPLE_BATCHES);
    setConstraints(DEFAULT_CONSTRAINTS);
    setTimetable(INITIAL_TIMETABLE);
    setSelectedBatchId(SAMPLE_BATCHES[0].id);
    setStatusToast('Reset to default BCA timetable.');
    setTimeout(() => setStatusToast(null), 3000);
  }

  function toggleLockSlot(slotId: string) {
    setTimetable((prev) =>
      prev.map((s) => (s.id === slotId ? { ...s, locked: !s.locked } : s))
    );
  }

  function toggleConstraint(id: string) {
    const next = constraints.map((c) => (c.id === id ? { ...c, active: !c.active } : c));
    setConstraints(next);
    runOrchestrator('solve', undefined, next);
  }

  function deleteConstraint(id: string) {
    const next = constraints.filter((c) => c.id !== id);
    setConstraints(next);
    runOrchestrator('solve', undefined, next);
  }

  const batchSlots = timetable.filter((s) => s.batchId === selectedBatchId);
  const currentBatch = batches.find((b) => b.id === selectedBatchId) ?? batches[0];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Top Header */}
      <header className="no-print sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          {/* Brand + Institution */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-9 w-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-semibold shadow-sm shrink-0">
              <Calendar className="h-4.5 w-4.5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-semibold tracking-tight text-slate-900">TimetableAI</span>
                <span className="hidden sm:inline-block text-[11px] font-medium px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                  {institution}
                </span>
              </div>
            </div>
          </div>

          {/* Center Tabs */}
          <nav className="flex items-center bg-slate-100 p-1 rounded-lg border border-slate-200/60">
            {(
              [
                { id: 'timetable', label: 'Timetable' },
                { id: 'exams', label: 'Exams' },
                { id: 'rules', label: `Rules (${constraints.filter((c) => c.active).length})` },
                { id: 'setup', label: 'Setup' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`px-3.5 py-1.5 text-sm font-medium rounded-md transition-all cursor-pointer ${
                  tab === item.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => runOrchestrator('solve')}
              disabled={loading}
              className="h-9 px-3.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-sm font-medium flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Solve</span>
            </button>

            <button
              onClick={() =>
                tab === 'exams'
                  ? exportExamsICS(exams, courses, rooms, institution)
                  : exportTimetableCSV(batchSlots, courses, faculty, rooms, currentBatch.name)
              }
              title={tab === 'exams' ? 'Export .ICS Calendar' : 'Export .CSV'}
              className="h-9 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="h-4 w-4" />
              <span className="hidden md:inline text-xs font-medium">
                {tab === 'exams' ? '.ICS' : '.CSV'}
              </span>
            </button>

            <button
              onClick={() => window.print()}
              title="Print"
              className="h-9 w-9 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 flex items-center justify-center cursor-pointer"
            >
              <Printer className="h-4 w-4" />
            </button>

            <button
              onClick={() => setShowSettingsModal(true)}
              title="Institution & API Settings"
              className="h-9 w-9 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 flex items-center justify-center cursor-pointer"
            >
              <Settings className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-5">
        {/* Natural Language Command Bar */}
        <section className="no-print bg-white rounded-xl border border-slate-200/90 shadow-xs p-2">
          <form onSubmit={handleCommandSubmit} className="flex flex-col sm:flex-row gap-2">
            <div className="flex items-center bg-slate-100 rounded-lg p-1 shrink-0">
              <button
                type="button"
                onClick={() => setCommandMode('add_constraint')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 transition-all cursor-pointer ${
                  commandMode === 'add_constraint'
                    ? 'bg-white text-indigo-700 shadow-xs'
                    : 'text-slate-600'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                Add Rule
              </button>
              <button
                type="button"
                onClick={() => setCommandMode('repair')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 transition-all cursor-pointer ${
                  commandMode === 'repair'
                    ? 'bg-white text-amber-700 shadow-xs'
                    : 'text-slate-600'
                }`}
              >
                <Wrench className="h-3.5 w-3.5" />
                Live Repair
              </button>
            </div>

            <input
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder={
                commandMode === 'add_constraint'
                  ? 'Type a rule (e.g. "Don\'t schedule Gen AI on Wednesday" or "Anirudh Sir only available mornings")'
                  : 'Describe a disruption (e.g. "Manjunatha Sir is on leave Tuesday" or "Room LH-201 under maintenance")'
              }
              className="flex-1 px-3 py-2 text-sm bg-transparent focus:outline-none text-slate-900 placeholder:text-slate-400"
            />

            <button
              type="submit"
              disabled={loading || !prompt.trim()}
              className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white text-sm font-medium transition-colors cursor-pointer shrink-0"
            >
              Run Agents
            </button>
          </form>
        </section>

        {/* Compact Verification & Agent Strip */}
        <section className="no-print flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {verification && (
              <>
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${
                    verification.passed
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-amber-50 text-amber-700 border-amber-200'
                  }`}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {verification.clashes} Clashes
                </span>
                <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-white border border-slate-200 text-slate-700">
                  Quality {verification.softScore}%
                </span>
                <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-white border border-slate-200 text-slate-700">
                  Room Use {verification.utilizationPct}%
                </span>
                <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-white border border-slate-200 text-slate-700">
                  {holidays.length} Holidays Synced
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-3">
            {tab === 'timetable' && (
              <div className="flex items-center gap-1.5">
                {batches.map((b) => (
                  <button
                    key={b.id}
                    onClick={() => setSelectedBatchId(b.id)}
                    className={`px-3 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                      selectedBatchId === b.id
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {b.name}
                  </button>
                ))}
              </div>
            )}

            <button
              onClick={() => setShowTraceModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 cursor-pointer"
            >
              <Activity className="h-3.5 w-3.5 text-indigo-600" />
              7-Agent Trace
            </button>
          </div>
        </section>

        {/* Status Toast */}
        {statusToast && (
          <div className="no-print px-3.5 py-2 rounded-lg bg-slate-900 text-white text-xs font-medium inline-flex items-center gap-2 shadow-sm">
            <Sparkles className="h-3.5 w-3.5 text-indigo-400" />
            <span>{statusToast}</span>
          </div>
        )}

        {/* HITL: Confirm Parsed Rule */}
        {pendingRule && (
          <section className="no-print bg-indigo-50/80 border border-indigo-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold text-indigo-900">Parsed Rule:</span>
              <span className="text-slate-800 font-medium">&ldquo;{pendingRule.rawText}&rdquo;</span>
              <span className="font-mono px-2 py-0.5 rounded bg-white border border-indigo-200 text-indigo-700">
                {pendingRule.type}
              </span>
              <button
                type="button"
                onClick={() => setPendingRule({ ...pendingRule, hard: !pendingRule.hard })}
                className="px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-700 font-medium cursor-pointer"
                title="Toggle Hard / Soft"
              >
                {pendingRule.hard ? 'Hard' : 'Soft'}
              </button>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPendingRule(null)}
                className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:bg-white cursor-pointer"
              >
                Discard
              </button>
              <button
                type="button"
                onClick={confirmPendingRule}
                className="px-3 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer"
              >
                Confirm &amp; Solve
              </button>
            </div>
          </section>
        )}

        {/* HITL: Approve Proposed Repair */}
        {repairProposal && (
          <section className="no-print bg-amber-50/90 border border-amber-200 rounded-xl px-4 py-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs">
                <span className="font-semibold text-amber-950">Proposed Repair: </span>
                <span className="text-amber-900">{repairProposal.summary}</span>
                <span className="ml-2 font-mono px-2 py-0.5 rounded bg-white border border-amber-200 text-emerald-700">
                  {repairProposal.verification.clashes} Clashes
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setRepairProposal(null)}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:bg-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={approveRepairProposal}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium bg-amber-600 hover:bg-amber-700 text-white cursor-pointer"
                >
                  Approve &amp; Apply
                </button>
              </div>
            </div>
            {repairProposal.changes.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {repairProposal.changes.map((ch, idx) => (
                  <span
                    key={idx}
                    className="text-[11px] bg-white border border-amber-200/80 rounded-md px-2.5 py-1 text-slate-700"
                  >
                    <strong className="font-mono text-slate-900">{ch.courseCode}</strong>: {ch.from} →{' '}
                    <strong className="text-emerald-700">{ch.to}</strong>
                  </span>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Infeasibility / Conflict Diagnostics */}
        {verification && !verification.passed && (
          <section className="no-print bg-rose-50/90 border border-rose-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-rose-900 space-y-1">
              <div className="font-semibold">Schedule conflict / infeasible rules:</div>
              <div className="flex flex-wrap gap-1.5">
                {[...verification.hardViolations, ...verification.infeasibleReasons].map((r, i) => (
                  <span
                    key={i}
                    className="px-2 py-0.5 rounded bg-white border border-rose-200 text-rose-800"
                  >
                    {r}
                  </span>
                ))}
              </div>
            </div>
            <button
              type="button"
              onClick={relaxLatestRule}
              className="px-3 py-1.5 rounded-lg text-xs font-medium bg-rose-600 hover:bg-rose-700 text-white cursor-pointer shrink-0"
            >
              Relax Latest Rule
            </button>
          </section>
        )}

        {/* TAB 1: WEEKLY TIMETABLE GRID */}
        {tab === 'timetable' && (
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  {currentBatch.name} — Weekly Schedule
                </h2>
              </div>
              <span className="no-print text-xs text-slate-500">
                Click any slot to lock/pin
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse min-w-[780px]">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-slate-200">
                    <th className="w-24 py-3 px-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">
                      Time
                    </th>
                    {DAYS.map((day) => (
                      <th
                        key={day}
                        className="py-3 px-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider"
                      >
                        {day}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {TIME_SLOTS.map((time) => (
                    <tr key={time} className="hover:bg-slate-50/40">
                      <td className="py-3 px-3 text-xs font-mono font-medium text-slate-500 align-top whitespace-nowrap">
                        {time}
                      </td>
                      {DAYS.map((day) => {
                        const slot = batchSlots.find((s) => s.day === day && s.time === time);
                        if (!slot) {
                          return (
                            <td key={day} className="p-2 align-top">
                              <div className="h-20 rounded-lg border border-dashed border-slate-200/70" />
                            </td>
                          );
                        }
                        const course = courses.find((c) => c.id === slot.courseId);
                        const fac = faculty.find((f) => f.id === slot.facultyId);
                        const room = rooms.find((r) => r.id === slot.roomId);
                        const colorClass =
                          COLOR_STYLES[course?.color ?? 'indigo'] ?? COLOR_STYLES.indigo;

                        return (
                          <td key={day} className="p-2 align-top">
                            <button
                              type="button"
                              onClick={() => toggleLockSlot(slot.id)}
                              className={`w-full h-20 text-left p-2.5 rounded-lg border transition-all relative group cursor-pointer ${colorClass} ${
                                slot.locked ? 'ring-2 ring-indigo-600/40' : ''
                              }`}
                            >
                              <div className="flex items-center justify-between gap-1">
                                <span className="text-[11px] font-mono font-semibold">
                                  {course?.code}
                                </span>
                                <span
                                  className={`${
                                    slot.locked
                                      ? 'opacity-100 text-indigo-700'
                                      : 'opacity-0 group-hover:opacity-60'
                                  } transition-opacity`}
                                >
                                  {slot.locked ? (
                                    <Lock className="h-3 w-3" />
                                  ) : (
                                    <Unlock className="h-3 w-3" />
                                  )}
                                </span>
                              </div>
                              <div className="text-xs font-semibold truncate mt-0.5">
                                {course?.name}
                              </div>
                              <div className="flex items-center justify-between text-[11px] opacity-80 mt-1.5">
                                <span className="truncate">{fac?.name}</span>
                                <span className="font-mono shrink-0 ml-1">{room?.name}</span>
                              </div>
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 2: EXAM SCHEDULE */}
        {tab === 'exams' && (
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-sm font-semibold text-slate-900">
                Clash-Free Exam Schedule
              </h2>
              <div className="no-print flex flex-wrap items-center gap-2.5">
                <select
                  value={examType}
                  onChange={(e) => {
                    const nextType = e.target.value as ExamType;
                    setExamType(nextType);
                    runOrchestrator('solve', undefined, undefined, undefined, nextType);
                  }}
                  className="px-2.5 py-1 text-xs font-medium border border-slate-200 rounded-md bg-white text-slate-700"
                >
                  <option value="semester">Semester Exam</option>
                  <option value="midterm">Midterm Exam</option>
                  <option value="fa_test">University FA Test</option>
                  <option value="surprise_test">Surprise Test</option>
                </select>
                <label className="text-xs text-slate-500 flex items-center gap-1.5">
                  <span>Start:</span>
                  <input
                    type="date"
                    value={examStartDate}
                    onChange={(e) => {
                      const val = e.target.value;
                      setExamStartDate(val);
                      runOrchestrator('solve', undefined, undefined, val);
                    }}
                    className="px-2 py-1 text-xs border border-slate-200 rounded-md bg-white text-slate-700"
                  />
                </label>
                <button
                  type="button"
                  onClick={notifyExamAlert}
                  className="px-2.5 py-1 text-xs font-medium rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 flex items-center gap-1 cursor-pointer"
                  title="Send browser alert & copy schedule for WhatsApp/Email"
                >
                  <Bell className="h-3.5 w-3.5 text-indigo-600" />
                  <span>Notify</span>
                </button>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase">
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Session</th>
                    <th className="py-3 px-4">Batch</th>
                    <th className="py-3 px-4">Course</th>
                    <th className="py-3 px-4">Room</th>
                    <th className="py-3 px-4">Invigilator</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {exams.map((exam) => {
                    const course = courses.find((c) => c.id === exam.courseId);
                    const batch = batches.find((b) => b.id === exam.batchId);
                    const room = rooms.find((r) => r.id === exam.roomId);
                    const inv = faculty.find((f) => f.id === exam.invigilatorId);
                    return (
                      <tr key={exam.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4 font-medium text-slate-900 whitespace-nowrap">
                          {exam.dayLabel}
                        </td>
                        <td className="py-3 px-4 font-mono text-xs text-slate-600 whitespace-nowrap">
                          {exam.time}
                        </td>
                        <td className="py-3 px-4 text-xs font-medium text-slate-700">
                          {batch?.name}
                        </td>
                        <td className="py-3 px-4">
                          <span className="font-mono text-xs font-semibold text-indigo-700 mr-2">
                            {course?.code}
                          </span>
                          <span className="text-slate-900 font-medium">{course?.name}</span>
                          <span className="ml-2 text-xs text-slate-400">
                            · {faculty.find((f) => f.id === course?.facultyId)?.name}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-mono text-xs text-slate-700">
                          {room?.name}
                        </td>
                        <td className="py-3 px-4 text-slate-600">{inv?.name}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: CONSTRAINTS */}
        {tab === 'rules' && (
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs divide-y divide-slate-100">
            <div className="px-5 py-3.5 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">Active Scheduling Rules</h2>
              <span className="text-xs text-slate-500">Toggle to re-solve instantly</span>
            </div>
            {constraints.map((c) => (
              <div
                key={c.id}
                className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50/60"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <input
                    type="checkbox"
                    checked={c.active}
                    onChange={() => toggleConstraint(c.id)}
                    className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                  />
                  <div className="min-w-0">
                    <p
                      className={`text-sm font-medium truncate ${
                        c.active ? 'text-slate-900' : 'text-slate-400 line-through'
                      }`}
                    >
                      {c.rawText}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                    {c.hard ? 'Hard' : 'Soft'}
                  </span>
                  <button
                    onClick={() => deleteConstraint(c.id)}
                    className="p-1.5 text-slate-400 hover:text-rose-600 rounded-md cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* TAB 4: SETUP (SUBJECTS, TEACHERS, ROOMS, BATCHES) */}
        {tab === 'setup' && (
          <SetupPanel
            courses={courses}
            faculty={faculty}
            rooms={rooms}
            batches={batches}
            onUpdateCourses={setCourses}
            onUpdateFaculty={setFaculty}
            onUpdateRooms={setRooms}
            onUpdateBatches={setBatches}
            onResetDefault={resetToDefault}
          />
        )}
      </main>

      {/* 7-Agent Trace Modal */}
      {showTraceModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-lg w-full overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">
                7-Agent Execution Trace
              </h3>
              <button
                onClick={() => setShowTraceModal(false)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-5 space-y-2.5 max-h-[70vh] overflow-y-auto">
              {trace.map((step, idx) => (
                <div
                  key={`${step.agent}-${idx}`}
                  className="flex items-start justify-between gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200/70"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-slate-900">{step.agent}</span>
                      <span
                        className={`text-[10px] font-medium px-1.5 py-0.5 rounded ${
                          step.status === 'completed'
                            ? 'bg-emerald-100 text-emerald-700'
                            : step.status === 'warning'
                              ? 'bg-amber-100 text-amber-700'
                              : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {step.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-1">{step.summary}</p>
                  </div>
                  <span className="text-[11px] font-mono text-slate-400 shrink-0">
                    {step.durationMs}ms
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Institution & Optional Free API Key Modal */}
      {showSettingsModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md w-full overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">Settings</h3>
              <button
                onClick={() => setShowSettingsModal(false)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div className="relative">
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Institution Search (Hipolabs Public API)
                </label>
                <div className="flex items-center gap-2 border border-slate-200 rounded-lg px-3 py-2">
                  <Building2 className="h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    value={uniQuery}
                    onFocus={() => setShowUniDropdown(true)}
                    onChange={(e) => {
                      const val = e.target.value;
                      setUniQuery(val);
                      if (val.trim().length < 3) setUniResults([]);
                      setShowUniDropdown(true);
                    }}
                    placeholder={institution}
                    className="w-full text-sm focus:outline-none"
                  />
                </div>
                {showUniDropdown && uniResults.length > 0 && (
                  <div className="absolute left-0 right-0 mt-1 bg-white border border-slate-200 rounded-lg shadow-lg max-h-44 overflow-y-auto z-10">
                    {uniResults.map((u) => (
                      <button
                        key={u.name}
                        type="button"
                        onClick={() => {
                          setInstitution(u.name);
                          setUniQuery('');
                          setShowUniDropdown(false);
                        }}
                        className="w-full text-left px-3 py-2 text-xs hover:bg-slate-50 border-b border-slate-100 last:border-0 cursor-pointer"
                      >
                        <div className="font-medium text-slate-900">{u.name}</div>
                        <div className="text-slate-500">{u.country}</div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Gemini API Key (Optional Free Tier)
                </label>
                <input
                  type="password"
                  value={geminiKey}
                  onChange={(e) => setGeminiKey(e.target.value)}
                  placeholder="Optional — built-in NLP works free without a key"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div className="flex justify-end pt-2">
                <button
                  onClick={() => setShowSettingsModal(false)}
                  className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
