/**
 * Zero-Dependency Interactive SVG Chart Library
 * Renders crisp, theme-aware, responsive charts offline (no CDN required):
 *  - renderBarChart: Subject-wise percentage bar chart with color coding + benchmark line + tooltips
 *  - renderTrendChart: Exam-to-exam performance line/area chart
 *  - renderDonutChart: Grade tier distribution donut chart
 *  - renderRadarChart: Top subjects mastery radar chart
 */
(function () {
  let tooltipEl = null;

  function ensureTooltip() {
    if (!tooltipEl) {
      tooltipEl = document.createElement("div");
      tooltipEl.className = "chart-tooltip";
      tooltipEl.style.display = "none";
      document.body.appendChild(tooltipEl);
    }
    return tooltipEl;
  }

  function showTooltip(e, html) {
    const tip = ensureTooltip();
    tip.innerHTML = html;
    tip.style.display = "block";
    const pad = 14;
    const rect = tip.getBoundingClientRect();
    let x = e.clientX + pad;
    let y = e.clientY - rect.height - 10;
    if (x + rect.width > window.innerWidth - 10) x = e.clientX - rect.width - pad;
    if (y < 10) y = e.clientY + pad;
    tip.style.left = `${x}px`;
    tip.style.top = `${y}px`;
  }

  function hideTooltip() {
    if (tooltipEl) tooltipEl.style.display = "none";
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  function shortLabel(name, maxLen = 12) {
    const clean = String(name || "").replace(/\s*\([^)]*\)\s*/g, "").trim();
    if (clean.length <= maxLen) return clean;
    const words = clean.split(/\s+/);
    if (words.length >= 2) {
      const abbr = words.map((w) => (w.length > 3 ? w.slice(0, 3) : w)).join(" ");
      if (abbr.length <= maxLen + 2) return abbr;
    }
    return clean.slice(0, maxLen - 1) + "…";
  }

  function emptyState(container, msg) {
    container.innerHTML = `<div class="chart-empty"><span>${escapeHtml(msg)}</span></div>`;
  }

  function renderBarChart(container, subjectSummaries, options = {}) {
    if (!container) return;
    if (!subjectSummaries || subjectSummaries.length === 0) {
      return emptyState(container, "Add subject marks to see your performance chart.");
    }

    const data = options.sort === "alpha"
      ? [...subjectSummaries].sort((a, b) => a.subject.localeCompare(b.subject))
      : subjectSummaries;

    const width = Math.max(container.clientWidth || 620, 420);
    const height = options.height || 290;
    const margin = { top: 24, right: 20, bottom: 58, left: 44 };
    const plotW = width - margin.left - margin.right;
    const plotH = height - margin.top - margin.bottom;
    const targetPct = options.targetPct || 85;

    const step = plotW / data.length;
    const barW = Math.min(48, Math.max(14, step * 0.62));

    let grid = "";
    [0, 25, 50, 75, 100].forEach((val) => {
      const y = margin.top + plotH - (val / 100) * plotH;
      grid += `
        <line x1="${margin.left}" y1="${y}" x2="${width - margin.right}" y2="${y}" class="chart-grid-line" />
        <text x="${margin.left - 8}" y="${y + 4}" text-anchor="end" class="chart-axis-text">${val}%</text>
      `;
    });

    const targetY = margin.top + plotH - (Math.min(100, Math.max(0, targetPct)) / 100) * plotH;
    const targetLine = `
      <line x1="${margin.left}" y1="${targetY}" x2="${width - margin.right}" y2="${targetY}" class="chart-target-line" />
      <text x="${width - margin.right}" y="${targetY - 5}" text-anchor="end" class="chart-target-label">Target ${targetPct}%</text>
    `;

    let bars = "";
    data.forEach((d, i) => {
      const pct = Math.min(100, Math.max(0, d.percentage));
      const bh = (pct / 100) * plotH;
      const x = margin.left + i * step + (step - barW) / 2;
      const y = margin.top + plotH - bh;
      const color = d.gradeInfo.color;
      const lbl = shortLabel(d.subject, data.length > 8 ? 9 : 13);
      const valY = Math.max(margin.top + 10, y - 6);

      bars += `
        <g class="chart-bar-group" data-idx="${i}">
          <rect x="${x}" y="${margin.top}" width="${barW}" height="${plotH}" rx="8" class="chart-bar-track" />
          <rect x="${x}" y="${y}" width="${barW}" height="${bh}" rx="8" fill="${color}" class="chart-bar-fill" />
          <text x="${x + barW / 2}" y="${valY}" text-anchor="middle" class="chart-value-text">${Math.round(pct)}%</text>
          <text x="${x + barW / 2}" y="${margin.top + plotH + 18}" text-anchor="middle" class="chart-axis-text">${escapeHtml(lbl)}</text>
          <text x="${x + barW / 2}" y="${margin.top + plotH + 34}" text-anchor="middle" class="chart-grade-pill" fill="${color}">${escapeHtml(d.gradeInfo.grade)}</text>
        </g>
      `;
    });

    container.innerHTML = `
      <svg viewBox="0 0 ${width} ${height}" class="chart-svg" role="img" aria-label="Subject-wise marks bar chart">
        ${grid}
        ${bars}
        ${targetLine}
      </svg>
    `;

    container.querySelectorAll(".chart-bar-group").forEach((g) => {
      const d = data[Number(g.dataset.idx)];
      g.addEventListener("mousemove", (e) => {
        const trendHtml = d.trend != null
          ? `<div class="tip-row"><span>Trend</span><strong style="color:${d.trend >= 0 ? "#10b981" : "#ef4444"}">${d.trend >= 0 ? "+" : ""}${d.trend}%</strong></div>`
          : "";
        const attHtml = d.attendance != null
          ? `<div class="tip-row"><span>Attendance</span><strong>${d.attendance}%</strong></div>`
          : "";
        showTooltip(
          e,
          `<div class="tip-title">${escapeHtml(d.subject)}</div>
           <div class="tip-row"><span>Percentage</span><strong style="color:${d.gradeInfo.color}">${d.percentage}% (${d.gradeInfo.grade})</strong></div>
           <div class="tip-row"><span>Total Marks</span><strong>${d.totalMarks} / ${d.totalMax}</strong></div>
           <div class="tip-row"><span>Average</span><strong>${d.averageMarks}</strong></div>
           ${attHtml}
           ${trendHtml}`
        );
      });
      g.addEventListener("mouseleave", hideTooltip);
    });
  }

  function renderTrendChart(container, examTrends, options = {}) {
    if (!container) return;
    if (!examTrends || examTrends.length === 0) {
      return emptyState(container, "Add marks tagged by exam to see trends over time.");
    }

    const width = Math.max(container.clientWidth || 500, 360);
    const height = options.height || 240;
    const margin = { top: 24, right: 26, bottom: 44, left: 44 };
    const plotW = width - margin.left - margin.right;
    const plotH = height - margin.top - margin.bottom;

    let grid = "";
    [0, 25, 50, 75, 100].forEach((val) => {
      const y = margin.top + plotH - (val / 100) * plotH;
      grid += `
        <line x1="${margin.left}" y1="${y}" x2="${width - margin.right}" y2="${y}" class="chart-grid-line" />
        <text x="${margin.left - 8}" y="${y + 4}" text-anchor="end" class="chart-axis-text">${val}%</text>
      `;
    });

    const points = examTrends.map((t, i) => {
      const x = examTrends.length === 1
        ? margin.left + plotW / 2
        : margin.left + (i / (examTrends.length - 1)) * plotW;
      const y = margin.top + plotH - (Math.min(100, Math.max(0, t.percentage)) / 100) * plotH;
      return { x, y, ...t };
    });

    const linePath = points.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
    const areaPath = points.length > 1
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(margin.top + plotH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(margin.top + plotH).toFixed(1)} Z`
      : "";

    const gradId = `trendGrad_${Math.random().toString(36).slice(2, 7)}`;

    const dots = points
      .map(
        (p, i) => `
      <g class="chart-dot-group" data-idx="${i}">
        <circle cx="${p.x}" cy="${p.y}" r="14" fill="transparent" />
        <circle cx="${p.x}" cy="${p.y}" r="5.5" class="chart-dot" />
        <text x="${p.x}" y="${p.y - 11}" text-anchor="middle" class="chart-value-text">${p.percentage}%</text>
        <text x="${p.x}" y="${margin.top + plotH + 20}" text-anchor="middle" class="chart-axis-text">${escapeHtml(shortLabel(p.exam, 14))}</text>
      </g>`
      )
      .join("");

    container.innerHTML = `
      <svg viewBox="0 0 ${width} ${height}" class="chart-svg" role="img" aria-label="Exam performance trend chart">
        <defs>
          <linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#6366f1" stop-opacity="0.32" />
            <stop offset="100%" stop-color="#6366f1" stop-opacity="0.02" />
          </linearGradient>
        </defs>
        ${grid}
        ${areaPath ? `<path d="${areaPath}" fill="url(#${gradId})" />` : ""}
        ${points.length > 1 ? `<path d="${linePath}" fill="none" stroke="#6366f1" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />` : ""}
        ${dots}
      </svg>
    `;

    container.querySelectorAll(".chart-dot-group").forEach((g) => {
      const p = points[Number(g.dataset.idx)];
      g.addEventListener("mousemove", (e) => {
        showTooltip(
          e,
          `<div class="tip-title">${escapeHtml(p.exam)}</div>
           <div class="tip-row"><span>Percentage</span><strong>${p.percentage}%</strong></div>
           <div class="tip-row"><span>Total Marks</span><strong>${p.totalMarks} / ${p.totalMax}</strong></div>
           <div class="tip-row"><span>Average</span><strong>${p.averageMarks}</strong></div>
           <div class="tip-row"><span>Subjects</span><strong>${p.count}</strong></div>`
        );
      });
      g.addEventListener("mouseleave", hideTooltip);
    });
  }

  function renderDonutChart(container, gradeDistribution, totalSubjects) {
    if (!container) return;
    if (!totalSubjects) return emptyState(container, "No grade distribution yet.");

    const size = 180;
    const cx = size / 2;
    const cy = size / 2;
    const r = 64;
    const circumference = 2 * Math.PI * r;

    let offset = 0;
    const segments = gradeDistribution
      .filter((b) => b.count > 0)
      .map((b) => {
        const frac = b.count / totalSubjects;
        const dash = frac * circumference;
        const seg = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${b.color}" stroke-width="22" stroke-dasharray="${dash} ${circumference - dash}" stroke-dashoffset="${-offset}" class="donut-seg" data-label="${escapeHtml(b.label)}" data-count="${b.count}" data-pct="${Math.round(frac * 100)}" />`;
        offset += dash;
        return seg;
      })
      .join("");

    const legend = gradeDistribution
      .map(
        (b) => `
      <div class="donut-legend-item">
        <span class="donut-dot" style="background:${b.color}"></span>
        <span class="donut-legend-label">${escapeHtml(b.label)}</span>
        <strong>${b.count}</strong>
      </div>`
      )
      .join("");

    container.innerHTML = `
      <div class="donut-wrap">
        <svg viewBox="0 0 ${size} ${size}" class="donut-svg" role="img" aria-label="Grade distribution donut chart">
          <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" class="donut-track" stroke-width="22" />
          <g transform="rotate(-90 ${cx} ${cy})">${segments}</g>
          <text x="${cx}" y="${cy - 4}" text-anchor="middle" class="donut-center-val">${totalSubjects}</text>
          <text x="${cx}" y="${cy + 14}" text-anchor="middle" class="donut-center-lbl">Subjects</text>
        </svg>
        <div class="donut-legend">${legend}</div>
      </div>
    `;

    container.querySelectorAll(".donut-seg").forEach((seg) => {
      seg.addEventListener("mousemove", (e) => {
        showTooltip(
          e,
          `<div class="tip-title">${escapeHtml(seg.dataset.label)}</div>
           <div class="tip-row"><span>Subjects</span><strong>${seg.dataset.count} (${seg.dataset.pct}%)</strong></div>`
        );
      });
      seg.addEventListener("mouseleave", hideTooltip);
    });
  }

  function renderRadarChart(container, subjectSummaries) {
    if (!container) return;
    const data = (subjectSummaries || []).slice(0, 8);
    if (data.length < 3) {
      return emptyState(container, "Add at least 3 subjects to unlock the radar mastery chart.");
    }

    const size = 270;
    const cx = size / 2;
    const cy = size / 2;
    const maxR = 88;
    const n = data.length;

    let rings = "";
    [0.25, 0.5, 0.75, 1].forEach((scale) => {
      const pts = data
        .map((_, i) => {
          const ang = (Math.PI * 2 * i) / n - Math.PI / 2;
          return `${(cx + Math.cos(ang) * maxR * scale).toFixed(1)},${(cy + Math.sin(ang) * maxR * scale).toFixed(1)}`;
        })
        .join(" ");
      rings += `<polygon points="${pts}" class="radar-ring" />`;
    });

    let axes = "";
    let labels = "";
    data.forEach((d, i) => {
      const ang = (Math.PI * 2 * i) / n - Math.PI / 2;
      const x2 = cx + Math.cos(ang) * maxR;
      const y2 = cy + Math.sin(ang) * maxR;
      axes += `<line x1="${cx}" y1="${cy}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" class="radar-axis" />`;
      const lx = cx + Math.cos(ang) * (maxR + 22);
      const ly = cy + Math.sin(ang) * (maxR + 20);
      const anchor = Math.cos(ang) > 0.2 ? "start" : Math.cos(ang) < -0.2 ? "end" : "middle";
      labels += `<text x="${lx.toFixed(1)}" y="${(ly + 4).toFixed(1)}" text-anchor="${anchor}" class="chart-axis-text">${escapeHtml(shortLabel(d.subject, 10))}</text>`;
    });

    const dataPts = data
      .map((d, i) => {
        const ang = (Math.PI * 2 * i) / n - Math.PI / 2;
        const r = (Math.min(100, Math.max(0, d.percentage)) / 100) * maxR;
        return `${(cx + Math.cos(ang) * r).toFixed(1)},${(cy + Math.sin(ang) * r).toFixed(1)}`;
      })
      .join(" ");

    const dots = data
      .map((d, i) => {
        const ang = (Math.PI * 2 * i) / n - Math.PI / 2;
        const r = (Math.min(100, Math.max(0, d.percentage)) / 100) * maxR;
        const x = cx + Math.cos(ang) * r;
        const y = cy + Math.sin(ang) * r;
        return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.5" fill="${d.gradeInfo.color}" class="radar-dot" data-idx="${i}" />`;
      })
      .join("");

    container.innerHTML = `
      <svg viewBox="0 0 ${size} ${size}" class="chart-svg radar-svg" role="img" aria-label="Subject strengths radar chart">
        ${rings}
        ${axes}
        <polygon points="${dataPts}" class="radar-area" />
        ${dots}
        ${labels}
      </svg>
    `;

    container.querySelectorAll(".radar-dot").forEach((dot) => {
      const d = data[Number(dot.dataset.idx)];
      dot.addEventListener("mousemove", (e) => {
        showTooltip(
          e,
          `<div class="tip-title">${escapeHtml(d.subject)}</div>
           <div class="tip-row"><span>Score</span><strong style="color:${d.gradeInfo.color}">${d.percentage}% (${d.gradeInfo.grade})</strong></div>
           <div class="tip-row"><span>Total</span><strong>${d.totalMarks} / ${d.totalMax}</strong></div>`
        );
      });
      dot.addEventListener("mouseleave", hideTooltip);
    });
  }

  window.Charts = {
    renderBarChart,
    renderTrendChart,
    renderDonutChart,
    renderRadarChart
  };
})();
