/**
 * Multi-User Storage & Auth Layer (Offline-Ready)
 * - Uses Web Crypto API (SHA-256 + per-user random salt) for password hashing
 * - Persists accounts, marks, AI chat history, saved timetables, and checklists in localStorage
 * - Provides one-click Demo Student seed data for live exhibition demos
 * - Supports JSON Backup Export/Import and CSV Marks Import/Export
 */
(function () {
  const DB_KEY = "eduai_analyzer_users_v1";
  const SESSION_KEY = "eduai_analyzer_session_v1";
  const SETTINGS_KEY = "eduai_analyzer_settings_v1";

  function generateId(prefix = "id") {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  }

  async function hashPassword(password, salt) {
    const data = new TextEncoder().encode(`${salt}:${password}`);
    if (window.crypto && window.crypto.subtle) {
      const digest = await window.crypto.subtle.digest("SHA-256", data);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
    }
    // Lightweight deterministic fallback for non-secure contexts (e.g. file:// on older browsers)
    let h1 = 0xdeadbeef ^ data.length;
    let h2 = 0x41c6ce57 ^ data.length;
    for (let i = 0; i < data.length; i++) {
      const ch = data[i];
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (h2 >>> 0).toString(16).padStart(8, "0") + (h1 >>> 0).toString(16).padStart(8, "0");
  }

  function loadUsers() {
    try {
      const raw = localStorage.getItem(DB_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  function saveUsers(users) {
    localStorage.setItem(DB_KEY, JSON.stringify(users));
  }

  function getSettings() {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      return raw ? JSON.parse(raw) : { theme: "light", geminiApiKey: "", geminiModel: "gemini-2.5-flash" };
    } catch {
      return { theme: "light", geminiApiKey: "", geminiModel: "gemini-2.5-flash" };
    }
  }

  function saveSettings(partial) {
    const next = { ...getSettings(), ...partial };
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
    return next;
  }

  function createDemoMarks() {
    const now = Date.now();
    return [
      // Internal 1
      { id: generateId("mk"), subject: "Data Structures & Algorithms", category: "Computer Science & IT", marks: 68, maxMarks: 100, exam: "Internal 1", attendance: 84, date: "2026-09-12", updatedAt: now - 9000000 },
      { id: generateId("mk"), subject: "Database Management Systems (DBMS)", category: "Computer Science & IT", marks: 46, maxMarks: 100, exam: "Internal 1", attendance: 71, date: "2026-09-14", updatedAt: now - 8900000 },
      { id: generateId("mk"), subject: "Operating Systems", category: "Computer Science & IT", marks: 55, maxMarks: 100, exam: "Internal 1", attendance: 78, date: "2026-09-16", updatedAt: now - 8800000 },
      { id: generateId("mk"), subject: "Computer Networks", category: "Computer Science & IT", marks: 42, maxMarks: 100, exam: "Internal 1", attendance: 68, date: "2026-09-18", updatedAt: now - 8700000 },
      { id: generateId("mk"), subject: "Web Development", category: "Computer Science & IT", marks: 82, maxMarks: 100, exam: "Internal 1", attendance: 94, date: "2026-09-20", updatedAt: now - 8600000 },
      { id: generateId("mk"), subject: "Discrete Mathematics", category: "Computer Science & IT", marks: 39, maxMarks: 100, exam: "Internal 1", attendance: 64, date: "2026-09-22", updatedAt: now - 8500000 },
      { id: generateId("mk"), subject: "Python Programming", category: "Computer Science & IT", marks: 86, maxMarks: 100, exam: "Internal 1", attendance: 96, date: "2026-09-24", updatedAt: now - 8400000 },
      { id: generateId("mk"), subject: "DBMS Lab", category: "Labs & Practicals", marks: 38, maxMarks: 50, exam: "Internal 1", attendance: 88, date: "2026-09-25", updatedAt: now - 8300000 },

      // Midterm Exam (shows clear upward progress + realistic weak subjects!)
      { id: generateId("mk"), subject: "Data Structures & Algorithms", category: "Computer Science & IT", marks: 78, maxMarks: 100, exam: "Midterm Exam", attendance: 89, date: "2026-10-28", updatedAt: now - 5000000 },
      { id: generateId("mk"), subject: "Database Management Systems (DBMS)", category: "Computer Science & IT", marks: 52, maxMarks: 100, exam: "Midterm Exam", attendance: 74, date: "2026-10-29", updatedAt: now - 4900000 },
      { id: generateId("mk"), subject: "Operating Systems", category: "Computer Science & IT", marks: 66, maxMarks: 100, exam: "Midterm Exam", attendance: 82, date: "2026-10-30", updatedAt: now - 4800000 },
      { id: generateId("mk"), subject: "Computer Networks", category: "Computer Science & IT", marks: 48, maxMarks: 100, exam: "Midterm Exam", attendance: 70, date: "2026-11-01", updatedAt: now - 4700000 },
      { id: generateId("mk"), subject: "Web Development", category: "Computer Science & IT", marks: 91, maxMarks: 100, exam: "Midterm Exam", attendance: 96, date: "2026-11-02", updatedAt: now - 4600000 },
      { id: generateId("mk"), subject: "Discrete Mathematics", category: "Computer Science & IT", marks: 44, maxMarks: 100, exam: "Midterm Exam", attendance: 66, date: "2026-11-03", updatedAt: now - 4500000 },
      { id: generateId("mk"), subject: "Python Programming", category: "Computer Science & IT", marks: 94, maxMarks: 100, exam: "Midterm Exam", attendance: 98, date: "2026-11-04", updatedAt: now - 4400000 },
      { id: generateId("mk"), subject: "DBMS Lab", category: "Labs & Practicals", marks: 43, maxMarks: 50, exam: "Midterm Exam", attendance: 92, date: "2026-11-05", updatedAt: now - 4300000 }
    ];
  }

  async function ensureDemoUser() {
    const users = loadUsers();
    let demo = users.find((u) => u.email === "demo@eduai.college");
    if (!demo) {
      const salt = "eduai_demo_salt_v1";
      const passwordHash = await hashPassword("demo123", salt);
      demo = {
        id: "user_demo_student",
        name: "Aarav Menon",
        email: "demo@eduai.college",
        rollNo: "CS2026-042",
        department: "B.Tech Computer Science",
        targetPct: 85,
        salt,
        passwordHash,
        isDemo: true,
        marks: createDemoMarks(),
        timetable: null,
        chatHistory: [],
        createdAt: new Date().toISOString()
      };
      users.push(demo);
      saveUsers(users);
    }
    return demo;
  }

  async function register({ name, email, password, rollNo = "", department = "General" }) {
    const cleanEmail = (email || "").trim().toLowerCase();
    const cleanName = (name || "").trim();
    if (!cleanName) throw new Error("Please enter your full name.");
    if (!cleanEmail || !cleanEmail.includes("@")) throw new Error("Please enter a valid email address.");
    if (!password || password.length < 4) throw new Error("Password must be at least 4 characters.");

    const users = loadUsers();
    if (users.some((u) => u.email === cleanEmail)) {
      throw new Error("An account with this email already exists. Please log in.");
    }

    const salt = generateId("salt");
    const passwordHash = await hashPassword(password, salt);
    const user = {
      id: generateId("user"),
      name: cleanName,
      email: cleanEmail,
      rollNo: (rollNo || "").trim(),
      department: (department || "General").trim(),
      targetPct: 85,
      salt,
      passwordHash,
      isDemo: false,
      marks: [],
      timetable: null,
      chatHistory: [],
      createdAt: new Date().toISOString()
    };

    users.push(user);
    saveUsers(users);
    localStorage.setItem(SESSION_KEY, user.id);
    return sanitize(user);
  }

  async function login({ email, password }) {
    const cleanEmail = (email || "").trim().toLowerCase();
    const users = loadUsers();
    const user = users.find((u) => u.email === cleanEmail);
    if (!user) throw new Error("No account found for this email. Try registering first!");
    const hash = await hashPassword(password || "", user.salt);
    if (hash !== user.passwordHash) throw new Error("Incorrect password. Please try again.");
    localStorage.setItem(SESSION_KEY, user.id);
    return sanitize(user);
  }

  async function loginDemo() {
    const demo = await ensureDemoUser();
    localStorage.setItem(SESSION_KEY, demo.id);
    return sanitize(demo);
  }

  function logout() {
    localStorage.removeItem(SESSION_KEY);
  }

  function sanitize(user) {
    if (!user) return null;
    const { passwordHash, salt, ...safe } = user;
    return JSON.parse(JSON.stringify(safe));
  }

  function getCurrentUser() {
    const id = localStorage.getItem(SESSION_KEY);
    if (!id) return null;
    const users = loadUsers();
    const user = users.find((u) => u.id === id);
    return user ? sanitize(user) : null;
  }

  function updateCurrentUser(mutator) {
    const id = localStorage.getItem(SESSION_KEY);
    if (!id) return null;
    const users = loadUsers();
    const idx = users.findIndex((u) => u.id === id);
    if (idx === -1) return null;
    const updated = mutator(JSON.parse(JSON.stringify(users[idx])));
    users[idx] = updated;
    saveUsers(users);
    return sanitize(updated);
  }

  function addMark(entry) {
    const meta = window.findSubjectMeta(entry.subject);
    const marksVal = Number(entry.marks);
    const maxVal = Number(entry.maxMarks || meta.defaultMax || 100);
    if (!entry.subject || !entry.subject.trim()) throw new Error("Please enter or select a subject name.");
    if (Number.isNaN(maxVal) || maxVal <= 0) throw new Error("Max marks must be greater than 0.");
    if (Number.isNaN(marksVal) || marksVal < 0 || marksVal > maxVal) {
      throw new Error(`Marks must be between 0 and ${maxVal}.`);
    }
    const attendance = entry.attendance === "" || entry.attendance == null ? null : Math.max(0, Math.min(100, Number(entry.attendance)));

    const record = {
      id: generateId("mk"),
      subject: entry.subject.trim(),
      category: entry.category || meta.category,
      isCustom: Boolean(meta.isCustom),
      marks: Math.round(marksVal * 100) / 100,
      maxMarks: Math.round(maxVal * 100) / 100,
      exam: (entry.exam || "Midterm Exam").trim(),
      attendance,
      date: entry.date || new Date().toISOString().slice(0, 10),
      updatedAt: Date.now()
    };

    return updateCurrentUser((u) => {
      u.marks = [...(u.marks || []), record];
      return u;
    });
  }

  function updateMark(markId, entry) {
    const meta = window.findSubjectMeta(entry.subject);
    const marksVal = Number(entry.marks);
    const maxVal = Number(entry.maxMarks || 100);
    if (!entry.subject || !entry.subject.trim()) throw new Error("Please enter a subject name.");
    if (Number.isNaN(maxVal) || maxVal <= 0) throw new Error("Max marks must be greater than 0.");
    if (Number.isNaN(marksVal) || marksVal < 0 || marksVal > maxVal) {
      throw new Error(`Marks must be between 0 and ${maxVal}.`);
    }
    const attendance = entry.attendance === "" || entry.attendance == null ? null : Math.max(0, Math.min(100, Number(entry.attendance)));

    return updateCurrentUser((u) => {
      u.marks = (u.marks || []).map((m) =>
        m.id === markId
          ? {
              ...m,
              subject: entry.subject.trim(),
              category: entry.category || meta.category,
              marks: Math.round(marksVal * 100) / 100,
              maxMarks: Math.round(maxVal * 100) / 100,
              exam: (entry.exam || m.exam || "Midterm Exam").trim(),
              attendance,
              date: entry.date || m.date,
              updatedAt: Date.now()
            }
          : m
      );
      return u;
    });
  }

  function deleteMark(markId) {
    return updateCurrentUser((u) => {
      u.marks = (u.marks || []).filter((m) => m.id !== markId);
      return u;
    });
  }

  function clearMarks() {
    return updateCurrentUser((u) => {
      u.marks = [];
      return u;
    });
  }

  function saveMarksBulk(rows) {
    let added = 0;
    const user = updateCurrentUser((u) => {
      const nextMarks = [...(u.marks || [])];
      rows.forEach((row) => {
        const subject = (row.subject || "").trim();
        const marks = Number(row.marks);
        const maxMarks = Number(row.maxMarks || 100);
        if (!subject || Number.isNaN(marks) || Number.isNaN(maxMarks) || maxMarks <= 0 || marks < 0 || marks > maxMarks) return;
        const meta = window.findSubjectMeta(subject);
        nextMarks.push({
          id: generateId("mk"),
          subject,
          category: row.category || meta.category,
          isCustom: Boolean(meta.isCustom),
          marks: Math.round(marks * 100) / 100,
          maxMarks: Math.round(maxMarks * 100) / 100,
          exam: (row.exam || "Imported Exam").trim(),
          attendance: row.attendance === "" || row.attendance == null || Number.isNaN(Number(row.attendance))
            ? null
            : Math.max(0, Math.min(100, Number(row.attendance))),
          date: row.date || new Date().toISOString().slice(0, 10),
          updatedAt: Date.now()
        });
        added++;
      });
      u.marks = nextMarks;
      return u;
    });
    return { user, added };
  }

  function saveTimetable(timetable) {
    return updateCurrentUser((u) => {
      u.timetable = timetable;
      return u;
    });
  }

  function saveChatHistory(chatHistory) {
    return updateCurrentUser((u) => {
      u.chatHistory = chatHistory.slice(-40);
      return u;
    });
  }

  function updateProfile(fields) {
    return updateCurrentUser((u) => {
      if (fields.name != null && fields.name.trim()) u.name = fields.name.trim();
      if (fields.rollNo != null) u.rollNo = fields.rollNo.trim();
      if (fields.department != null) u.department = fields.department.trim();
      if (fields.targetPct != null) u.targetPct = Math.max(40, Math.min(100, Number(fields.targetPct) || 85));
      return u;
    });
  }

  function resetDemoData() {
    return updateCurrentUser((u) => {
      u.marks = createDemoMarks();
      u.timetable = null;
      u.chatHistory = [];
      u.targetPct = 85;
      return u;
    });
  }

  function exportAccountBackup() {
    const user = getCurrentUser();
    if (!user) return null;
    return JSON.stringify({ app: "EduPulse AI Student Performance Analyzer", version: 1, exportedAt: new Date().toISOString(), profile: user }, null, 2);
  }

  function importMarksFromCSV(csvText) {
    const lines = csvText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) throw new Error("CSV file is empty.");

    const parseLine = (line) => {
      const out = [];
      let cur = "";
      let inQuotes = false;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"') {
          inQuotes = !inQuotes;
        } else if (ch === "," && !inQuotes) {
          out.push(cur.trim());
          cur = "";
        } else {
          cur += ch;
        }
      }
      out.push(cur.trim());
      return out;
    };

    const headers = parseLine(lines[0]).map((h) => h.toLowerCase());
    const hasHeader = headers.some((h) => ["subject", "marks", "score", "exam", "max", "maxmarks", "attendance"].some((k) => h.includes(k)));
    const startIdx = hasHeader ? 1 : 0;

    const col = (keywords, fallback) => {
      if (!hasHeader) return fallback;
      const idx = headers.findIndex((h) => keywords.some((k) => h.includes(k)));
      return idx !== -1 ? idx : -1;
    };

    const subjectIdx = col(["subject", "course", "name"], 0);
    const marksIdx = col(["marks", "obtained", "score"], 1);
    const maxIdx = col(["max", "total", "out of"], 2);
    const examIdx = col(["exam", "term", "semester", "test"], 3);
    const attIdx = col(["attendance", "att"], 4);

    const rows = [];
    for (let i = startIdx; i < lines.length; i++) {
      const parts = parseLine(lines[i]);
      if (parts.length < 2) continue;
      rows.push({
        subject: subjectIdx >= 0 ? parts[subjectIdx] : "",
        marks: marksIdx >= 0 ? parts[marksIdx] : "",
        maxMarks: maxIdx >= 0 && parts[maxIdx] ? parts[maxIdx] : 100,
        exam: examIdx >= 0 && parts[examIdx] ? parts[examIdx] : "Imported Exam",
        attendance: attIdx >= 0 && parts[attIdx] ? parts[attIdx] : null
      });
    }

    if (rows.length === 0) throw new Error("No valid mark rows found. Use columns: Subject,Marks,MaxMarks,Exam,Attendance");
    return saveMarksBulk(rows);
  }

  function exportMarksToCSV(marks) {
    const header = "Subject,Marks,MaxMarks,Percentage,Exam,Attendance,Date";
    const rows = marks.map((m) => {
      const pct = m.maxMarks ? ((m.marks / m.maxMarks) * 100).toFixed(2) : "0.00";
      const safeSub = `"${String(m.subject).replace(/"/g, '""')}"`;
      const safeExam = `"${String(m.exam).replace(/"/g, '""')}"`;
      return `${safeSub},${m.marks},${m.maxMarks},${pct},${safeExam},${m.attendance ?? ""},${m.date || ""}`;
    });
    return [header, ...rows].join("\n");
  }

  /**
   * Analytics calculation helper (reused by Dashboard, Charts, Search Lookup, AI, Report Card)
   */
  function getGradeInfo(pct) {
    if (pct >= 90) return { grade: "A+", gpa: 10, label: "Outstanding", tier: "excellent", color: "#10b981" };
    if (pct >= 80) return { grade: "A", gpa: 9, label: "Distinction", tier: "excellent", color: "#059669" };
    if (pct >= 70) return { grade: "B+", gpa: 8, label: "First Class", tier: "good", color: "#6366f1" };
    if (pct >= 60) return { grade: "B", gpa: 7, label: "Good", tier: "good", color: "#4f46e5" };
    if (pct >= 50) return { grade: "C", gpa: 6, label: "Needs Focus", tier: "average", color: "#f59e0b" };
    if (pct >= 40) return { grade: "D", gpa: 5, label: "Weak", tier: "weak", color: "#f97316" };
    return { grade: "F", gpa: 0, label: "At Risk", tier: "risk", color: "#ef4444" };
  }

  function computeAnalytics(marks) {
    if (!marks || marks.length === 0) {
      return {
        count: 0,
        uniqueSubjects: 0,
        totalMarks: 0,
        totalMax: 0,
        averageMarks: 0,
        percentage: 0,
        averageSubjectPct: 0,
        gpa: 0,
        gradeInfo: getGradeInfo(0),
        avgAttendance: null,
        subjectSummaries: [],
        bestSubjects: [],
        weakSubjects: [],
        examTrends: [],
        gradeDistribution: []
      };
    }

    const totalMarks = marks.reduce((s, m) => s + Number(m.marks), 0);
    const totalMax = marks.reduce((s, m) => s + Number(m.maxMarks), 0);
    const percentage = totalMax > 0 ? (totalMarks / totalMax) * 100 : 0;
    const averageMarks = totalMarks / marks.length;
    const averageSubjectPct =
      marks.reduce((s, m) => s + (m.maxMarks > 0 ? (m.marks / m.maxMarks) * 100 : 0), 0) / marks.length;

    const attEntries = marks.filter((m) => m.attendance != null && !Number.isNaN(Number(m.attendance)));
    const avgAttendance = attEntries.length
      ? attEntries.reduce((s, m) => s + Number(m.attendance), 0) / attEntries.length
      : null;

    // Group by subject
    const bySubject = new Map();
    marks.forEach((m) => {
      const key = m.subject.trim().toLowerCase();
      if (!bySubject.has(key)) {
        bySubject.set(key, {
          subject: m.subject.trim(),
          category: m.category || window.findSubjectMeta(m.subject).category,
          entries: []
        });
      }
      bySubject.get(key).entries.push(m);
    });

    const subjectSummaries = Array.from(bySubject.values()).map((group) => {
      const sTotal = group.entries.reduce((s, e) => s + Number(e.marks), 0);
      const sMax = group.entries.reduce((s, e) => s + Number(e.maxMarks), 0);
      const sPct = sMax > 0 ? (sTotal / sMax) * 100 : 0;
      const sAvg = sTotal / group.entries.length;
      const sAtts = group.entries.filter((e) => e.attendance != null);
      const sAtt = sAtts.length ? sAtts.reduce((s, e) => s + Number(e.attendance), 0) / sAtts.length : null;
      const sorted = [...group.entries].sort((a, b) => (a.date || "").localeCompare(b.date || "") || a.updatedAt - b.updatedAt);
      const latest = sorted[sorted.length - 1];
      const prev = sorted.length > 1 ? sorted[sorted.length - 2] : null;
      const trend = prev
        ? ((latest.marks / latest.maxMarks) - (prev.marks / prev.maxMarks)) * 100
        : null;
      return {
        subject: group.subject,
        category: group.category,
        count: group.entries.length,
        totalMarks: round2(sTotal),
        totalMax: round2(sMax),
        averageMarks: round2(sAvg),
        percentage: round2(sPct),
        attendance: sAtt != null ? round2(sAtt) : null,
        latestMarks: latest.marks,
        latestMax: latest.maxMarks,
        latestExam: latest.exam,
        trend: trend != null ? round2(trend) : null,
        gradeInfo: getGradeInfo(sPct)
      };
    });

    subjectSummaries.sort((a, b) => b.percentage - a.percentage);

    const bestSubjects = subjectSummaries.filter((s) => s.percentage >= 75).slice(0, 3);
    if (bestSubjects.length === 0 && subjectSummaries.length > 0) {
      bestSubjects.push(subjectSummaries[0]);
    }

    const weakSubjects = [...subjectSummaries]
      .sort((a, b) => a.percentage - b.percentage)
      .filter((s) => s.percentage < 60);
    if (weakSubjects.length === 0 && subjectSummaries.length > 1) {
      // Show lowest subject as improvement opportunity if all are >= 60
      const lowest = subjectSummaries[subjectSummaries.length - 1];
      if (lowest.percentage < 85) weakSubjects.push(lowest);
    }

    // Group by exam for trend chart
    const byExam = new Map();
    marks.forEach((m) => {
      const key = m.exam || "General";
      if (!byExam.has(key)) {
        byExam.set(key, { exam: key, total: 0, max: 0, count: 0, minDate: m.date || "9999-99-99", entries: [] });
      }
      const g = byExam.get(key);
      g.total += Number(m.marks);
      g.max += Number(m.maxMarks);
      g.count += 1;
      if (m.date && m.date < g.minDate) g.minDate = m.date;
      g.entries.push(m);
    });

    const examTrends = Array.from(byExam.values())
      .map((g) => ({
        exam: g.exam,
        totalMarks: round2(g.total),
        totalMax: round2(g.max),
        averageMarks: round2(g.total / g.count),
        percentage: round2(g.max > 0 ? (g.total / g.max) * 100 : 0),
        count: g.count,
        date: g.minDate
      }))
      .sort((a, b) => a.date.localeCompare(b.date) || a.exam.localeCompare(b.exam));

    // Grade distribution across subject summaries
    const buckets = [
      { label: "A+ / A (80–100%)", count: 0, color: "#10b981" },
      { label: "B+ / B (60–79%)", count: 0, color: "#6366f1" },
      { label: "C (50–59%)", count: 0, color: "#f59e0b" },
      { label: "D / F (<50%)", count: 0, color: "#ef4444" }
    ];
    subjectSummaries.forEach((s) => {
      if (s.percentage >= 80) buckets[0].count++;
      else if (s.percentage >= 60) buckets[1].count++;
      else if (s.percentage >= 50) buckets[2].count++;
      else buckets[3].count++;
    });

    const avgGpa = subjectSummaries.reduce((s, x) => s + x.gradeInfo.gpa, 0) / subjectSummaries.length;

    return {
      count: marks.length,
      uniqueSubjects: subjectSummaries.length,
      totalMarks: round2(totalMarks),
      totalMax: round2(totalMax),
      averageMarks: round2(averageMarks),
      percentage: round2(percentage),
      averageSubjectPct: round2(averageSubjectPct),
      gpa: round2(avgGpa),
      gradeInfo: getGradeInfo(percentage),
      avgAttendance: avgAttendance != null ? round2(avgAttendance) : null,
      subjectSummaries,
      bestSubjects,
      weakSubjects,
      examTrends,
      gradeDistribution: buckets
    };
  }

  function round2(n) {
    return Math.round((Number(n) || 0) * 100) / 100;
  }

  window.StorageAPI = {
    getSettings,
    saveSettings,
    register,
    login,
    loginDemo,
    logout,
    getCurrentUser,
    addMark,
    updateMark,
    deleteMark,
    clearMarks,
    saveTimetable,
    saveChatHistory,
    updateProfile,
    resetDemoData,
    exportAccountBackup,
    importMarksFromCSV,
    exportMarksToCSV,
    getGradeInfo,
    computeAnalytics,
    round2
  };
})();
