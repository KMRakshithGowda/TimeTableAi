# TimetableAI

**TimetableAI** is an academic timetable and exam scheduling platform built for schools, colleges, and university departments. Instead of manually resolving room and faculty conflicts in spreadsheets, coordinators can manage subjects, teachers, classrooms, and batches, enter rules in plain English, generate clash-free weekly and exam schedules, and repair disruptions with human approval.

---

## Core Capabilities

- **College Setup Management** — Add, edit, and remove **Subjects** (with weekly hours and lab flags), **Teachers**, **Classrooms** (with capacities), and **Student Batches** directly from the **Setup** tab, with one-click reset to the default BCA department dataset.
- **Plain-Language Rule Intake** — Enter constraints such as *"Don't schedule Gen AI on Wednesday"*, *"Anirudh Sir only available mornings"*, or *"No labs on Friday afternoon"*. The system parses the rule and displays its structured meaning for confirmation before solving.
- **Clash-Free Timetable Solver** — Schedules weekly theory and lab sessions across `Mon – Sat` while enforcing faculty availability, room capacity, lab-room matching, and pinned/locked slots.
- **Exam Scheduler** — Generates **Semester**, **Midterm**, **University FA**, and **Surprise Test** schedules with configurable start dates, minimum gap days, invigilator assignments, and automatic avoidance of national holidays.
- **Live Disruption Repair** — Handles last-minute changes (e.g., *"Manjunatha Sir is on leave Tuesday"*) by computing a minimal-perturbation `from → to` proposal for review before applying.
- **Independent Verification** — Audits every generated schedule and reports live **Clash Count**, **Quality Score**, **Room Utilization %**, and **Infeasibility Diagnostics** with one-click rule relaxation.
- **Exports & Alerts** — Download schedules as `.CSV`, export exams as `.ICS` calendar files with built-in 24-hour `VALARM` reminders, print cleanly, or copy ready-to-share exam alerts.

---

## Multi-Agent Architecture

TimetableAI coordinates seven specialized roles through a central supervisor pipeline (`src/lib/agents/orchestrator.ts`):

| Agent | Responsibility | Source |
| :--- | :--- | :--- |
| **Supervisor** | Orchestrates workflow routing and state transitions | `src/lib/agents/orchestrator.ts` |
| **Intake** | Collects courses, faculty, rooms, batches, and locked slots | `src/lib/sample-data.ts` |
| **Constraint Extraction** | Parses plain-English rules into hard/soft constraints | `src/lib/agents/constraint-intake.ts` |
| **Data Validation** | Validates room/lab suitability and fetches live public holidays | `src/lib/agents/public-data.ts` |
| **Timetable Planner** | Places weekly classes via deterministic constraint satisfaction | `src/lib/agents/solver.ts` |
| **Exam Planner** | Schedules exams avoiding weekends and public holidays | `src/lib/agents/solver.ts` |
| **Independent Verifier** | Audits zero clashes, calculates metrics, and flags conflicts | `src/lib/agents/verifier.ts` |

*When a disruption is reported, the **Repair Agent** (`src/lib/agents/repair.ts`) proposes minimal slot moves or swaps while preserving unaffected classes.*

---

## Public Data Integrations (Zero-Cost)

- **[Nager.Date Public Holidays API](https://date.nager.at/)** — Fetches national holidays so exam dates automatically skip official holidays.
- **[Hipolabs Universities API](http://universities.hipolabs.com/)** — Powers live institution search in Settings.
- **Optional Gemini API** — Core NLP parsing and constraint solving run with zero API keys required. If you want LLM-assisted rule parsing, add `GEMINI_API_KEY` as an environment variable.

---

## Tech Stack

- **Framework:** Next.js (App Router, TypeScript)
- **Styling:** Tailwind CSS, Lucide Icons
- **Backend:** Next.js Route Handlers (`/api/orchestrate`, `/api/holidays`, `/api/universities`)

---

## Deploy on Vercel

This repository is structured for zero-configuration deployment on **Vercel** (Hobby / Free Tier):

1. Open [vercel.com/new](https://vercel.com/new) and import **`KMRakshithGowda/TimeTableAi`**.
2. Keep the default **Next.js** framework preset, build command (`next build`), and root directory (`./`).
3. *(Optional)* Under **Environment Variables**, add `GEMINI_API_KEY` if you wish to enable Gemini-assisted constraint parsing. Leave it unset to use the built-in zero-cost parser.
4. Click **Deploy**. Your live production URL will be generated automatically on every push to `main`.
