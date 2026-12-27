/**
 * Smart AI Study Assistant & Timetable Generator
 * - Offline-safe by default: deeply analyzes the student's actual marks, weak subjects,
 *   attendance gaps, exam trends, and target goals to give specific, actionable guidance.
 * - Optional Live Gemini API upgrade: if the student adds their Gemini API key in Settings
 *   and is online, queries are answered by Gemini with full student marks context, and
 *   automatically fall back to the offline AI engine if Wi-Fi drops.
 */
(function () {
  const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

  const TIME_WINDOWS = {
    morning: ["06:00 AM", "07:00 AM", "08:00 AM", "05:00 PM", "06:30 PM", "08:00 PM"],
    afternoon: ["02:00 PM", "03:00 PM", "04:00 PM", "05:30 PM", "07:00 PM", "08:30 PM"],
    evening: ["05:00 PM", "06:00 PM", "07:15 PM", "08:30 PM", "09:30 PM", "10:15 PM"],
    balanced: ["06:30 AM", "05:00 PM", "06:15 PM", "07:30 PM", "08:30 PM", "09:15 PM"]
  };

  function getTipsForSubject(subject) {
    const meta = window.findSubjectMeta(subject);
    return window.SUBJECT_TIPS[meta.category] || window.SUBJECT_TIPS["Core & School"];
  }

  function pickFocusActivity(subject, pct, slotIndex) {
    if (pct < 45) {
      const steps = [
        "Core fundamentals & concept rebuilding",
        "Worked examples & step-by-step practice",
        "Error log review & basics quiz",
        "Active recall flashcards + formula drill"
      ];
      return steps[slotIndex % steps.length];
    }
    if (pct < 60) {
      const steps = [
        "Weak chapter deep-dive & summary notes",
        "Timed past-paper question practice",
        "Doubt clearing & tricky problem drill",
        "Quick recall test & mistake checklist"
      ];
      return steps[slotIndex % steps.length];
    }
    if (pct < 75) {
      const steps = [
        "Speed & accuracy problem set",
        "Concept revision & short notes",
        "Mock questions targeting 85%+"
      ];
      return steps[slotIndex % steps.length];
    }
    const steps = [
      "Maintenance revision & quick quiz",
      "High-weightage mock practice",
      "Summary review to stay at the top"
    ];
    return steps[slotIndex % steps.length];
  }

  /**
   * Generates a personalized weekly study timetable prioritizing weaker subjects.
   */
  function generateTimetable(user, options = {}) {
    const analytics = window.StorageAPI.computeAnalytics(user.marks || []);
    const subjects = analytics.subjectSummaries;
    if (!subjects || subjects.length === 0) {
      throw new Error("Add at least one subject mark before generating a personalized timetable.");
    }

    const dailyHours = Math.max(1, Math.min(6, Number(options.dailyHours) || 3));
    const preference = options.preference || "evening";
    const includeWeekendLight = options.weekendLight !== false;
    const focusMode = options.focusMode || "weak-first"; // weak-first | balanced | exam-sprint

    // Calculate priority weight per subject (lower score -> much higher study weight)
    const weighted = subjects.map((s) => {
      let gap = Math.max(8, 100 - s.percentage);
      if (focusMode === "weak-first") {
        if (s.percentage < 45) gap *= 2.4;
        else if (s.percentage < 60) gap *= 1.9;
        else if (s.percentage < 75) gap *= 1.25;
        else gap *= 0.65;
      } else if (focusMode === "exam-sprint") {
        if (s.percentage < 55) gap *= 2.0;
        else gap *= 1.15;
      }
      if (s.attendance != null && s.attendance < 75) gap *= 1.2;
      return {
        ...s,
        weight: gap,
        priority: s.percentage < 50 ? "High" : s.percentage < 65 ? "Medium" : "Low",
        allocatedSessions: 0
      };
    });

    const totalWeight = weighted.reduce((sum, w) => sum + w.weight, 0);
    const totalSlots = DAYS.reduce((acc, day) => {
      const isSun = day === "Sunday";
      return acc + (isSun && includeWeekendLight ? Math.max(1, Math.min(2, dailyHours)) : dailyHours);
    }, 0);

    // Proportional allocation ensuring weak subjects get majority and every subject gets at least 1 slot if room
    const pool = [];
    let assigned = 0;
    weighted.forEach((w) => {
      const raw = (w.weight / totalWeight) * totalSlots;
      w.allocatedSessions = Math.max(totalSlots >= weighted.length ? 1 : 0, Math.round(raw));
      assigned += w.allocatedSessions;
    });

    // Normalize exact count to totalSlots
    const sortedByWeak = [...weighted].sort((a, b) => a.percentage - b.percentage);
    while (assigned > totalSlots) {
      const candidate = [...weighted].sort((a, b) => b.allocatedSessions - a.allocatedSessions || b.percentage - a.percentage)[0];
      if (candidate.allocatedSessions > 0) {
        candidate.allocatedSessions--;
        assigned--;
      } else break;
    }
    let idxAdd = 0;
    while (assigned < totalSlots) {
      sortedByWeak[idxAdd % sortedByWeak.length].allocatedSessions++;
      assigned++;
      idxAdd++;
    }

    // Spread sessions across the week avoiding back-to-back identical subjects on the same day
    weighted.forEach((w) => {
      for (let i = 0; i < w.allocatedSessions; i++) {
        pool.push({ subject: w.subject, percentage: w.percentage, priority: w.priority, category: w.category });
      }
    });

    // Interleave strongest/weakest smoothly while keeping priority high
    const weakPool = pool.filter((p) => p.priority === "High");
    const medPool = pool.filter((p) => p.priority === "Medium");
    const lowPool = pool.filter((p) => p.priority === "Low");
    const orderedPool = [];
    while (weakPool.length || medPool.length || lowPool.length) {
      if (weakPool.length) orderedPool.push(weakPool.shift());
      if (weakPool.length) orderedPool.push(weakPool.shift());
      if (medPool.length) orderedPool.push(medPool.shift());
      if (lowPool.length) orderedPool.push(lowPool.shift());
    }

    const startTimes = TIME_WINDOWS[preference] || TIME_WINDOWS.evening;
    const subjectCounters = {};
    let cursor = 0;
    const days = DAYS.map((day, dIdx) => {
      const isSun = day === "Sunday";
      const slotsForDay = isSun && includeWeekendLight ? Math.max(1, Math.min(2, dailyHours)) : dailyHours;
      const sessions = [];
      const usedToday = new Set();

      for (let s = 0; s < slotsForDay; s++) {
        if (cursor >= orderedPool.length) break;
        let pickIdx = cursor;
        // Avoid repeating same subject same day when another exists
        for (let scan = cursor; scan < Math.min(orderedPool.length, cursor + 6); scan++) {
          if (!usedToday.has(orderedPool[scan].subject)) {
            pickIdx = scan;
            break;
          }
        }
        const [item] = orderedPool.splice(pickIdx, 1);
        usedToday.add(item.subject);
        const count = subjectCounters[item.subject] || 0;
        subjectCounters[item.subject] = count + 1;

        sessions.push({
          id: `tt_${dIdx}_${s}_${Math.random().toString(36).slice(2, 6)}`,
          time: startTimes[s % startTimes.length],
          durationMins: 50,
          subject: item.subject,
          percentage: item.percentage,
          priority: item.priority,
          activity: isSun && includeWeekendLight
            ? "Weekly self-test & error review"
            : pickFocusActivity(item.subject, item.percentage, count),
          completed: false
        });
      }
      return { day, isLight: isSun && includeWeekendLight, sessions };
    });

    const summary = weighted
      .sort((a, b) => a.percentage - b.percentage)
      .map((w) => ({
        subject: w.subject,
        percentage: w.percentage,
        priority: w.priority,
        sessions: w.allocatedSessions,
        hours: Math.round(((w.allocatedSessions * 50) / 60) * 10) / 10
      }));

    return {
      generatedAt: new Date().toISOString(),
      dailyHours,
      preference,
      focusMode,
      weekendLight: includeWeekendLight,
      totalSessions: summary.reduce((s, x) => s + x.sessions, 0),
      totalHours: Math.round(summary.reduce((s, x) => s + x.hours, 0) * 10) / 10,
      subjectAllocation: summary,
      days
    };
  }

  function buildStudentContext(user) {
    const a = window.StorageAPI.computeAnalytics(user.marks || []);
    const lines = [
      `Student: ${user.name} (${user.department || "General"})`,
      `Target Percentage: ${user.targetPct || 85}%`,
      `Overall: ${a.totalMarks}/${a.totalMax} marks | ${a.percentage}% | Average: ${a.averageMarks} | Grade: ${a.gradeInfo.grade} (${a.gradeInfo.label}) | Est. GPA: ${a.gpa}/10`,
      a.avgAttendance != null ? `Average Attendance: ${a.avgAttendance}%` : `Attendance: Not recorded`,
      `Subjects Breakdown:`
    ];
    a.subjectSummaries.forEach((s) => {
      lines.push(
        `- ${s.subject}: ${s.percentage}% (${s.totalMarks}/${s.totalMax}, avg ${s.averageMarks}, grade ${s.gradeInfo.grade}${s.attendance != null ? `, att ${s.attendance}%` : ""}${s.trend != null ? `, trend ${s.trend >= 0 ? "+" : ""}${s.trend}%` : ""})`
      );
    });
    if (a.examTrends.length > 1) {
      lines.push(`Exam Trends: ` + a.examTrends.map((e) => `${e.exam}: ${e.percentage}%`).join(" -> "));
    }
    return lines.join("\n");
  }

  /**
   * Smart Offline AI Response Engine
   */
  function generateOfflineResponse(user, question) {
    const q = (question || "").toLowerCase().trim();
    const a = window.StorageAPI.computeAnalytics(user.marks || []);

    if (a.count === 0) {
      return `Hi **${user.name.split(" ")[0]}**! I'm your AI Study Assistant. You haven't added any marks yet—head to **Marks & Subjects** to enter your scores (or import a CSV), and I'll instantly analyze your weak & strong areas, calculate improvement targets, and build a custom study timetable for you!`;
    }

    const target = Number(user.targetPct || 85);
    const neededMarks = Math.max(0, Math.round(((target / 100) * a.totalMax - a.totalMarks) * 10) / 10);
    const weakList = a.subjectSummaries.filter((s) => s.percentage < 60).sort((x, y) => x.percentage - y.percentage);
    const strongList = a.subjectSummaries.filter((s) => s.percentage >= 75).sort((x, y) => y.percentage - x.percentage);
    const lowAtt = a.subjectSummaries.filter((s) => s.attendance != null && s.attendance < 75);

    // Check if user asks about a specific subject they have
    const mentionedSubject = a.subjectSummaries.find(
      (s) =>
        q.includes(s.subject.toLowerCase()) ||
        s.subject
          .toLowerCase()
          .split(/[^a-z0-9]+/)
          .some((tok) => tok.length >= 4 && q.includes(tok))
    );

    // 1. Timetable / schedule request
    if (/(timetable|schedule|routine|study plan|planner|time table)/.test(q)) {
      const topWeak = weakList.length ? weakList.slice(0, 3) : a.subjectSummaries.slice(-2).reverse();
      const lines = [
        `Here's my recommended weekly priority strategy based on your **${a.percentage}%** overall score:`,
        "",
        ...topWeak.map((s, i) => `**${i + 1}. ${s.subject} (${s.percentage}% — ${s.gradeInfo.label})**\n- Allocate **${s.percentage < 50 ? "5–6" : "3–4"} focused 50-min sessions/week**\n- Strategy: ${getTipsForSubject(s.subject)[0]}`),
        "",
        `Click the **Generate Study Timetable** button on the right (or open **Study Timetable**) to auto-build and save your full 7-day interactive checklist!`
      ];
      return lines.join("\n");
    }

    // 2. Specific subject query
    if (mentionedSubject) {
      const tips = getTipsForSubject(mentionedSubject.subject);
      const gapToTarget = Math.max(0, Math.round(target - mentionedSubject.percentage));
      const trendMsg =
        mentionedSubject.trend != null
          ? mentionedSubject.trend >= 0
            ? `Your latest exam trend is **+${mentionedSubject.trend}%** — nice momentum!`
            : `Your latest exam dropped by **${mentionedSubject.trend}%** — let's reverse that this week.`
          : "";
      return [
        `### ${mentionedSubject.subject} Breakdown`,
        `- **Score:** ${mentionedSubject.totalMarks} / ${mentionedSubject.totalMax} (**${mentionedSubject.percentage}%** • Grade **${mentionedSubject.gradeInfo.grade}**)`,
        `- **Average:** ${mentionedSubject.averageMarks} per entry`,
        mentionedSubject.attendance != null ? `- **Attendance:** ${mentionedSubject.attendance}% ${mentionedSubject.attendance < 75 ? "⚠️ (Below 75% safe threshold!)" : "✅"}` : "",
        trendMsg ? `- ${trendMsg}` : "",
        gapToTarget > 0
          ? `- To hit your **${target}%** goal, aim to gain **+${gapToTarget}%** in the next exam.`
          : `- You're already beating your **${target}%** target here! Keep doing light revision.`,
        "",
        `**Action Plan for ${mentionedSubject.subject}:**`,
        ...tips.map((t, i) => `${i + 1}. ${t}`)
      ]
        .filter(Boolean)
        .join("\n");
    }

    // 3. Target / GPA / how to reach X%
    const numMatch = q.match(/(\d{2,3})\s*%/);
    if (/(target|goal|reach|raise|boost|score|gpa|improve.*overall|how much)/.test(q) || numMatch) {
      const desired = numMatch ? Math.min(100, Math.max(40, Number(numMatch[1]))) : target;
      const diffMarks = Math.round(((desired / 100) * a.totalMax - a.totalMarks) * 10) / 10;
      const focusSubjects = (weakList.length ? weakList : [...a.subjectSummaries].reverse()).slice(0, 3);
      if (diffMarks <= 0) {
        return `You're already at **${a.percentage}%**, which exceeds **${desired}%**! 🎉\n\nTo push even higher (say **${Math.min(98, Math.round(a.percentage + 5))}%**), focus on raising **${focusSubjects.map((s) => `${s.subject} (${s.percentage}%)`).join(", ")}**.`;
      }
      const perSubGain = Math.ceil(diffMarks / focusSubjects.length);
      return [
        `### Goal Analysis: Reaching **${desired}%**`,
        `- Current score: **${a.totalMarks} / ${a.totalMax} (${a.percentage}%)** • Est. GPA: **${a.gpa}/10**`,
        `- Total extra marks needed across exams: **+${diffMarks} marks**`,
        "",
        `**Fastest path to +${diffMarks} marks** (focus on subjects with the biggest room to grow):`,
        ...focusSubjects.map(
          (s) => `- **${s.subject}** (${s.percentage}%): aim for **+${Math.min(perSubGain, Math.round(s.totalMax - s.totalMarks))} marks** next cycle`
        ),
        "",
        `Try the **What-If Simulator** tab to drag sliders and test exact mark combinations live!`
      ].join("\n");
    }

    // 4. Weak subjects / improve marks
    if (/(weak|low|worst|risk|fail|improve|drop|struggl)/.test(q)) {
      if (weakList.length === 0) {
        const lowest = [...a.subjectSummaries].sort((x, y) => x.percentage - y.percentage)[0];
        return `Great news—you don't have any subjects below 60%! Your lowest subject is **${lowest.subject}** at **${lowest.percentage}%**. Spend 2 extra revision sessions on it this week to turn it into a 80%+ strength.`;
      }
      const items = weakList.map((s) => {
        const tip = getTipsForSubject(s.subject)[0];
        const attWarn = s.attendance != null && s.attendance < 75 ? ` *(Attendance is only ${s.attendance}% — attend every lecture!)*` : "";
        return `- **${s.subject} — ${s.percentage}% (${s.gradeInfo.label})**${attWarn}\n  - Tip: ${tip}`;
      });
      return [
        `I found **${weakList.length} subject${weakList.length > 1 ? "s" : ""} needing priority attention** (below 60%):`,
        "",
        ...items,
        "",
        `Want me to build a **weekly study timetable** weighted heavily toward these? Just click **Generate Timetable**!`
      ].join("\n");
    }

    // 5. Strong / best subjects
    if (/(best|strong|top|highest|strength|good)/.test(q)) {
      const top = strongList.length ? strongList : a.subjectSummaries.slice(0, 2);
      return [
        `### Your Top Strengths`,
        ...top.map((s) => `- **${s.subject}** — **${s.percentage}%** (${s.totalMarks}/${s.totalMax}, Grade **${s.gradeInfo.grade}**)`),
        "",
        `Keep these sharp with **1 short maintenance review per week** so you can shift ~65% of your study energy to weaker subjects.`
      ].join("\n");
    }

    // 6. Attendance question
    if (/(attendance|class|absent|bunk|present)/.test(q)) {
      if (a.avgAttendance == null) {
        return `You haven't added attendance percentages to your subjects yet. Edit any mark in **Marks & Subjects** to log attendance and I'll detect how it impacts your scores!`;
      }
      if (lowAtt.length === 0) {
        return `Awesome discipline! Your average attendance is **${a.avgAttendance}%** and every subject is safely at or above 75%.`;
      }
      return [
        `### Attendance Alert (Avg: ${a.avgAttendance}%)`,
        `These subjects are below **75%**, which strongly correlates with lower marks:`,
        ...lowAtt.map((s) => `- **${s.subject}**: **${s.attendance}%** attendance | **${s.percentage}%** marks`),
        "",
        `Attending the next 2 weeks consistently can boost both your **internal marks** and concept clarity.`
      ].join("\n");
    }

    // 7. Default holistic summary
    const trendSummary =
      a.examTrends.length >= 2
        ? (() => {
            const first = a.examTrends[0];
            const last = a.examTrends[a.examTrends.length - 1];
            const diff = Math.round((last.percentage - first.percentage) * 10) / 10;
            return `📈 **Exam Trend:** ${first.exam} (**${first.percentage}%**) → ${last.exam} (**${last.percentage}%**) (**${diff >= 0 ? "+" : ""}${diff}%** ${diff >= 0 ? "improvement!" : "drop—let's bounce back!"})`;
          })()
        : `Add a second exam (like *Midterm* or *Final Exam*) to unlock trend tracking.`;

    return [
      `### Live Analysis for ${user.name.split(" ")[0]}`,
      `- **Overall Score:** ${a.totalMarks} / ${a.totalMax} (**${a.percentage}%**) • Average: **${a.averageMarks}** • Grade: **${a.gradeInfo.grade}** (${a.gradeInfo.label})`,
      `- **Strongest Subject:** ${a.subjectSummaries[0].subject} (**${a.subjectSummaries[0].percentage}%**)`,
      `- **Weakest Subject:** ${a.subjectSummaries[a.subjectSummaries.length - 1].subject} (**${a.subjectSummaries[a.subjectSummaries.length - 1].percentage}%**)`,
      `- ${trendSummary}`,
      neededMarks > 0
        ? `- **Goal Check:** You need **+${neededMarks} total marks** to reach your **${target}%** target.`
        : `- **Goal Check:** You're hitting your **${target}%** target!`,
      "",
      `Try asking me:\n- *"Which subjects are weak and how do I improve them?"*\n- *"Make a study plan for my lowest subject"*\n- *"How can I reach 85%?"*\n- *"How am I doing in ${a.subjectSummaries[a.subjectSummaries.length - 1].subject}?"*`
    ].join("\n");
  }

  /**
   * Main ask function: tries live Gemini API if configured, seamlessly falls back to offline AI
   */
  async function askAssistant(user, question) {
    const settings = window.StorageAPI.getSettings();
    const apiKey = (settings.geminiApiKey || "").trim();

    if (apiKey) {
      try {
        const model = settings.geminiModel || "gemini-2.5-flash";
        const context = buildStudentContext(user);
        const prompt = [
          "You are EduPulse AI, an encouraging, concise, practical academic coach inside a college exhibition Student Performance Analyzer app.",
          "Use the student's actual saved marks below to give personalized, specific advice with clear markdown bullets and bold highlights. Keep the answer under 220 words unless asked for a detailed timetable.",
          "",
          "STUDENT DATA:",
          context,
          "",
          `STUDENT QUESTION: ${question}`
        ].join("\n");

        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }]
            })
          }
        );

        if (res.ok) {
          const data = await res.json();
          const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (text) {
            return { text: text.trim(), mode: "gemini" };
          }
        }
      } catch {
        // Offline or network/key error -> seamlessly fall back to smart offline engine
      }
    }

    return {
      text: generateOfflineResponse(user, question),
      mode: "offline"
    };
  }

  /**
   * Tiny safe markdown renderer for AI responses
   */
  function formatMarkdown(md) {
    const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
    const lines = esc(md).split("\n");
    let html = "";
    let inList = false;

    const inline = (line) =>
      line
        .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
        .replace(/\*(.+?)\*/g, "<em>$1</em>")
        .replace(/`(.+?)`/g, "<code>$1</code>");

    lines.forEach((raw) => {
      const line = raw.trim();
      if (!line) {
        if (inList) {
          html += "</ul>";
          inList = false;
        }
        return;
      }
      if (line.startsWith("### ")) {
        if (inList) { html += "</ul>"; inList = false; }
        html += `<h4>${inline(line.slice(4))}</h4>`;
      } else if (line.startsWith("- ") || line.startsWith("• ")) {
        if (!inList) { html += "<ul>"; inList = true; }
        html += `<li>${inline(line.slice(2))}</li>`;
      } else if (/^\d+\.\s+/.test(line)) {
        if (!inList) { html += "<ul>"; inList = true; }
        html += `<li>${inline(line.replace(/^\d+\.\s+/, ""))}</li>`;
      } else {
        if (inList) { html += "</ul>"; inList = false; }
        html += `<p>${inline(line)}</p>`;
      }
    });
    if (inList) html += "</ul>";
    return html;
  }

  window.AIEngine = {
    generateTimetable,
    askAssistant,
    generateOfflineResponse,
    formatMarkdown,
    getTipsForSubject
  };
})();
