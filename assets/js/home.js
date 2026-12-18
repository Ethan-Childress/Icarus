// Landing page: draws the repetitive parts of the engraving (ticks, rays,
// wing feathers, labyrinth). Everything else is plain SVG in index.html.
const NS = 'http://www.w3.org/2000/svg';
const rad = (deg) => (deg * Math.PI) / 180;
const f = (n) => Math.round(n * 10) / 10;

const el = (parent, tag, attrs) => {
  const node = document.createElementNS(NS, tag);
  for (const k in attrs) node.setAttribute(k, attrs[k]);
  parent.appendChild(node);
  return node;
};
const radial = (parent, deg, r1, r2, cls) => {
  const a = rad(deg);
  el(parent, 'line', {
    x1: f(Math.cos(a) * r1), y1: f(Math.sin(a) * r1),
    x2: f(Math.cos(a) * r2), y2: f(Math.sin(a) * r2),
    ...(cls && { class: cls }),
  });
};

/* ── Light / dark: the sun is the switch; the choice is remembered ── */
const sunBtn = document.getElementById('sun');
if (sunBtn) {
  const root = document.documentElement;
  const sync = () => sunBtn.setAttribute('aria-pressed', root.dataset.theme === 'dark');
  const toggle = () => {
    const dark = root.dataset.theme !== 'dark';
    if (dark) root.dataset.theme = 'dark';
    else delete root.dataset.theme;
    try { localStorage.setItem('icarus.theme', dark ? 'dark' : 'light'); } catch {}
    sync();
  };
  sync();
  sunBtn.addEventListener('click', toggle);
  sunBtn.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); }
  });
}

/* ── Plate ── */

// scale ticks on the outer band: every degree, longer every ten
const ticks = document.getElementById('ticks');
if (ticks) for (let d = 0; d < 360; d += 2) radial(ticks, d, 472, d % 10 === 0 ? 482 : 476);

// the sun's corona
const corona = document.getElementById('corona');
if (corona) for (let i = 0; i < 32; i++) radial(corona, i * 11.25, 48, i % 2 ? 58 : 68);

// pulsar-map rays. Each ends in five ticks: a letter, 1–24 in the Greek
// alphabet, written in binary (long tick = 1, short = 0), read outward.
const rays = document.getElementById('rays');
if (rays) {
  const GREEK = 'ΑΒΓΔΕΖΗΘΙΚΛΜΝΞΟΠΡΣΤΥΦΧΨΩ';
  const word = 'ΙΚΑΡΟΣΔΑΙΔΑΛΟΣ';
  // angles chosen to stay clear of the two link lines (−120° and 60°)
  const angles = [-8, -30, -52, -77, -96, -144, -166, 172, 149, 126, 102, 82, 34, 14];
  angles.forEach((deg, i) => {
    const len = 210 + ((i * 47) % 115);
    radial(rays, deg, 80, len, 'faint');
    const code = GREEK.indexOf(word[i]) + 1;
    const a = rad(deg), nx = -Math.sin(a), ny = Math.cos(a);
    for (let b = 0; b < 5; b++) {
      const bit = (code >> (4 - b)) & 1;
      const r = len - 44 + b * 9, h = bit ? 7 : 3;
      const cx = Math.cos(a) * r, cy = Math.sin(a) * r;
      el(rays, 'line', { x1: f(cx - nx * h), y1: f(cy - ny * h), x2: f(cx + nx * h), y2: f(cy + ny * h) });
    }
    // small end mark
    el(rays, 'circle', { cx: f(Math.cos(a) * (len + 6)), cy: f(Math.sin(a) * (len + 6)), r: 1.6, class: 'solid' });
  });
}

/* ── Fig. 1: the wing ── */
// Feathers fan out from a curved arm, longest at the tip, each with a dot
// of wax at its root.
const wing = document.getElementById('fig-wing');
if (wing) {
  const arm = (t) => ({ x: 20 + t * 222, y: 52 - Math.sin(t * Math.PI * 0.9) * 26 - t * 10 });
  let d = '';
  for (let i = 0; i <= 20; i++) { const p = arm(i / 20); d += (i ? 'L' : 'M') + f(p.x) + ' ' + f(p.y); }
  el(wing, 'path', { d });
  const N = 15;
  for (let i = 0; i < N; i++) {
    const t = i / (N - 1);
    const p = arm(0.04 + t * 0.94);
    const len = 46 + t * t * 100;
    const ang = rad(100 + t * 16);             // hangs down, sweeping back toward the tip
    const end = { x: p.x + Math.cos(ang) * len, y: p.y + Math.sin(ang) * len };
    const mid = { x: (p.x + end.x) / 2, y: (p.y + end.y) / 2 };
    // quill
    el(wing, 'line', { x1: f(p.x), y1: f(p.y), x2: f(end.x), y2: f(end.y) });
    // vane: a slim leaf around the quill
    const w = 4 + t * 3, nx = -Math.sin(ang) * w, ny = Math.cos(ang) * w;
    el(wing, 'path', {
      class: 'faint',
      d: `M${f(p.x)} ${f(p.y)} Q${f(mid.x + nx)} ${f(mid.y + ny)} ${f(end.x)} ${f(end.y)} Q${f(mid.x - nx)} ${f(mid.y - ny)} ${f(p.x)} ${f(p.y)}`,
    });
    el(wing, 'circle', { cx: f(p.x), cy: f(p.y), r: 1.8, class: 'solid' });
  }
  // dimension line
  el(wing, 'line', { x1: 20, y1: 194, x2: 242, y2: 194, class: 'faint' });
  el(wing, 'line', { x1: 20, y1: 188, x2: 20, y2: 200 });
  el(wing, 'line', { x1: 242, y1: 188, x2: 242, y2: 200 });
}

/* ── Fig. 2: feathers soaked by the sea ──
   One feather still floats, one is half under (the part below the
   surface drawn faint and dashed: waterlogged), one has sunk. Drops
   fall on the floating one; a sounding scale on the right marks depth. */
const sea = document.getElementById('fig-sea');
if (sea) {
  const SURFACE = 70;
  const wave = (y, amp, phase) => {
    let d = '';
    for (let x = 6; x <= 214; x += 4) d += (x === 6 ? 'M' : 'L') + x + ' ' + f(y + Math.sin(x * 0.09 + phase) * amp);
    return d;
  };

  // clip regions: above and below the waterline
  const defs = el(sea, 'defs', {});
  el(el(defs, 'clipPath', { id: 'sea-above' }), 'rect', { x: 0, y: 0, width: 240, height: SURFACE });
  el(el(defs, 'clipPath', { id: 'sea-below' }), 'rect', { x: 0, y: SURFACE, width: 240, height: 120 });

  // a feather from root p to tip q: quill, leaf outline, barbs
  const feather = (parent, p, q, w) => {
    const ang = Math.atan2(q.y - p.y, q.x - p.x), len = Math.hypot(q.x - p.x, q.y - p.y);
    const nx = -Math.sin(ang), ny = Math.cos(ang);
    const at = (t, s) => ({ x: p.x + (q.x - p.x) * t + nx * s, y: p.y + (q.y - p.y) * t + ny * s });
    el(parent, 'line', { x1: f(p.x), y1: f(p.y), x2: f(q.x), y2: f(q.y) });
    const a = at(0.2, 0), m1 = at(0.55, w), m2 = at(0.55, -w);
    el(parent, 'path', { d: `M${f(a.x)} ${f(a.y)} Q${f(m1.x)} ${f(m1.y)} ${f(q.x)} ${f(q.y)} Q${f(m2.x)} ${f(m2.y)} ${f(a.x)} ${f(a.y)}`, class: 'faint' });
    for (let t = 0.3; t < 0.92; t += 0.08) {
      const s = w * 0.8 * Math.sin(Math.PI * (t - 0.15) / 0.85);
      const c = at(t, 0), l = at(t + 0.05, s), r = at(t + 0.05, -s);
      el(parent, 'path', { d: `M${f(l.x)} ${f(l.y)} L${f(c.x)} ${f(c.y)} L${f(r.x)} ${f(r.y)}`, class: 'faint' });
    }
    return len;
  };

  // water: a crisp surface, then fainter swells going down
  el(sea, 'path', { d: wave(SURFACE, 2.2, 0) });
  [[88, 1.8, 1.2, ''], [104, 1.5, 2.4, 'faint'], [120, 1.2, 3.1, 'faint dashed'], [136, 1, 4, 'faint dashed']]
    .forEach(([y, amp, ph, cls]) => el(sea, 'path', { d: wave(y, amp, ph), class: cls }));

  // 1 · floating, still dry
  feather(sea, { x: 18, y: 66 }, { x: 78, y: 56 }, 7);
  // drops falling onto it
  [[40, 30], [52, 18], [62, 38]].forEach(([x, y]) => {
    el(sea, 'path', { d: `M${x} ${y - 6} Q${x + 3.5} ${y} ${x} ${y + 2} Q${x - 3.5} ${y} ${x} ${y - 6}` });
  });

  // 2 · half under: dry above the line, waterlogged below it
  const p2 = { x: 98, y: 40 }, q2 = { x: 146, y: 104 };
  feather(el(sea, 'g', { 'clip-path': 'url(#sea-above)' }), p2, q2, 8);
  feather(el(sea, 'g', { 'clip-path': 'url(#sea-below)', class: 'soaked' }), p2, q2, 8);
  // ripples where it breaks the surface
  el(sea, 'path', { d: 'M104 75 Q117 79 130 75', class: 'faint' });
  el(sea, 'path', { d: 'M98 80 Q117 86 136 80', class: 'faint dashed' });

  // 3 · sunk, lying on the bottom
  feather(el(sea, 'g', { class: 'soaked' }), { x: 112, y: 150 }, { x: 178, y: 144 }, 6);
  // the direction it went
  el(sea, 'line', { x1: 172, y1: 96, x2: 172, y2: 128, class: 'faint' });
  el(sea, 'path', { d: 'M168 122 L172 130 L176 122' });

  // sounding scale
  el(sea, 'line', { x1: 228, y1: SURFACE, x2: 228, y2: 160 });
  for (let y = SURFACE; y <= 160; y += 15) el(sea, 'line', { x1: 222 + (y % 30 ? 3 : 0), y1: y, x2: 228, y2: y });
}
