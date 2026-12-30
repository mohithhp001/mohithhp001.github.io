// A working visual-inspection line. Nothing here is pre-scripted: every gear under the
// camera is rasterised, given sensor noise, then compared with a clean reference image.
const SIZE = 200, HALF = SIZE / 2, MIN_AREA = 14;
const TOOTH = "M-14-86h28l5 17 18 8 16-9 20 20-9 16 8 18 17 5v28l-17 5-8 18 9 16-20 20-16-9-18 8-5 17h-28l-5-17-18-8-16 9-20-20 9-16-8-18-17-5v-28l17-5 8-18-9-16 20-20 16 9 18-8z";
const rnd = (a, b) => a + Math.random() * (b - a);

/** Compare two greyscale images; return every connected region that differs, largest first. */
export function findDefects(img, ref, size, threshold, minArea = MIN_AREA) {
  const n = size * size, diff = new Float32Array(n);
  // 3x3 mean of the signed difference: averages noise away, keeps real marks.
  for (let y = 1; y < size - 1; y++) for (let x = 1; x < size - 1; x++) {
    let s = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const k = (y + j) * size + x + i; s += img[k] - ref[k];
    }
    diff[y * size + x] = Math.abs(s / 9);
  }
  const seen = new Uint8Array(n), stack = [];
  const found = [];
  for (let p = 0; p < n; p++) {
    if (seen[p] || diff[p] <= threshold) continue;
    const r = { area: 0, x0: size, y0: size, x1: 0, y1: 0 };
    stack.push(p); seen[p] = 1;
    while (stack.length) {
      const q = stack.pop(), x = q % size, y = (q / size) | 0;
      r.area++;
      if (x < r.x0) r.x0 = x; if (x > r.x1) r.x1 = x;
      if (y < r.y0) r.y0 = y; if (y > r.y1) r.y1 = y;
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
        const nx = x + i, ny = y + j, k = ny * size + nx;
        if (nx < 0 || ny < 0 || nx >= size || ny >= size || seen[k] || diff[k] <= threshold) continue;
        seen[k] = 1; stack.push(k);
      }
    }
    if (r.area >= minArea) found.push(r);
  }
  return found.sort((a, b) => b.area - a.area);
}

function start() {
  const canvas = document.getElementById("belt"), ctx = canvas.getContext("2d");
  const out = document.getElementById("verdict"), slider = document.getElementById("sens");
  const playBtn = document.getElementById("play"), nextBtn = document.getElementById("next"), markBtn = document.getElementById("mark");
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const gearPath = new Path2D(); gearPath.addPath(new Path2D(TOOTH), new DOMMatrix([1, 0, 0, 1, 0, 3]));

  const shot = document.createElement("canvas"); shot.width = shot.height = SIZE;
  const sctx = shot.getContext("2d", { willReadFrequently: true });

  function gear(c, marks) {
    const g = c.createLinearGradient(-86, -86, 86, 86);
    g.addColorStop(0, "#eceef1"); g.addColorStop(1, "#9ba2ad");
    c.fillStyle = g; c.fill(gearPath);
    c.strokeStyle = "#15171c"; c.lineWidth = 4; c.lineJoin = "round"; c.stroke(gearPath);
    c.fillStyle = "#c9cdd4"; c.beginPath(); c.arc(0, 0, 45, 0, 7); c.fill();
    c.fillStyle = "#15171c"; c.beginPath(); c.arc(0, 0, 19, 0, 7); c.fill();
    c.save(); c.clip(gearPath);
    c.strokeStyle = "#5b3a33"; c.lineCap = "round";
    for (const m of marks) {
      c.lineWidth = m.w; c.beginPath();
      m.pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
      if (m.pts.length === 1) c.lineTo(m.pts[0][0] + .1, m.pts[0][1]);
      c.stroke();
    }
    c.restore();
  }
  function photograph(marks, noise) {
    sctx.setTransform(1, 0, 0, 1, 0, 0); sctx.fillStyle = "#59606e"; sctx.fillRect(0, 0, SIZE, SIZE);
    sctx.translate(HALF, HALF); gear(sctx, marks);
    const d = sctx.getImageData(0, 0, SIZE, SIZE).data, grey = new Float32Array(SIZE * SIZE);
    for (let i = 0; i < grey.length; i++)
      grey[i] = d[i * 4] * .299 + d[i * 4 + 1] * .587 + d[i * 4 + 2] * .114 + (noise ? (Math.random() + Math.random() + Math.random() - 1.5) * noise : 0);
    return grey;
  }
  const reference = photograph([], 0);

  const scratch = () => {
    const a = rnd(0, 6.28), r = rnd(30, 58), b = rnd(0, 6.28);
    let x = Math.cos(a) * r, y = Math.sin(a) * r; const pts = [[x, y]];
    for (let i = 0; i < 3; i++) { x += Math.cos(b + rnd(-.7, .7)) * 11; y += Math.sin(b + rnd(-.7, .7)) * 11; pts.push([x, y]); }
    return { w: rnd(2.5, 5), pts };
  };
  const make = bad => ({ marks: bad ? [scratch()] : [], result: null });

  let W, H, S, pitch, camX, gearY, gears = [make(false)], shift = 0, playing = !still, drawing = null;
  let phase = "wait", t0 = performance.now(), hold = 2600, passed = 0, rejected = 0, visible = true;
  const mid = () => (gears.length - 1) / 2;
  const current = () => gears[mid()];

  function size() {
    const r = canvas.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
    W = r.width; H = r.height; canvas.width = W * d; canvas.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0);
    S = Math.min(1, H / 430); pitch = 262 * S; camX = W / 2; gearY = H - 156 * S;
    const need = Math.ceil(W / pitch / 2 + 1) * 2 + 1;
    while (gears.length < need) { gears.unshift(make(Math.random() < .35)); gears.push(make(false)); }
    while (gears.length > need) { gears.pop(); gears.shift(); }
  }
  function inspect(count) {
    const g = current(), before = g.result, t = performance.now();
    const boxes = findDefects(photograph(g.marks, 42), reference, SIZE, +slider.value);
    const ms = performance.now() - t, box = boxes.length > 0, area = boxes.reduce((a, r) => a + r.area, 0);
    g.result = { box, boxes: boxes.slice(0, 5) };
    if (count) box ? rejected++ : passed++;
    else if (before && !!before.box !== !!box) { box ? (rejected++, passed--) : (passed++, rejected--); }
    out.textContent = (box ? `Rejected. ${area} pixels differ from a clean gear.` : "Passed. No difference above the threshold.")
      + ` Checked in ${ms.toFixed(1)} ms. ${passed} passed and ${rejected} rejected so far.`;
  }
  function advance() {
    gears.pop(); gears.unshift(make(Math.random() < .35)); shift = 0; phase = "wait"; t0 = performance.now(); hold = 2200; inspect(true);
  }
  const step = () => { if (phase === "move") return; if (still) advance(); else { phase = "move"; t0 = performance.now(); } };

  function draw() {
    const c = ctx, k = S; c.clearRect(0, 0, W, H);
    c.fillStyle = "#d99f00"; c.fillRect(0, 34 * k, W, 16 * k);
    const by = gearY + 88 * k;
    // light cone, then camera
    const lit = c.createLinearGradient(0, 120 * k, 0, by);
    lit.addColorStop(0, "rgba(255,255,255,.95)"); lit.addColorStop(1, "rgba(255,255,255,.3)");
    c.fillStyle = lit; c.beginPath(); c.moveTo(camX - 40 * k, 118 * k); c.lineTo(camX + 40 * k, 118 * k); c.lineTo(camX + 132 * k, by); c.lineTo(camX - 132 * k, by); c.fill();
    c.fillStyle = "#15171c"; c.fillRect(camX - 14 * k, 0, 28 * k, 40 * k);
    c.fillStyle = "#2a2e37"; c.fillRect(camX - 66 * k, 32 * k, 132 * k, 66 * k);
    c.fillStyle = "#4a505d"; c.fillRect(camX - 66 * k, 32 * k, 132 * k, 16 * k);
    c.fillStyle = "#15171c"; c.fillRect(camX - 42 * k, 98 * k, 84 * k, 20 * k);
    const res = current().result, on = phase === "wait" && res;
    c.fillStyle = on ? (res.box ? "#ff5038" : "#4fd18b") : "#8b909c"; c.beginPath(); c.arc(camX + 46 * k, 74 * k, 7 * k, 0, 7); c.fill();
    // belt
    c.fillStyle = "#2a2e37"; c.fillRect(0, by, W, 40 * k); c.fillStyle = "#59606e"; c.fillRect(0, by, W, 8 * k);
    c.fillStyle = "#15171c"; c.fillRect(0, by + 40 * k, W, H);
    c.fillStyle = "#59606e"; for (let x = camX % (pitch / 1.5); x < W + 30; x += pitch / 1.5) { c.beginPath(); c.arc(x, by + 40 * k, 19 * k, 0, 7); c.fill(); }
    gears.forEach((g, i) => {
      const x = camX + (i - mid()) * pitch + shift; if (x < -pitch || x > W + pitch) return;
      c.save(); c.translate(x, gearY); c.scale(k, k); gear(c, g.marks);
      if (g.result && g.result.box) {
        const p = 7; c.strokeStyle = "#1b3fd8"; c.lineWidth = 5;
        for (const r of g.result.boxes) c.strokeRect(r.x0 - HALF - p, r.y0 - HALF - p, r.x1 - r.x0 + 2 * p, r.y1 - r.y0 + 2 * p);
        const b = g.result.boxes[0], bx = b.x0 - HALF - p, y = b.y0 - HALF - p;
        c.fillStyle = "#1b3fd8"; c.fillRect(bx - 2.5, y - 32, 86, 32);
        c.fillStyle = "#fff"; c.font = "700 20px Archivo,Arial,sans-serif"; c.fillText("Defect", bx + 9, y - 9);
      }
      c.restore();
    });
  }
  function frame(t) {
    if (visible) {
      if (phase === "move") { const p = Math.min(1, (t - t0) / 900), e = p < .5 ? 2 * p * p : 1 - (2 - 2 * p) ** 2 / 2; shift = e * pitch; if (p === 1) advance(); }
      else if (playing && !drawing && t - t0 > hold) step();
      draw();
    }
    requestAnimationFrame(frame);
  }

  function at(e) {
    const r = canvas.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
    const i = Math.round((px - camX - shift) / pitch + mid()), g = gears[i];
    return g && { g, x: (px - camX - shift - (i - mid()) * pitch) / S, y: (py - gearY) / S };
  }
  canvas.addEventListener("pointerdown", e => {
    if (phase === "move") return;
    const h = at(e); if (!h || Math.hypot(h.x, h.y) > 92) return;
    canvas.setPointerCapture(e.pointerId); drawing = { g: h.g, m: { w: 4, pts: [[h.x, h.y]] } }; h.g.marks.push(drawing.m);
  });
  canvas.addEventListener("pointermove", e => {
    if (!drawing) return; const h = at(e); if (h && h.g === drawing.g) drawing.m.pts.push([h.x, h.y]);
  });
  const end = () => {
    if (!drawing) return; const g = drawing.g; drawing = null; t0 = performance.now(); hold = 3600;
    if (g === current()) inspect(false); else g.result = null;
  };
  canvas.addEventListener("pointerup", end); canvas.addEventListener("pointercancel", end);
  markBtn.addEventListener("click", () => { if (phase === "move") return; current().marks.push(scratch()); t0 = performance.now(); hold = 3600; inspect(false); });
  nextBtn.addEventListener("click", step);
  const label = () => { playBtn.textContent = playing ? "Pause the belt" : "Run the belt"; };
  playBtn.addEventListener("click", () => { playing = !playing; t0 = performance.now(); hold = 300; label(); });
  slider.addEventListener("input", () => { t0 = performance.now(); hold = 3000; if (phase === "wait") inspect(false); });
  new ResizeObserver(size).observe(canvas);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; t0 = performance.now(); }).observe(canvas);
  size(); gears[mid() + 1] = make(true); gears[mid()] = make(false); current().marks.push({ w: 4, pts: [[22, -38], [34, -24], [29, -14], [46, 4]] });
  for (const g of gears.slice(mid() + 1)) {
    const boxes = findDefects(photograph(g.marks, 42), reference, SIZE, +slider.value);
    g.result = { box: boxes.length > 0, boxes: boxes.slice(0, 5) };
  }
  label(); inspect(true); requestAnimationFrame(frame);
}

function filters() {
  const box = document.querySelector(".pick"), items = [...document.querySelectorAll("[data-k]")], count = document.querySelector(".count");
  box.hidden = false;
  count.textContent = `Showing all ${items.length} projects`;
  box.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    box.querySelectorAll("button").forEach(o => o.setAttribute("aria-pressed", o === b));
    let n = 0; items.forEach(i => { const ok = !b.value || i.dataset.k.split(" ").includes(b.value); i.hidden = !ok; n += ok; });
    document.querySelectorAll(".grp").forEach(g => { g.hidden = !g.querySelector("[data-k]:not([hidden])"); });
    count.textContent = b.value ? `Showing ${n} of ${items.length} projects` : `Showing all ${items.length} projects`;
  });
}
if (typeof document !== "undefined") { filters(); start(); }
