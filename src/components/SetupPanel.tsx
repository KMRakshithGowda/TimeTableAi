'use client';

import React, { useState } from 'react';
import { Plus, RotateCcw, Trash2 } from 'lucide-react';
import { Batch, Course, Faculty, Room } from '@/lib/types';

interface SetupPanelProps {
  courses: Course[];
  faculty: Faculty[];
  rooms: Room[];
  batches: Batch[];
  onUpdateCourses: (next: Course[]) => void;
  onUpdateFaculty: (next: Faculty[]) => void;
  onUpdateRooms: (next: Room[]) => void;
  onUpdateBatches: (next: Batch[]) => void;
  onResetDefault: () => void;
}

const COLORS = ['indigo', 'sky', 'emerald', 'amber', 'violet', 'rose'];

export default function SetupPanel({
  courses,
  faculty,
  rooms,
  batches,
  onUpdateCourses,
  onUpdateFaculty,
  onUpdateRooms,
  onUpdateBatches,
  onResetDefault,
}: SetupPanelProps) {
  const [section, setSection] = useState<'courses' | 'faculty' | 'rooms' | 'batches'>('courses');

  // New Course form
  const [cCode, setCCode] = useState('');
  const [cName, setCName] = useState('');
  const [cFaculty, setCFaculty] = useState(faculty[0]?.id ?? '');
  const [cBatch, setCBatch] = useState(batches[0]?.id ?? '');
  const [cHours, setCHours] = useState(3);
  const [cLab, setCLab] = useState(false);

  // New Faculty form
  const [fName, setFName] = useState('');
  const [fDept, setFDept] = useState('Computer Applications');

  // New Room form
  const [rName, setRName] = useState('');
  const [rCap, setRCap] = useState(60);
  const [rLab, setRLab] = useState(false);

  // New Batch form
  const [bName, setBName] = useState('');
  const [bSize, setBSize] = useState(60);

  function addCourse(e: React.FormEvent) {
    e.preventDefault();
    if (!cCode.trim() || !cName.trim()) return;
    const next: Course = {
      id: `c-${Date.now()}`,
      code: cCode.trim().toUpperCase(),
      name: cName.trim(),
      facultyId: cFaculty || faculty[0]?.id || 'f1',
      batchId: cBatch || batches[0]?.id || 'b1',
      hoursPerWeek: Math.max(1, Math.min(10, cHours)),
      isLab: cLab,
      color: COLORS[courses.length % COLORS.length],
    };
    onUpdateCourses([...courses, next]);
    setCCode('');
    setCName('');
  }

  function addFaculty(e: React.FormEvent) {
    e.preventDefault();
    if (!fName.trim()) return;
    onUpdateFaculty([
      ...faculty,
      { id: `f-${Date.now()}`, name: fName.trim(), department: fDept.trim() || 'General' },
    ]);
    setFName('');
  }

  function addRoom(e: React.FormEvent) {
    e.preventDefault();
    if (!rName.trim()) return;
    onUpdateRooms([
      ...rooms,
      { id: `r-${Date.now()}`, name: rName.trim(), capacity: Math.max(10, rCap), isLab: rLab },
    ]);
    setRName('');
  }

  function addBatch(e: React.FormEvent) {
    e.preventDefault();
    if (!bName.trim()) return;
    onUpdateBatches([
      ...batches,
      { id: `b-${Date.now()}`, name: bName.trim(), size: Math.max(10, bSize) },
    ]);
    setBName('');
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
      {/* Header */}
      <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-lg">
          {(
            [
              { id: 'courses', label: `Subjects (${courses.length})` },
              { id: 'faculty', label: `Teachers (${faculty.length})` },
              { id: 'rooms', label: `Rooms (${rooms.length})` },
              { id: 'batches', label: `Batches (${batches.length})` },
            ] as const
          ).map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setSection(s.id)}
              className={`px-3 py-1 rounded-md text-xs font-medium transition-all cursor-pointer ${
                section === s.id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onResetDefault}
          className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-600 flex items-center gap-1.5 cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Reset BCA Default</span>
        </button>
      </div>

      {/* SUBJECTS */}
      {section === 'courses' && (
        <div>
          <form
            onSubmit={addCourse}
            className="px-5 py-3 bg-slate-50/70 border-b border-slate-200 flex flex-wrap items-center gap-2"
          >
            <input
              value={cCode}
              onChange={(e) => setCCode(e.target.value)}
              placeholder="Code (e.g. BCA507)"
              className="w-32 px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
            />
            <input
              value={cName}
              onChange={(e) => setCName(e.target.value)}
              placeholder="Subject name"
              className="flex-1 min-w-[160px] px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
            />
            <select
              value={cFaculty}
              onChange={(e) => setCFaculty(e.target.value)}
              className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
            >
              {faculty.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
            <select
              value={cBatch}
              onChange={(e) => setCBatch(e.target.value)}
              className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
            >
              {batches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
            <input
              type="number"
              min={1}
              max={10}
              value={cHours}
              onChange={(e) => setCHours(Number(e.target.value))}
              className="w-16 px-2 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
              title="Hours per week"
            />
            <label className="flex items-center gap-1 text-xs text-slate-700 px-1">
              <input
                type="checkbox"
                checked={cLab}
                onChange={(e) => setCLab(e.target.checked)}
                className="rounded border-slate-300"
              />
              Lab
            </label>
            <button
              type="submit"
              className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium flex items-center gap-1 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" /> Add
            </button>
          </form>

          <div className="divide-y divide-slate-100">
            {courses.map((c) => {
              const fac = faculty.find((f) => f.id === c.facultyId);
              const bat = batches.find((b) => b.id === c.batchId);
              return (
                <div
                  key={c.id}
                  className="px-5 py-3 flex items-center justify-between gap-4 hover:bg-slate-50/60 text-sm"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="font-mono text-xs font-semibold text-indigo-700 w-16 shrink-0">
                      {c.code}
                    </span>
                    <span className="font-medium text-slate-900 truncate">{c.name}</span>
                    {c.isLab && (
                      <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-violet-100 text-violet-700">
                        Lab
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-4 text-xs text-slate-500 shrink-0">
                    <span>{fac?.name}</span>
                    <span>{bat?.name}</span>
                    <span className="font-mono">{c.hoursPerWeek}h/wk</span>
                    <button
                      type="button"
                      onClick={() => onUpdateCourses(courses.filter((x) => x.id !== c.id))}
                      className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TEACHERS */}
      {section === 'faculty' && (
        <div>
          <form
            onSubmit={addFaculty}
            className="px-5 py-3 bg-slate-50/70 border-b border-slate-200 flex flex-wrap items-center gap-2"
          >
            <input
              value={fName}
              onChange={(e) => setFName(e.target.value)}
              placeholder="Teacher name (e.g. Dr. Priya)"
              className="flex-1 min-w-[180px] px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
            />
            <input
              value={fDept}
              onChange={(e) => setFDept(e.target.value)}
              placeholder="Department"
              className="w-48 px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
            />
            <button
              type="submit"
              className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium flex items-center gap-1 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" /> Add
            </button>
          </form>

          <div className="divide-y divide-slate-100">
            {faculty.map((f) => (
              <div
                key={f.id}
                className="px-5 py-3 flex items-center justify-between gap-4 hover:bg-slate-50/60 text-sm"
              >
                <div>
                  <span className="font-medium text-slate-900">{f.name}</span>
                  <span className="ml-3 text-xs text-slate-500">{f.department}</span>
                </div>
                <button
                  type="button"
                  onClick={() => onUpdateFaculty(faculty.filter((x) => x.id !== f.id))}
                  className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ROOMS */}
      {section === 'rooms' && (
        <div>
          <form
            onSubmit={addRoom}
            className="px-5 py-3 bg-slate-50/70 border-b border-slate-200 flex flex-wrap items-center gap-2"
          >
            <input
              value={rName}
              onChange={(e) => setRName(e.target.value)}
              placeholder="Room name (e.g. LH-305)"
              className="flex-1 min-w-[160px] px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
            />
            <input
              type="number"
              min={10}
              max={500}
              value={rCap}
              onChange={(e) => setRCap(Number(e.target.value))}
              className="w-24 px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
              title="Capacity"
            />
            <label className="flex items-center gap-1 text-xs text-slate-700 px-1">
              <input
                type="checkbox"
                checked={rLab}
                onChange={(e) => setRLab(e.target.checked)}
                className="rounded border-slate-300"
              />
              Lab Room
            </label>
            <button
              type="submit"
              className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium flex items-center gap-1 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" /> Add
            </button>
          </form>

          <div className="divide-y divide-slate-100">
            {rooms.map((r) => (
              <div
                key={r.id}
                className="px-5 py-3 flex items-center justify-between gap-4 hover:bg-slate-50/60 text-sm"
              >
                <div className="flex items-center gap-3">
                  <span className="font-mono text-xs font-semibold text-slate-900">{r.name}</span>
                  <span className="text-xs text-slate-500">Cap: {r.capacity}</span>
                  {r.isLab && (
                    <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-violet-100 text-violet-700">
                      Lab
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onUpdateRooms(rooms.filter((x) => x.id !== r.id))}
                  className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* BATCHES */}
      {section === 'batches' && (
        <div>
          <form
            onSubmit={addBatch}
            className="px-5 py-3 bg-slate-50/70 border-b border-slate-200 flex flex-wrap items-center gap-2"
          >
            <input
              value={bName}
              onChange={(e) => setBName(e.target.value)}
              placeholder="Batch name (e.g. BCA-Sem3)"
              className="flex-1 min-w-[160px] px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
            />
            <input
              type="number"
              min={10}
              max={300}
              value={bSize}
              onChange={(e) => setBSize(Number(e.target.value))}
              className="w-24 px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
              title="Student count"
            />
            <button
              type="submit"
              className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium flex items-center gap-1 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" /> Add
            </button>
          </form>

          <div className="divide-y divide-slate-100">
            {batches.map((b) => (
              <div
                key={b.id}
                className="px-5 py-3 flex items-center justify-between gap-4 hover:bg-slate-50/60 text-sm"
              >
                <div>
                  <span className="font-medium text-slate-900">{b.name}</span>
                  <span className="ml-3 text-xs text-slate-500">{b.size} students</span>
                </div>
                <button
                  type="button"
                  onClick={() => onUpdateBatches(batches.filter((x) => x.id !== b.id))}
                  className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
