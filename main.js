/* =========================================================
   FIFA World Cup 2026 — scroll-driven trophy sequence
   240 frames mapped to scroll. rAF lerp for buttery scrubbing.
   ========================================================= */
(() => {
  "use strict";

  const FRAME_COUNT = 240;
  const framePath = (i) => `frames/frame_${String(i).padStart(4, "0")}.webp`;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const canvas = document.getElementById("frameCanvas");
  const ctx = canvas.getContext("2d", { alpha: false });
  const sequence = document.getElementById("sequence");
  const moments = Array.from(document.querySelectorAll(".moment"));
  const loader = document.getElementById("loader");
  const loaderFill = document.getElementById("loaderFill");
  const loaderPct = document.getElementById("loaderPct");

  const images = new Array(FRAME_COUNT);
  let loaded = 0;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  /* ---------- canvas sizing (cover fit, DPR-aware) ---------- */
  function sizeCanvas() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(window.innerWidth * dpr);
    canvas.height = Math.round(window.innerHeight * dpr);
  }

  function drawCover(img) {
    if (!img) return;
    const cw = canvas.width;
    const ch = canvas.height;
    const ir = img.width / img.height;
    const cr = cw / ch;
    let w, h, x, y;
    if (cr > ir) { w = cw; h = cw / ir; x = 0; y = (ch - h) / 2; }
    else { h = ch; w = ch * ir; x = (cw - w) / 2; y = 0; }
    ctx.drawImage(img, x, y, w, h);
  }

  /* ---------- preload ---------- */
  function preload() {
    for (let i = 0; i < FRAME_COUNT; i++) {
      const img = new Image();
      img.decoding = "async";
      img.onload = img.onerror = () => {
        loaded++;
        const pct = Math.round((loaded / FRAME_COUNT) * 100);
        loaderFill.style.width = pct + "%";
        loaderPct.textContent = pct + "%";
        if (loaded === FRAME_COUNT) onReady();
      };
      img.src = framePath(i + 1);
      images[i] = img;
    }
  }

  /* ---------- scroll → frame mapping ---------- */
  let targetFrame = 0;
  let currentFrame = 0;
  let progress = 0;

  function computeProgress() {
    const rect = sequence.getBoundingClientRect();
    const total = sequence.offsetHeight - window.innerHeight;
    if (total <= 0) return 0;
    return Math.min(1, Math.max(0, -rect.top / total));
  }

  /* ---------- moment opacity curves ---------- */
  // each moment fades in then out across a slice of the timeline
  const MOMENTS = [
    { el: moments[0], in: -0.2, peakA: -0.1, peakB: 0.22, out: 0.30 },
    { el: moments[1], in: 0.36, peakA: 0.44, peakB: 0.58, out: 0.66 },
    { el: moments[2], in: 0.72, peakA: 0.80, peakB: 0.96, out: 1.01 },
  ];

  function smoothstep(a, b, t) {
    const x = Math.min(1, Math.max(0, (t - a) / (b - a)));
    return x * x * (3 - 2 * x);
  }

  function updateMoments(p) {
    for (const m of MOMENTS) {
      if (!m.el) continue;
      const rise = smoothstep(m.in, m.peakA, p);
      const fall = 1 - smoothstep(m.peakB, m.out, p);
      const o = Math.min(rise, fall);
      m.el.style.opacity = o.toFixed(3);
      m.el.style.transform =
        (m.el.classList.contains("moment--2") ? "translate(-50%, -50%) " : "") +
        `translateY(${(1 - o) * 22}px)`;
    }
  }

  /* ---------- render loop ---------- */
  function render() {
    // ease current toward target for film-like scrub
    currentFrame += (targetFrame - currentFrame) * 0.18;
    const idx = Math.min(FRAME_COUNT - 1, Math.max(0, Math.round(currentFrame)));
    drawCover(images[idx]);
    if (Math.abs(targetFrame - currentFrame) > 0.05) {
      requestAnimationFrame(render);
    } else {
      ticking = false;
    }
  }

  let ticking = false;
  function onScroll() {
    progress = computeProgress();
    targetFrame = progress * (FRAME_COUNT - 1);
    updateMoments(progress);
    if (!ticking) { ticking = true; requestAnimationFrame(render); }
  }

  /* ---------- nav stuck state ---------- */
  const nav = document.getElementById("nav");
  function onNav() {
    nav.classList.toggle("is-stuck", window.scrollY > 40);
  }

  /* ---------- reveals + count-up ---------- */
  function initReveals() {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.add("is-in");
        const num = e.target.querySelector("[data-count]");
        if (num) countUp(num);
        io.unobserve(e.target);
      });
    }, { threshold: 0.3 });
    document.querySelectorAll(".reveal").forEach((el) => io.observe(el));
  }

  function countUp(el) {
    if (reduceMotion) return;
    const end = parseInt(el.dataset.count, 10);
    const dur = 1100;
    let startTime = null;
    function step(ts) {
      if (startTime === null) startTime = ts;
      const t = Math.min(1, (ts - startTime) / dur);
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = Math.round(end * eased);
      if (t < 1) requestAnimationFrame(step);
      else el.textContent = end;
    }
    requestAnimationFrame(step);
  }

  /* ---------- ready ---------- */
  function onReady() {
    loader.classList.add("is-done");
    sizeCanvas();
    drawCover(images[0]);
    onScroll();
    initReveals();
    onNav();
    // debug: ?seek=0.45 scrolls to a fraction of the sequence (for verification screenshots)
    const seek = new URLSearchParams(location.search).get("seek");
    if (seek !== null) {
      const f = Math.min(1, Math.max(0, parseFloat(seek)));
      const total = sequence.offsetHeight - window.innerHeight;
      window.scrollTo({ top: Math.round(total * f), behavior: "instant" });
      currentFrame = f * (FRAME_COUNT - 1); // snap, skip lerp for static capture
      onScroll();
    }
  }

  /* ---------- wiring ---------- */
  sizeCanvas();
  drawCover(images[0]); // may be blank until first decodes; redrawn onReady

  if (reduceMotion) {
    // Static: show a strong frame, reveal hero text, skip scrubbing
    let shown = 0;
    const probe = new Image();
    probe.onload = () => { sizeCanvas(); drawCover(probe); loader.classList.add("is-done"); };
    probe.src = framePath(1);
    images[0] = probe;
    initReveals();
    window.addEventListener("resize", () => { sizeCanvas(); drawCover(images[0]); });
    document.querySelectorAll(".reveal [data-count]").forEach((n) => { n.textContent = n.dataset.count; });
    return;
  }

  preload();

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("scroll", onNav, { passive: true });
  window.addEventListener("resize", () => {
    sizeCanvas();
    const idx = Math.min(FRAME_COUNT - 1, Math.max(0, Math.round(currentFrame)));
    drawCover(images[idx]);
  }, { passive: true });
})();
