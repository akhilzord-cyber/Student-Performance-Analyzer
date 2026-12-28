/**
 * EduPulse AI — Main UI Controller
 * Wires Auth, Dashboard, Charts, 130+ Subject Combobox, Instant Result Lookup,
 * AI Assistant, Interactive Study Timetable, What-If Simulator, and Report Card.
 */
(function () {
  const {
    getSettings, saveSettings, register, login, loginDemo, logout, getCurrentUser,
    addMark, updateMark, deleteMark, clearMarks, saveTimetable, saveChatHistory,
    updateProfile, resetDemoData, exportAccountBackup, importMarksFromCSV,
    exportMarksToCSV, getGradeInfo, computeAnalytics, round2
  } = window.StorageAPI;

  const VIEW_META = {
    dashboard: { title: "Dashboard", sub: "Your academic overview, graphs & weak/best highlights" },
    marks: { title: "Marks & Subjects", sub: "Add from 130+ subjects or type any custom subject name" },
    lookup: { title: "Result Lookup", sub: "Type any subject to calculate Total Marks, Average & Percentage" },
    assistant: { title: "AI Study Assistant", sub: "Personalized guidance powered by your saved marks" },
    timetable: { title: "Study Timetable", sub: "AI-generated weekly schedule prioritizing weaker subjects" },
    simulator: { title: "What-If Simulator", sub: "Test target scores & see how your overall result changes" },
    report: { title: "Report Card", sub: "Printable PDF-ready academic summary & AI action plan" },
    info: { title: "More Info", sub: "About EduPulse AI, purpose & developer contact" }
  };

  let state = {
    user: null,
    activeView: "dashboard",
    simScores: {}, // subject -> simulated percentage (0..100)
    comboOpen: false
  };

  const $ = (id) => document.getElementById(id);
  const esc = (s) =>
    String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function toast(message, type = "info") {
    const container = $("toastContainer");
    const el = document.createElement("div");
    el.className = `toast ${type}`;
    el.textContent = message;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = "0";
      el.style.transform = "translateY(8px)";
      el.style.transition = "all 0.2s ease";
      setTimeout(() => el.remove(), 220);
    }, 3000);
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    const btn = $("themeToggleBtn");
    if (btn) btn.textContent = theme === "dark" ? "☀️" : "🌙";
  }

  function updateAiStatusIndicator() {
    const s = getSettings();
    const hasKey = Boolean((s.geminiApiKey || "").trim());
    const pill = $("aiStatusPill");
    const lbl = $("aiStatusLabel");
    const chatLbl = $("chatModeLabel");
    if (hasKey) {
      if (lbl) lbl.textContent = "Gemini AI + Offline Backup";
      if (chatLbl) chatLbl.textContent = "Live Gemini AI connected (auto-fallback offline)";
      if (pill) pill.style.color = "#4f46e5";
    } else {
      if (lbl) lbl.textContent = "Smart Offline AI Ready";
      if (chatLbl) chatLbl.textContent = "Analyzes your real saved marks • Offline-safe mode active";
      if (pill) pill.style.color = "";
    }
  }

  /* ==================== INIT ==================== */
  function init() {
    const settings = getSettings();
    applyTheme(settings.theme || "light");
    updateAiStatusIndicator();
    populateSubjectControls();
    bindAuthEvents();
    bindShellEvents();
    bindMarksEvents();
    bindLookupEvents();
    bindAssistantEvents();
    bindTimetableEvents();
    bindSimulatorEvents();
    bindReportEvents();
    bindSettingsEvents();
    bindInfoEvents();

    const existing = getCurrentUser();
    if (existing) {
      enterApp(existing);
    } else {
      showAuth();
    }

    let resizeTimer;
    window.addEventListener("resize", () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        if (state.user && state.activeView === "dashboard") renderDashboard();
      }, 150);
    });
  }

  function showAuth() {
    state.user = null;
    $("authScreen").classList.remove("hidden");
    $("appShell").classList.add("hidden");
  }

  function enterApp(user) {
    state.user = user;
    state.simScores = {};
    $("authScreen").classList.add("hidden");
    $("appShell").classList.remove("hidden");

    $("sidebarAvatar").textContent = (user.name || "S").trim().charAt(0).toUpperCase();
    $("sidebarUserName").textContent = user.name;
    $("sidebarUserMeta").textContent = user.rollNo || user.department || user.email;
    $("demoBanner").classList.toggle("hidden", !user.isDemo);
    $("dateInput").value = new Date().toISOString().slice(0, 10);

    switchView(state.activeView || "dashboard");
  }

  function refreshUser(updated) {
    if (updated) state.user = updated;
    else state.user = getCurrentUser();
    if (!state.user) return showAuth();
    $("sidebarAvatar").textContent = (state.user.name || "S").trim().charAt(0).toUpperCase();
    $("sidebarUserName").textContent = state.user.name;
    $("sidebarUserMeta").textContent = state.user.rollNo || state.user.department || state.user.email;
    $("demoBanner").classList.toggle("hidden", !state.user.isDemo);
    syncExamFilterDropdowns();
    renderActiveView();
  }

  function switchView(view) {
    if (!VIEW_META[view]) view = "dashboard";
    state.activeView = view;
    document.querySelectorAll(".view").forEach((v) => v.classList.remove("active"));
    $(`view-${view}`).classList.add("active");
    document.querySelectorAll(".nav-item").forEach((b) => b.classList.toggle("active", b.dataset.view === view));
    $("viewTitle").textContent = VIEW_META[view].title;
    $("viewSubtitle").textContent = VIEW_META[view].sub;
    $("sidebar").classList.remove("open");
    $("sidebarBackdrop").classList.add("hidden");
    syncExamFilterDropdowns();
    renderActiveView();
  }

  function renderActiveView() {
    if (!state.user) return;
    if (state.activeView === "dashboard") renderDashboard();
    else if (state.activeView === "marks") renderMarksTable();
    else if (state.activeView === "lookup") renderLookup();
    else if (state.activeView === "assistant") renderAssistant();
    else if (state.activeView === "timetable") renderTimetable();
    else if (state.activeView === "simulator") renderSimulator();
    else if (state.activeView === "report") renderReportCard();
  }

  function syncExamFilterDropdowns() {
    const exams = Array.from(new Set((state.user?.marks || []).map((m) => m.exam).filter(Boolean))).sort();
    ["dashExamFilter", "tableExamFilter", "lookupExamFilter"].forEach((id) => {
      const sel = $(id);
      if (!sel) return;
      const prev = sel.value || "ALL";
      sel.innerHTML = `<option value="ALL">All Exams Combined</option>` + exams.map((e) => `<option value="${esc(e)}">${esc(e)}</option>`).join("");
      sel.value = exams.includes(prev) ? prev : "ALL";
    });
  }

  /* ==================== AUTH EVENTS ==================== */
  function bindAuthEvents() {
    document.querySelectorAll(".auth-tab").forEach((tab) => {
      tab.addEventListener("click", () => {
        document.querySelectorAll(".auth-tab").forEach((t) => t.classList.remove("active"));
        tab.classList.add("active");
        const isLogin = tab.dataset.authTab === "login";
        $("loginForm").classList.toggle("hidden", !isLogin);
        $("registerForm").classList.toggle("hidden", isLogin);
      });
    });

    $("loginForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        const user = await login({ email: $("loginEmail").value, password: $("loginPassword").value });
        toast(`Welcome back, ${user.name.split(" ")[0]}!`, "success");
        enterApp(user);
      } catch (err) {
        toast(err.message, "error");
      }
    });

    $("registerForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        const user = await register({
          name: $("regName").value,
          rollNo: $("regRoll").value,
          department: $("regDept").value,
          email: $("regEmail").value,
          password: $("regPassword").value
        });
        toast(`Account created! Welcome, ${user.name.split(" ")[0]}!`, "success");
        enterApp(user);
      } catch (err) {
        toast(err.message, "error");
      }
    });

    $("demoLoginBtn").addEventListener("click", async () => {
      try {
        const user = await loginDemo();
        toast("Demo student loaded! Explore all features.", "success");
        enterApp(user);
      } catch (err) {
        toast(err.message, "error");
      }
    });
  }

  /* ==================== SHELL EVENTS ==================== */
  function bindShellEvents() {
    document.querySelectorAll(".nav-item").forEach((btn) => {
      btn.addEventListener("click", () => switchView(btn.dataset.view));
    });
    document.querySelectorAll("[data-goto]").forEach((btn) => {
      btn.addEventListener("click", () => switchView(btn.dataset.goto));
    });

    $("menuBtn").addEventListener("click", () => {
      $("sidebar").classList.add("open");
      $("sidebarBackdrop").classList.remove("hidden");
    });
    $("closeSidebarBtn").addEventListener("click", () => {
      $("sidebar").classList.remove("open");
      $("sidebarBackdrop").classList.add("hidden");
    });
    $("sidebarBackdrop").addEventListener("click", () => {
      $("sidebar").classList.remove("open");
      $("sidebarBackdrop").classList.add("hidden");
    });

    $("quickAddBtn").addEventListener("click", () => {
      switchView("marks");
      setTimeout(() => $("subjectInput").focus(), 100);
    });

    $("logoutBtn").addEventListener("click", () => {
      logout();
      toast("Signed out safely. Your marks remain saved.");
      showAuth();
    });

    $("themeToggleBtn").addEventListener("click", () => {
      const cur = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
      saveSettings({ theme: cur });
      applyTheme(cur);
      if (state.user && state.activeView === "dashboard") renderDashboard();
    });

    $("globalSearchInput").addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        const q = e.target.value.trim();
        $("lookupSearchInput").value = q;
        switchView("lookup");
      }
    });

    $("boostWeakBtn").addEventListener("click", () => {
      switchView("timetable");
      if (state.user?.marks?.length) {
        triggerGenerateTimetable();
      }
    });

    $("resetDemoBtn").addEventListener("click", () => {
      const updated = resetDemoData();
      toast("Sample demo data restored!", "success");
      refreshUser(updated);
    });

    $("switchAccountBtn").addEventListener("click", () => {
      logout();
      showAuth();
      document.querySelector('[data-auth-tab="register"]').click();
    });

    $("dashExamFilter").addEventListener("change", renderDashboard);
    $("dashSortSelect").addEventListener("change", renderDashboard);
  }

  /* ==================== SUBJECT CATALOG & COMBOBOX ==================== */
  function populateSubjectControls() {
    const categories = Array.from(new Set(window.SUBJECT_CATALOG.map((s) => s.category)));
    $("subjectCategoryFilter").innerHTML =
      `<option value="ALL">All Streams (${window.SUBJECT_CATALOG.length}+ Subjects)</option>` +
      categories.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join("");

    $("examPresetsList").innerHTML = window.EXAM_PRESETS.map((e) => `<option value="${esc(e)}"></option>`).join("");
  }

  function renderComboDropdown(query = "") {
    const dd = $("subjectDropdown");
    const cat = $("subjectCategoryFilter").value;
    const q = query.trim().toLowerCase();

    let matches = window.SUBJECT_CATALOG.filter((s) => {
      if (cat !== "ALL" && s.category !== cat) return false;
      if (!q) return true;
      return s.name.toLowerCase().includes(q) || s.category.toLowerCase().includes(q);
    }).slice(0, 60);

    const exact = window.SUBJECT_CATALOG.some((s) => s.name.toLowerCase() === q);
    let html = "";

    if (q && !exact) {
      html += `<div class="combo-option combo-custom" data-custom-val="${esc(query.trim())}">
        <span>+ Use custom subject: <strong>"${esc(query.trim())}"</strong></span>
        <span class="combo-cat">Custom</span>
      </div>`;
    }

    if (matches.length === 0 && !q) {
      html = `<div class="combo-option"><span class="combo-cat">Type any subject name to add it</span></div>`;
    } else {
      html += matches
        .map(
          (m) => `
        <div class="combo-option" data-name="${esc(m.name)}" data-max="${m.defaultMax}">
          <span>${esc(m.name)}</span>
          <span class="combo-cat">${esc(m.category)} • /${m.defaultMax}</span>
        </div>`
        )
        .join("");
    }

    dd.innerHTML = html;
    dd.classList.remove("hidden");
    state.comboOpen = true;

    dd.querySelectorAll(".combo-option").forEach((opt) => {
      opt.addEventListener("mousedown", (e) => {
        e.preventDefault();
        if (opt.dataset.customVal) {
          $("subjectInput").value = opt.dataset.customVal;
          $("subjectHint").textContent = `Custom subject "${opt.dataset.customVal}" ready — enter marks & save!`;
        } else if (opt.dataset.name) {
          $("subjectInput").value = opt.dataset.name;
          if (!$("editingMarkId").value) $("maxMarksInput").value = opt.dataset.max || 100;
          $("subjectHint").textContent = `Selected from ${window.findSubjectMeta(opt.dataset.name).category}.`;
        }
        dd.classList.add("hidden");
        state.comboOpen = false;
        updateLiveMarkPreview();
      });
    });
  }

  function updateLiveMarkPreview() {
    const val = Number($("marksInput").value);
    const max = Number($("maxMarksInput").value);
    const pctEl = $("previewPct");
    const gradeEl = $("previewGrade");
    if ($("marksInput").value === "" || Number.isNaN(val) || Number.isNaN(max) || max <= 0) {
      pctEl.textContent = "—";
      gradeEl.textContent = "Enter marks";
      gradeEl.className = "badge";
      return;
    }
    if (val > max || val < 0) {
      pctEl.textContent = "Out of range";
      gradeEl.textContent = `0–${max}`;
      gradeEl.className = "badge badge-risk";
      return;
    }
    const pct = round2((val / max) * 100);
    const g = getGradeInfo(pct);
    pctEl.textContent = `${pct}%`;
    gradeEl.textContent = `${g.grade} • ${g.label}`;
    gradeEl.className = `badge badge-${g.tier}`;
  }

  /* ==================== MARKS EVENTS ==================== */
  function bindMarksEvents() {
    const subjInput = $("subjectInput");
    subjInput.addEventListener("focus", () => renderComboDropdown(subjInput.value));
    subjInput.addEventListener("input", () => renderComboDropdown(subjInput.value));
    subjInput.addEventListener("blur", () => {
      setTimeout(() => {
        $("subjectDropdown").classList.add("hidden");
        state.comboOpen = false;
      }, 160);
    });
    $("subjectCategoryFilter").addEventListener("change", () => {
      if (state.comboOpen) renderComboDropdown(subjInput.value);
    });

    $("marksInput").addEventListener("input", updateLiveMarkPreview);
    $("maxMarksInput").addEventListener("input", updateLiveMarkPreview);

    $("markForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const editId = $("editingMarkId").value;
      const payload = {
        subject: $("subjectInput").value,
        marks: $("marksInput").value,
        maxMarks: $("maxMarksInput").value,
        exam: $("examInput").value || "Midterm Exam",
        attendance: $("attendanceInput").value,
        date: $("dateInput").value
      };
      try {
        const updated = editId ? updateMark(editId, payload) : addMark(payload);
        toast(editId ? "Mark updated!" : `Saved ${payload.subject}!`, "success");
        resetMarkForm();
        refreshUser(updated);
      } catch (err) {
        toast(err.message, "error");
      }
    });

    $("cancelEditBtn").addEventListener("click", resetMarkForm);
    $("tableSearchInput").addEventListener("input", renderMarksTable);
    $("tableExamFilter").addEventListener("change", renderMarksTable);

    $("clearAllMarksBtn").addEventListener("click", () => {
      if (!state.user?.marks?.length) return;
      if (!confirm("Clear all saved marks for this account?")) return;
      refreshUser(clearMarks());
      toast("All marks cleared.");
    });

    $("csvImportInput").addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const { user, added } = importMarksFromCSV(String(reader.result || ""));
          toast(`Imported ${added} mark entries from CSV!`, "success");
          refreshUser(user);
        } catch (err) {
          toast(err.message, "error");
        }
      };
      reader.readAsText(file);
      e.target.value = "";
    });

    $("downloadCsvTemplateBtn").addEventListener("click", () => {
      const csv = [
        "Subject,Marks,MaxMarks,Exam,Attendance",
        "Mathematics,82,100,Final Exam,92",
        "Physics,58,100,Final Exam,76",
        "Computer Science,91,100,Final Exam,96",
        "Chemistry,45,100,Final Exam,69",
        "English,78,100,Final Exam,88"
      ].join("\n");
      downloadTextFile("sample_marks_template.csv", csv, "text/csv");
    });

    $("exportCsvBtn").addEventListener("click", () => {
      if (!state.user?.marks?.length) return toast("No marks to export yet.", "error");
      downloadTextFile(`${safeFileName(state.user.name)}_marks.csv`, exportMarksToCSV(state.user.marks), "text/csv");
      toast("Marks exported as CSV!", "success");
    });
  }

  function resetMarkForm() {
    $("editingMarkId").value = "";
    $("markFormTitle").textContent = "Add Subject Marks";
    $("saveMarkBtn").textContent = "Save Mark";
    $("cancelEditBtn").classList.add("hidden");
    $("subjectInput").value = "";
    $("marksInput").value = "";
    $("maxMarksInput").value = "100";
    $("attendanceInput").value = "";
    $("subjectHint").textContent = "Not in the list? Just keep typing — custom subjects save automatically!";
    updateLiveMarkPreview();
  }

  /* ==================== DASHBOARD RENDER ==================== */
  function renderDashboard() {
    const examFilter = $("dashExamFilter").value || "ALL";
    const sortMode = $("dashSortSelect").value || "pct";
    const allMarks = state.user?.marks || [];
    const filteredMarks = examFilter === "ALL" ? allMarks : allMarks.filter((m) => m.exam === examFilter);
    const a = computeAnalytics(filteredMarks);
    const targetPct = Number(state.user?.targetPct || 85);

    const attSub = a.avgAttendance != null ? `Avg Attendance: ${a.avgAttendance}%` : `${a.uniqueSubjects} unique subjects tracked`;
    $("dashboardKpis").innerHTML = `
      <div class="kpi-card" style="--accent:#4f46e5">
        <div class="kpi-label">Total Marks</div>
        <div class="kpi-value">${a.totalMarks}<span style="font-size:1rem;color:var(--text-muted);font-weight:600"> / ${a.totalMax}</span></div>
        <div class="kpi-meta">${a.count} mark entries • ${examFilter === "ALL" ? "All exams" : esc(examFilter)}</div>
      </div>
      <div class="kpi-card" style="--accent:${a.gradeInfo.color}">
        <div class="kpi-label">Overall Percentage</div>
        <div class="kpi-value">${a.percentage}%</div>
        <div class="kpi-meta"><span class="badge badge-${a.gradeInfo.tier}">${a.gradeInfo.grade} • ${a.gradeInfo.label}</span></div>
      </div>
      <div class="kpi-card" style="--accent:#10b981">
        <div class="kpi-label">Average Marks</div>
        <div class="kpi-value">${a.averageMarks}</div>
        <div class="kpi-meta">${attSub}</div>
      </div>
      <div class="kpi-card" style="--accent:#f59e0b">
        <div class="kpi-label">Est. GPA &amp; Target</div>
        <div class="kpi-value">${a.gpa}<span style="font-size:1rem;color:var(--text-muted);font-weight:600"> / 10</span></div>
        <div class="kpi-meta">${a.count ? (a.percentage >= targetPct ? `🎯 Beating ${targetPct}% target!` : `${round2(targetPct - a.percentage)}% below ${targetPct}% goal`) : `Goal set to ${targetPct}%`}</div>
      </div>
    `;

    window.Charts.renderBarChart($("dashBarChart"), a.subjectSummaries, { sort: sortMode, targetPct });
    window.Charts.renderDonutChart($("dashDonutChart"), a.gradeDistribution, a.uniqueSubjects);
    // Trend always uses all marks so exam progression stays visible
    const fullAnalytics = computeAnalytics(allMarks);
    window.Charts.renderTrendChart($("dashTrendChart"), fullAnalytics.examTrends);
    window.Charts.renderRadarChart($("dashRadarChart"), a.subjectSummaries);

    renderRankList($("bestSubjectsList"), a.bestSubjects, "Add marks to see your strongest subjects.");
    renderRankList($("weakSubjectsList"), a.weakSubjects, "All subjects look strong (≥60%)! Keep it up 🎉");
  }

  function renderRankList(container, items, emptyText) {
    if (!items || items.length === 0) {
      container.innerHTML = `<div class="empty-block">${esc(emptyText)}</div>`;
      return;
    }
    container.innerHTML = items
      .map(
        (s) => `
      <div class="rank-item">
        <div class="rank-info">
          <strong>${esc(s.subject)}</strong>
          <span>${s.totalMarks} / ${s.totalMax} • Avg ${s.averageMarks}${s.attendance != null ? ` • Att ${s.attendance}%` : ""}</span>
          <div class="rank-bar-bg">
            <div class="rank-bar-fill" style="width:${Math.min(100, s.percentage)}%;background:${s.gradeInfo.color}"></div>
          </div>
        </div>
        <div class="rank-score">
          <strong style="color:${s.gradeInfo.color}">${s.percentage}%</strong>
          <span>Grade ${s.gradeInfo.grade}</span>
        </div>
      </div>`
      )
      .join("");
  }

  /* ==================== MARKS TABLE ==================== */
  function renderMarksTable() {
    const tbody = $("marksTableBody");
    const q = ($("tableSearchInput").value || "").trim().toLowerCase();
    const exam = $("tableExamFilter").value || "ALL";
    const all = state.user?.marks || [];
    const filtered = all
      .filter((m) => {
        if (exam !== "ALL" && m.exam !== exam) return false;
        if (q && !m.subject.toLowerCase().includes(q) && !m.exam.toLowerCase().includes(q)) return false;
        return true;
      });

    $("ledgerSummary").textContent = `${filtered.length} of ${all.length} entries shown`;

    if (filtered.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7"><div class="empty-block"><strong>No marks yet</strong>Use the form on the left to add subjects (or import a CSV).</div></td></tr>`;
      return;
    }

    tbody.innerHTML = filtered
      .map((m) => {
        const pct = m.maxMarks > 0 ? round2((m.marks / m.maxMarks) * 100) : 0;
        const g = getGradeInfo(pct);
        return `
        <tr>
          <td><strong>${esc(m.subject)}</strong>${m.isCustom ? `<span class="custom-tag">Custom</span>` : ""}</td>
          <td>${esc(m.exam)}</td>
          <td><strong>${m.marks}</strong> / ${m.maxMarks}</td>
          <td><strong>${pct}%</strong></td>
          <td><span class="badge badge-${g.tier}">${g.grade}</span></td>
          <td>${m.attendance != null ? `${m.attendance}%` : "—"}</td>
          <td class="text-right">
            <div class="tbl-actions">
              <button class="tbl-btn" data-edit="${esc(m.id)}">Edit</button>
              <button class="tbl-btn del" data-del="${esc(m.id)}">Del</button>
            </div>
          </td>
        </tr>`;
      })
      .join("");

    tbody.querySelectorAll("[data-edit]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const rec = all.find((x) => x.id === btn.dataset.edit);
        if (!rec) return;
        $("editingMarkId").value = rec.id;
        $("markFormTitle").textContent = "Edit Saved Mark";
        $("saveMarkBtn").textContent = "Update Mark";
        $("cancelEditBtn").classList.remove("hidden");
        $("subjectInput").value = rec.subject;
        $("marksInput").value = rec.marks;
        $("maxMarksInput").value = rec.maxMarks;
        $("examInput").value = rec.exam;
        $("attendanceInput").value = rec.attendance ?? "";
        $("dateInput").value = rec.date || "";
        updateLiveMarkPreview();
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    });

    tbody.querySelectorAll("[data-del]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const updated = deleteMark(btn.dataset.del);
        toast("Mark deleted.");
        refreshUser(updated);
      });
    });
  }

  /* ==================== RESULT LOOKUP ==================== */
  function bindLookupEvents() {
    $("lookupSearchInput").addEventListener("input", renderLookup);
    $("lookupExamFilter").addEventListener("change", renderLookup);
    $("lookupClearBtn").addEventListener("click", () => {
      $("lookupSearchInput").value = "";
      $("lookupExamFilter").value = "ALL";
      renderLookup();
    });
  }

  function renderLookup() {
    const rawQ = ($("lookupSearchInput").value || "").trim();
    const exam = $("lookupExamFilter").value || "ALL";
    const all = (state.user?.marks || []).filter((m) => exam === "ALL" || m.exam === exam);

    // Quick subject chips
    const uniqueSubjs = Array.from(new Set((state.user?.marks || []).map((m) => m.subject))).slice(0, 12);
    $("lookupQuickChips").innerHTML = uniqueSubjs
      .map((s) => `<button type="button" class="chip" data-chip-subj="${esc(s)}">${esc(s)}</button>`)
      .join("");
    $("lookupQuickChips").querySelectorAll("[data-chip-subj]").forEach((chip) => {
      chip.addEventListener("click", () => {
        $("lookupSearchInput").value = chip.dataset.chipSubj;
        renderLookup();
      });
    });

    const tokens = rawQ
      .split(",")
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean);

    const matched = tokens.length === 0
      ? all
      : all.filter((m) => tokens.some((tok) => m.subject.toLowerCase().includes(tok) || (m.category || "").toLowerCase().includes(tok)));

    const a = computeAnalytics(matched);

    $("lookupKpis").innerHTML = `
      <div class="kpi-card" style="--accent:#4f46e5">
        <div class="kpi-label">Total Marks</div>
        <div class="kpi-value">${a.totalMarks}<span style="font-size:1rem;color:var(--text-muted);font-weight:600"> / ${a.totalMax}</span></div>
        <div class="kpi-meta">${a.uniqueSubjects} matching subject${a.uniqueSubjects === 1 ? "" : "s"}</div>
      </div>
      <div class="kpi-card" style="--accent:#10b981">
        <div class="kpi-label">Average Marks</div>
        <div class="kpi-value">${a.averageMarks}</div>
        <div class="kpi-meta">Across ${a.count} matched entr${a.count === 1 ? "y" : "ies"}</div>
      </div>
      <div class="kpi-card" style="--accent:${a.gradeInfo.color}">
        <div class="kpi-label">Percentage</div>
        <div class="kpi-value">${a.percentage}%</div>
        <div class="kpi-meta"><span class="badge badge-${a.gradeInfo.tier}">${a.gradeInfo.grade} • ${a.gradeInfo.label}</span></div>
      </div>
      <div class="kpi-card" style="--accent:#f59e0b">
        <div class="kpi-label">Best vs Weakest</div>
        <div class="kpi-value" style="font-size:1.18rem">${a.subjectSummaries[0] ? `${a.subjectSummaries[0].percentage}% / ${a.subjectSummaries[a.subjectSummaries.length - 1].percentage}%` : "—"}</div>
        <div class="kpi-meta">${a.subjectSummaries[0] ? `${esc(a.subjectSummaries[0].subject.split(" ")[0])} vs ${esc(a.subjectSummaries[a.subjectSummaries.length - 1].subject.split(" ")[0])}` : "Search a subject"}</div>
      </div>
    `;

    const grid = $("lookupResultsGrid");
    $("lookupResultsTitle").textContent = rawQ ? `Results for "${rawQ}"` : "All Subject Results";
    $("lookupResultsSub").textContent = `${a.subjectSummaries.length} subject${a.subjectSummaries.length === 1 ? "" : "s"} matched`;

    if (a.subjectSummaries.length === 0) {
      grid.innerHTML = `<div class="empty-block" style="grid-column:1/-1"><strong>No saved marks match "${esc(rawQ)}"</strong>Add "${esc(rawQ)}" in <strong>Marks &amp; Subjects</strong> to calculate its total, average &amp; percentage anytime!</div>`;
      return;
    }

    grid.innerHTML = a.subjectSummaries
      .map(
        (s) => `
      <div class="lookup-card">
        <div class="lookup-card-top">
          <strong>${esc(s.subject)}</strong>
          <span class="badge badge-${s.gradeInfo.tier}">${s.gradeInfo.grade}</span>
        </div>
        <div class="lookup-stats">
          <div class="lookup-stat"><span>Total</span><strong>${s.totalMarks}/${s.totalMax}</strong></div>
          <div class="lookup-stat"><span>Average</span><strong>${s.averageMarks}</strong></div>
          <div class="lookup-stat"><span>Percent</span><strong style="color:${s.gradeInfo.color}">${s.percentage}%</strong></div>
        </div>
        <div class="rank-bar-bg"><div class="rank-bar-fill" style="width:${Math.min(100, s.percentage)}%;background:${s.gradeInfo.color}"></div></div>
        <div style="display:flex;justify-content:space-between;font-size:0.75rem;color:var(--text-muted)">
          <span>${s.gradeInfo.label}</span>
          <span>${s.count} exam${s.count === 1 ? "" : "s"}${s.attendance != null ? ` • Att ${s.attendance}%` : ""}</span>
        </div>
      </div>`
      )
      .join("");
  }

  /* ==================== AI ASSISTANT ==================== */
  function bindAssistantEvents() {
    $("chatForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const input = $("chatInput");
      const q = input.value.trim();
      if (!q) return;
      input.value = "";
      await sendChatMessage(q);
    });

    $("promptChips").querySelectorAll(".chip").forEach((chip) => {
      chip.addEventListener("click", () => sendChatMessage(chip.textContent.trim()));
    });

    $("clearChatBtn").addEventListener("click", () => {
      const updated = saveChatHistory([]);
      refreshUser(updated);
      toast("Chat cleared.");
    });

    $("aiGoTimetableBtn").addEventListener("click", () => {
      switchView("timetable");
      if (state.user?.marks?.length && !state.user?.timetable) {
        triggerGenerateTimetable();
      }
    });

    $("openAiSettingsBtn").addEventListener("click", openSettingsModal);
  }

  async function sendChatMessage(question) {
    if (!state.user) return;
    const history = [...(state.user.chatHistory || [])];
    history.push({ role: "user", text: question, at: new Date().toISOString() });
    state.user = saveChatHistory(history);
    renderAssistantMessages();

    const btn = $("chatSendBtn");
    btn.disabled = true;
    btn.textContent = "Thinking…";

    try {
      const reply = await window.AIEngine.askAssistant(state.user, question);
      const next = [...(state.user.chatHistory || []), { role: "ai", text: reply.text, mode: reply.mode, at: new Date().toISOString() }];
      state.user = saveChatHistory(next);
      renderAssistantMessages();
    } finally {
      btn.disabled = false;
      btn.textContent = "Send";
    }
  }

  function renderAssistant() {
    updateAiStatusIndicator();
    const a = computeAnalytics(state.user?.marks || []);
    const box = $("aiSnapshotBox");
    box.innerHTML = `
      <div class="snapshot-row"><span>Overall %</span><strong>${a.percentage}% (${a.gradeInfo.grade})</strong></div>
      <div class="snapshot-row"><span>Total Marks</span><strong>${a.totalMarks} / ${a.totalMax}</strong></div>
      <div class="snapshot-row"><span>Average</span><strong>${a.averageMarks}</strong></div>
      <div class="snapshot-row"><span>Strongest</span><strong>${a.subjectSummaries[0] ? esc(a.subjectSummaries[0].subject.split(" ")[0]) + ` (${a.subjectSummaries[0].percentage}%)` : "—"}</strong></div>
      <div class="snapshot-row"><span>Needs Focus</span><strong style="color:var(--rose)">${a.weakSubjects[0] ? esc(a.weakSubjects[0].subject.split(" ")[0]) + ` (${a.weakSubjects[0].percentage}%)` : "None 🎉"}</strong></div>
    `;
    renderAssistantMessages();
  }

  function renderAssistantMessages() {
    const container = $("chatMessages");
    const history = state.user?.chatHistory || [];
    const welcome = window.AIEngine.generateOfflineResponse(state.user, "summary");
    const msgs = [
      { role: "ai", text: welcome, mode: "offline" },
      ...history
    ];

    container.innerHTML = msgs
      .map((m) => {
        if (m.role === "user") {
          return `<div class="msg msg-user">${esc(m.text)}</div>`;
        }
        const badge = m.mode === "gemini" ? "Live Gemini AI" : "Smart Offline AI";
        return `<div class="msg msg-ai">${window.AIEngine.formatMarkdown(m.text)}<span class="msg-meta">${badge}</span></div>`;
      })
      .join("");
    container.scrollTop = container.scrollHeight;
  }

  /* ==================== STUDY TIMETABLE ==================== */
  function bindTimetableEvents() {
    $("timetableForm").addEventListener("submit", (e) => {
      e.preventDefault();
      triggerGenerateTimetable();
    });
    $("printTimetableBtn").addEventListener("click", () => window.print());
  }

  function triggerGenerateTimetable() {
    try {
      const tt = window.AIEngine.generateTimetable(state.user, {
        dailyHours: Number($("ttHours").value),
        preference: $("ttPreference").value,
        focusMode: $("ttFocusMode").value
      });
      const updated = saveTimetable(tt);
      toast("Personalized study timetable generated & saved!", "success");
      refreshUser(updated);
    } catch (err) {
      toast(err.message, "error");
    }
  }

  function renderTimetable() {
    const tt = state.user?.timetable;
    const allocCard = $("timetableAllocationCard");
    const allocBars = $("ttAllocationBars");
    const grid = $("timetableGrid");
    const prog = $("ttProgressBadge");

    if (!tt) {
      allocCard.classList.add("hidden");
      prog.textContent = "Not generated yet";
      grid.innerHTML = `<div class="empty-block" style="grid-column:1/-1"><strong>No study timetable saved yet</strong>Choose your daily study sessions above and click <strong>Generate My Timetable</strong> to build a weekly plan focused on your weaker subjects!</div>`;
      return;
    }

    let total = 0;
    let done = 0;
    tt.days.forEach((d) =>
      d.sessions.forEach((s) => {
        total++;
        if (s.completed) done++;
      })
    );
    const donePct = total ? Math.round((done / total) * 100) : 0;
    prog.textContent = `${done}/${total} Done (${donePct}%) • ${tt.totalHours} hrs/week`;

    allocCard.classList.remove("hidden");
    const maxSess = Math.max(...tt.subjectAllocation.map((x) => x.sessions), 1);
    allocBars.innerHTML = tt.subjectAllocation
      .map((x) => {
        const color = x.priority === "High" ? "#ef4444" : x.priority === "Medium" ? "#f59e0b" : "#10b981";
        return `
        <div class="alloc-item">
          <div class="alloc-top"><span>${esc(x.subject)}</span><span style="color:${color}">${x.priority}</span></div>
          <div class="alloc-meta">Score: ${x.percentage}% • ${x.sessions} sessions (${x.hours} hrs/wk)</div>
          <div class="rank-bar-bg"><div class="rank-bar-fill" style="width:${(x.sessions / maxSess) * 100}%;background:${color}"></div></div>
        </div>`;
      })
      .join("");

    grid.innerHTML = tt.days
      .map(
        (d, dIdx) => `
      <div class="day-card">
        <div class="day-card-head">
          <h4>${esc(d.day)}</h4>
          <span class="badge">${d.isLight ? "Review Day" : `${d.sessions.length} Sessions`}</span>
        </div>
        <div class="session-list">
          ${d.sessions
            .map(
              (s, sIdx) => `
            <label class="session-item ${s.completed ? "done" : ""}">
              <input type="checkbox" ${s.completed ? "checked" : ""} data-tt-day="${dIdx}" data-tt-sess="${sIdx}" />
              <div class="session-body">
                <div class="session-time">${esc(s.time)} • ${s.durationMins} min</div>
                <div class="session-subj">${esc(s.subject)} <span style="font-weight:500;color:var(--text-muted)">(${s.percentage}%)</span></div>
                <div class="session-act">${esc(s.activity)}</div>
              </div>
            </label>`
            )
            .join("")}
        </div>
      </div>`
      )
      .join("");

    grid.querySelectorAll("[data-tt-day]").forEach((cb) => {
      cb.addEventListener("change", () => {
        const dIdx = Number(cb.dataset.ttDay);
        const sIdx = Number(cb.dataset.ttSess);
        const nextTt = JSON.parse(JSON.stringify(state.user.timetable));
        nextTt.days[dIdx].sessions[sIdx].completed = cb.checked;
        const updated = saveTimetable(nextTt);
        state.user = updated;
        renderTimetable();
      });
    });
  }

  /* ==================== WHAT-IF SIMULATOR ==================== */
  function bindSimulatorEvents() {
    $("simTargetInput").addEventListener("input", () => {
      const val = Math.max(40, Math.min(100, Number($("simTargetInput").value) || 85));
      state.user = updateProfile({ targetPct: val });
      updateSimKpisOnly();
    });

    $("simResetBtn").addEventListener("click", () => {
      state.simScores = {};
      renderSimulator();
    });
  }

  function renderSimulator() {
    const a = computeAnalytics(state.user?.marks || []);
    $("simTargetInput").value = state.user?.targetPct || 85;
    const sliders = $("simSliders");

    if (a.subjectSummaries.length === 0) {
      $("simKpis").innerHTML = "";
      sliders.innerHTML = `<div class="empty-block" style="grid-column:1/-1"><strong>Add marks first</strong>Enter your subjects in <strong>Marks &amp; Subjects</strong> to unlock the What-If simulator.</div>`;
      return;
    }

    a.subjectSummaries.forEach((s) => {
      if (state.simScores[s.subject] == null) state.simScores[s.subject] = Math.round(s.percentage);
    });

    sliders.innerHTML = a.subjectSummaries
      .map((s) => {
        const simVal = state.simScores[s.subject];
        const diff = round2(simVal - s.percentage);
        return `
        <div class="sim-item" data-sim-card="${esc(s.subject)}">
          <div class="sim-top">
            <strong>${esc(s.subject)}</strong>
            <span class="badge badge-${getGradeInfo(simVal).tier}" data-sim-badge>${simVal}% (${getGradeInfo(simVal).grade})</span>
          </div>
          <input type="range" min="0" max="100" value="${simVal}" class="sim-slider" data-sim-subj="${esc(s.subject)}" data-sim-max="${s.totalMax}" data-sim-orig="${s.percentage}" />
          <div class="sim-bottom">
            <span>Current: ${s.percentage}%</span>
            <span data-sim-diff style="color:${diff > 0 ? "#10b981" : diff < 0 ? "#ef4444" : "inherit"};font-weight:700">${diff > 0 ? "+" : ""}${diff}% change</span>
          </div>
        </div>`;
      })
      .join("");

    sliders.querySelectorAll(".sim-slider").forEach((input) => {
      input.addEventListener("input", () => {
        const subj = input.dataset.simSubj;
        const val = Number(input.value);
        const orig = Number(input.dataset.simOrig);
        state.simScores[subj] = val;
        const g = getGradeInfo(val);
        const card = input.closest(".sim-item");
        const badge = card.querySelector("[data-sim-badge]");
        badge.textContent = `${val}% (${g.grade})`;
        badge.className = `badge badge-${g.tier}`;
        const diff = round2(val - orig);
        const diffEl = card.querySelector("[data-sim-diff]");
        diffEl.textContent = `${diff > 0 ? "+" : ""}${diff}% change`;
        diffEl.style.color = diff > 0 ? "#10b981" : diff < 0 ? "#ef4444" : "inherit";
        updateSimKpisOnly();
      });
    });

    updateSimKpisOnly();
  }

  function updateSimKpisOnly() {
    const a = computeAnalytics(state.user?.marks || []);
    if (!a.subjectSummaries.length) return;
    const target = Number($("simTargetInput").value) || 85;
    let simTotal = 0;
    let simMax = 0;
    let simGpaSum = 0;
    a.subjectSummaries.forEach((s) => {
      const pct = state.simScores[s.subject] != null ? state.simScores[s.subject] : s.percentage;
      simTotal += (pct / 100) * s.totalMax;
      simMax += s.totalMax;
      simGpaSum += getGradeInfo(pct).gpa;
    });
    simTotal = round2(simTotal);
    const simPct = simMax > 0 ? round2((simTotal / simMax) * 100) : 0;
    const simAvg = round2(simTotal / a.count);
    const simGpa = round2(simGpaSum / a.subjectSummaries.length);
    const delta = round2(simPct - a.percentage);
    const g = getGradeInfo(simPct);

    $("simKpis").innerHTML = `
      <div class="kpi-card" style="--accent:#4f46e5">
        <div class="kpi-label">Projected Total</div>
        <div class="kpi-value">${simTotal}<span style="font-size:1rem;color:var(--text-muted);font-weight:600"> / ${simMax}</span></div>
        <div class="kpi-meta">Current: ${a.totalMarks} / ${a.totalMax}</div>
      </div>
      <div class="kpi-card" style="--accent:${g.color}">
        <div class="kpi-label">Projected Percentage</div>
        <div class="kpi-value">${simPct}%</div>
        <div class="kpi-meta"><strong style="color:${delta >= 0 ? "#10b981" : "#ef4444"}">${delta >= 0 ? "+" : ""}${delta}%</strong> vs current (${a.percentage}%)</div>
      </div>
      <div class="kpi-card" style="--accent:#10b981">
        <div class="kpi-label">Projected Average</div>
        <div class="kpi-value">${simAvg}</div>
        <div class="kpi-meta">Est. GPA: <strong>${simGpa} / 10</strong> (${g.grade})</div>
      </div>
      <div class="kpi-card" style="--accent:${simPct >= target ? "#10b981" : "#f59e0b"}">
        <div class="kpi-label">Target Status (${target}%)</div>
        <div class="kpi-value" style="font-size:1.35rem">${simPct >= target ? "🎉 Reached!" : `Need +${round2((target / 100) * simMax - simTotal)}`}</div>
        <div class="kpi-meta">${simPct >= target ? `Beating goal by ${round2(simPct - target)}%` : `extra marks across subjects`}</div>
      </div>
    `;
  }

  /* ==================== REPORT CARD ==================== */
  function bindReportEvents() {
    $("printReportBtn").addEventListener("click", () => window.print());
    $("exportJsonBtn").addEventListener("click", () => {
      const json = exportAccountBackup();
      if (!json) return;
      downloadTextFile(`${safeFileName(state.user.name)}_edupulse_backup.json`, json, "application/json");
      toast("Account backup downloaded!", "success");
    });
  }

  function renderReportCard() {
    const u = state.user;
    const a = computeAnalytics(u.marks || []);
    const sheet = $("reportCardSheet");
    const today = new Date().toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });

    if (a.count === 0) {
      sheet.innerHTML = `<div class="empty-block"><strong>No marks to generate report card</strong>Add your subjects and marks first, then come back to print your official-style PDF report!</div>`;
      return;
    }

    const rows = a.subjectSummaries
      .map(
        (s) => `
      <tr>
        <td><strong>${esc(s.subject)}</strong></td>
        <td>${s.totalMarks} / ${s.totalMax}</td>
        <td>${s.averageMarks}</td>
        <td><strong>${s.percentage}%</strong></td>
        <td><span class="badge badge-${s.gradeInfo.tier}">${s.gradeInfo.grade}</span></td>
        <td>${s.gradeInfo.label}</td>
        <td>${s.attendance != null ? `${s.attendance}%` : "—"}</td>
      </tr>`
      )
      .join("");

    const weakTips = (a.weakSubjects.length ? a.weakSubjects : a.subjectSummaries.slice(-2))
      .map((s) => `<li><strong>${esc(s.subject)} (${s.percentage}%):</strong> ${esc(window.AIEngine.getTipsForSubject(s.subject)[0])}</li>`)
      .join("");

    const bestItems = a.bestSubjects
      .map((s) => `<li><strong>${esc(s.subject)}</strong> — ${s.percentage}% (Grade ${s.gradeInfo.grade})</li>`)
      .join("");

    sheet.innerHTML = `
      <div class="report-header">
        <div>
          <h2>EduPulse AI — Student Performance Report</h2>
          <p style="color:var(--text-muted);margin-top:4px">
            <strong>${esc(u.name)}</strong> ${u.rollNo ? `• Roll No: ${esc(u.rollNo)}` : ""} • ${esc(u.department || "General")}
          </p>
        </div>
        <div style="text-align:right;font-size:0.84rem;color:var(--text-muted)">
          <div><strong>Generated:</strong> ${today}</div>
          <div><strong>Target:</strong> ${u.targetPct || 85}%</div>
          <div><span class="badge badge-${a.gradeInfo.tier}" style="margin-top:4px">Status: ${a.gradeInfo.label}</span></div>
        </div>
      </div>

      <div class="report-meta-grid">
        <div class="report-stat"><span>Total Marks</span><strong>${a.totalMarks} / ${a.totalMax}</strong></div>
        <div class="report-stat"><span>Percentage</span><strong style="color:${a.gradeInfo.color}">${a.percentage}%</strong></div>
        <div class="report-stat"><span>Average Marks</span><strong>${a.averageMarks}</strong></div>
        <div class="report-stat"><span>Overall Grade / GPA</span><strong>${a.gradeInfo.grade} (${a.gpa}/10)</strong></div>
      </div>

      <div class="report-section">
        <h3>Subject-wise Summary</h3>
        <div class="table-scroll">
          <table class="data-table">
            <thead>
              <tr>
                <th>Subject</th>
                <th>Total</th>
                <th>Average</th>
                <th>Percentage</th>
                <th>Grade</th>
                <th>Remark</th>
                <th>Attendance</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      </div>

      <div class="report-section report-two-col">
        <div class="report-box">
          <h4>🏆 Strongest Subjects</h4>
          <ul>${bestItems}</ul>
        </div>
        <div class="report-box">
          <h4>🤖 AI Improvement Action Plan</h4>
          <ul>${weakTips}</ul>
        </div>
      </div>

      <div class="report-footer">
        <span>Generated by EduPulse AI — Student Performance Analyzer</span>
        <span>${u.timetable ? `Saved Weekly Plan: ${u.timetable.totalHours} hrs/week` : "Tip: Generate a Study Timetable inside the app"}</span>
      </div>
    `;
  }

  /* ==================== SETTINGS MODAL ==================== */
  function bindSettingsEvents() {
    $("settingsBtn").addEventListener("click", openSettingsModal);
    $("aiStatusPill").addEventListener("click", openSettingsModal);
    document.querySelectorAll("[data-close-modal='settingsModal']").forEach((el) => {
      el.addEventListener("click", () => $("settingsModal").classList.add("hidden"));
    });

    $("settingsForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const updated = updateProfile({
        name: $("setFullName").value,
        rollNo: $("setRollNo").value,
        department: $("setDepartment").value,
        targetPct: $("setTargetPct").value
      });
      saveSettings({
        geminiApiKey: $("setGeminiKey").value.trim(),
        geminiModel: $("setGeminiModel").value
      });
      updateAiStatusIndicator();
      $("settingsModal").classList.add("hidden");
      toast("Settings & AI preferences saved!", "success");
      refreshUser(updated);
    });
  }

  function openSettingsModal() {
    if (!state.user) return;
    const s = getSettings();
    $("setFullName").value = state.user.name || "";
    $("setRollNo").value = state.user.rollNo || "";
    $("setDepartment").value = state.user.department || "";
    $("setTargetPct").value = state.user.targetPct || 85;
    $("setGeminiKey").value = s.geminiApiKey || "";
    $("setGeminiModel").value = s.geminiModel || "gemini-2.5-flash";
    $("settingsModal").classList.remove("hidden");
  }

  /* ==================== MORE INFO ==================== */
  function bindInfoEvents() {
    const copyBtn = $("copyEmailBtn");
    if (!copyBtn) return;
    copyBtn.addEventListener("click", async () => {
      const email = "akhilks0777@gmail.com";
      try {
        await navigator.clipboard.writeText(email);
        toast(`Copied ${email}!`, "success");
      } catch {
        toast(`Email: ${email}`);
      }
    });
  }

  /* ==================== HELPERS ==================== */
  function safeFileName(str) {
    return String(str || "student").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
  }

  function downloadTextFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  document.addEventListener("DOMContentLoaded", init);
})();
