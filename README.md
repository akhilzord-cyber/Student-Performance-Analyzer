# EduPulse AI — Student Performance Analyzer with AI Assistant

A modern, **100% offline-ready** web application built for college exhibitions. Zero installation or internet required—simply open `index.html` in any browser!

## Features
- **Student Registration & Login (Saved Accounts):** Multi-user accounts with salted **SHA-256** password hashing (Web Crypto API). Marks, chat history, target goals, and study timetables persist across logins in browser storage, plus JSON backup export.
- **One-Click Demo Student Login:** Instant **Aarav Menon (B.Tech CS)** sample profile preloaded with 2 exams (`Internal 1` & `Midterm Exam`) and 8 subjects so judges can explore immediately.
- **130+ Built-in Subjects + Custom Subject Typing:** Searchable stream-filtered subject catalog (Core & School, Computer Science & IT, Engineering, Science & Math, Commerce & Business, Arts & Humanities, Labs & Practicals). If a subject isn't listed, simply type its name and save it!
- **Marks Ledger with Custom Max Marks & Attendance:** Add, edit, delete marks with custom max marks (50, 75, 100, 150, 200, etc.), exam tags, exam dates, and optional attendance %. Includes **Bulk CSV Import**, sample CSV template download, and **CSV Export**.
- **Instant Result Lookup & Calculator:** Type any subject (or comma-separated subjects like `DBMS, Python`) to instantly calculate **Total Marks**, **Average**, **Percentage**, and **Grade**.
- **Interactive Charts (Zero CDN Dependencies):**
  - Color-coded Subject-wise Bar Chart with target benchmark line & hover tooltips
  - Exam-to-Exam Progress Trend Line Chart
  - Grade Distribution Donut Chart
  - Strengths Radar Chart
- **Best & Weak Subject Highlights:** Automatically detects strongest subjects and weak subjects (<60%).
- **AI Study Assistant (Offline-Safe + Optional Live Gemini API):** Reads the student's actual saved marks, attendance gaps, and exam trends to give specific guidance. Works 100% offline; optionally paste a Gemini API key in **Settings (⚙)** for live LLM chat with automatic offline fallback.
- **AI Study Timetable Generator:** Builds a weighted 7-day study schedule giving extra 50-minute sessions to weaker subjects, with an interactive progress checklist saved per student.
- **Target Goal & What-If Simulator:** Drag sliders per subject to see live projected Total, Average, Percentage, and estimated GPA against your target %.
- **Printable PDF Report Card:** One-click clean print layout (`Print / Save as PDF`) with summary table, best/weak breakdown, and AI action plan.
- **Light / Dark Mode** and responsive mobile layout.

## How to Run
1. Open the folder: `student-performance-analyzer/`
2. Double-click **`index.html`** in Chrome, Edge, or Firefox (or serve it with VS Code **Live Server**).
3. Click **"Try Demo Student (Aarav Menon)"** for a quick showcase, or click **Create Account** to register your own student profile!

## Project Structure
- `index.html` — Application shell, Auth screen, Dashboard views, Settings modal
- `styles.css` — Modern light/dark design system, responsive layout, print styles
- `subjects.js` — 130+ categorized subjects, exam presets, subject-specific study tips
- `storage.js` — Multi-user auth (SHA-256 salted hashes), marks CRUD, analytics engine, CSV/JSON import & export
- `charts.js` — Custom interactive SVG chart library (Bar, Trend, Donut, Radar) with tooltips
- `ai-engine.js` — Offline smart AI coach, weighted weekly timetable generator, optional Gemini API connector
- `app.js` — UI controller wiring all views and interactive features

## 2-Minute Exhibition Demo Flow
1. On the login screen, click **Try Demo Student (Aarav Menon)**.
2. Show the **Dashboard**: highlight overall Total, Average, Percentage, GPA, and the **Best vs. Weak** cards (*Web Dev / Python* vs. *Discrete Math / Computer Networks*).
3. Open **Marks & Subjects**: type a custom subject (e.g., `"Quantum Computing"`) to prove custom entry works + live percentage preview.
4. Open **Result Lookup**: search `"DBMS"` or `"Python, Networks"` to show instant Total, Average & Percentage calculation.
5. Open **AI Assistant**: click *"Which subjects are weak & how to fix them?"*.
6. Open **Study Timetable**: click **Generate My Timetable** and check off a session (show how weak subjects get the most slots!).
7. Open **What-If Simulator**: drag *Discrete Math* and *Computer Networks* sliders up to watch the target % turn green.
8. Open **Report Card**: click **Print / Save as PDF** to show the polished downloadable report.

## Common Viva Questions & Answers
- **Where is the data stored?** In the browser's `localStorage` under isolated per-user records, with SHA-256 salted password hashing (Web Crypto API) and JSON backup export.
- **How does the AI work without internet?** A rule-based diagnostic analytics engine calculates percentage gaps, exam trends, attendance correlations, and weighted priority scores to generate tailored tips and timetables offline. Optionally, adding a Gemini API key enables live LLM replies with automatic offline fallback.
- **How are weak subjects weighted in the timetable?** Subjects below 45% get a `2.4×` weight multiplier, below 60% get `1.9×`, low attendance (`<75%`) adds `1.2×`, and strong subjects (≥75%) get `0.65×` maintenance slots.
