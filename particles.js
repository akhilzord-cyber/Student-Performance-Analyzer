/**
 * EduPulse AI — Live Neural Constellation Backdrop
 * Lightweight 60fps Canvas animation (zero dependencies, 100% offline).
 * Floating glowing nodes + delicate AI connecting lines that gently react to the mouse.
 */
(function () {
  function initParticles() {
    const canvas = document.getElementById("bgParticles");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    const mouse = { x: -9999, y: -9999 };
    const nodes = [];
    let rafId = null;

    function getThemeColors() {
      const dark = document.documentElement.getAttribute("data-theme") === "dark";
      return dark
        ? {
            dot: ["rgba(129,140,248,0.85)", "rgba(56,189,248,0.8)", "rgba(52,211,153,0.75)", "rgba(192,132,252,0.75)"],
            line: "129, 140, 248",
            mouseLine: "52, 211, 153",
            lineAlpha: 0.28
          }
        : {
            dot: ["rgba(79,70,229,0.65)", "rgba(14,165,233,0.62)", "rgba(16,185,129,0.58)", "rgba(168,85,247,0.52)"],
            line: "79, 70, 229",
            mouseLine: "14, 165, 233",
            lineAlpha: 0.2
          };
    }

    function resize() {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const targetCount = Math.max(28, Math.min(68, Math.floor((width * height) / 22000)));
      while (nodes.length < targetCount) {
        nodes.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.72,
          vy: (Math.random() - 0.5) * 0.72,
          r: 2 + Math.random() * 2.8,
          cIdx: Math.floor(Math.random() * 4),
          phase: Math.random() * Math.PI * 2
        });
      }
      if (nodes.length > targetCount) nodes.length = targetCount;
    }

    function tick() {
      ctx.clearRect(0, 0, width, height);
      const colors = getThemeColors();
      const maxDist = 145;
      const mouseDist = 180;

      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        n.x += n.vx;
        n.y += n.vy;
        n.phase += 0.035;

        if (n.x < -10) n.x = width + 10;
        else if (n.x > width + 10) n.x = -10;
        if (n.y < -10) n.y = height + 10;
        else if (n.y > height + 10) n.y = -10;

        // Subtle mouse link
        const mdx = mouse.x - n.x;
        const mdy = mouse.y - n.y;
        const md = Math.hypot(mdx, mdy);
        if (md < mouseDist) {
          ctx.beginPath();
          ctx.moveTo(n.x, n.y);
          ctx.lineTo(mouse.x, mouse.y);
          ctx.strokeStyle = `rgba(${colors.mouseLine}, ${(1 - md / mouseDist) * 0.45})`;
          ctx.lineWidth = 1.25;
          ctx.stroke();
        }

        // Node-to-node links
        for (let j = i + 1; j < nodes.length; j++) {
          const m = nodes[j];
          const dx = n.x - m.x;
          const dy = n.y - m.y;
          const d = Math.hypot(dx, dy);
          if (d < maxDist) {
            ctx.beginPath();
            ctx.moveTo(n.x, n.y);
            ctx.lineTo(m.x, m.y);
            ctx.strokeStyle = `rgba(${colors.line}, ${(1 - d / maxDist) * colors.lineAlpha})`;
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }

        // Glowing pulsing dot
        const pulse = 1 + Math.sin(n.phase) * 0.28;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r * pulse, 0, Math.PI * 2);
        ctx.fillStyle = colors.dot[n.cIdx];
        ctx.fill();
      }

      rafId = window.requestAnimationFrame(tick);
    }

    window.addEventListener("resize", resize);
    window.addEventListener("mousemove", (e) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
    });
    window.addEventListener("mouseleave", () => {
      mouse.x = -9999;
      mouse.y = -9999;
    });

    resize();
    if (!rafId) rafId = window.requestAnimationFrame(tick);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initParticles);
  } else {
    initParticles();
  }
})();
