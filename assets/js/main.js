// Icarus: inner-page script. No dependencies.
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ── Greek decode ───────────────────────────────────────────────
   Any element with [data-scramble] resolves out of Greek letters
   on load and again on hover, like a name read off old stone.    */
const GLYPHS = 'ΑΒΓΔΕΖΗΘΙΚΛΜΝΞΟΠΡΣΤΥΦΧΨΩαβγδεζηθικλμνξπρσφχψω';

function scramble(el) {
  const final = (el.dataset.text ??= el.textContent);
  if (reduceMotion) return;
  cancelAnimationFrame(el._raf);
  const reveal = [...final].map((_, i) => i * 1.6 + Math.random() * 14);
  let frame = 0;
  const tick = () => {
    let out = '', done = true;
    for (let i = 0; i < final.length; i++) {
      const ch = final[i];
      if (ch === ' ' || frame >= reveal[i]) out += ch;
      else { out += GLYPHS[(Math.random() * GLYPHS.length) | 0]; done = false; }
    }
    el.textContent = out;
    frame++;
    // swap glyphs every other frame: reads as flicker, not noise
    if (!done) el._raf = requestAnimationFrame(() => requestAnimationFrame(tick));
  };
  tick();
}

document.querySelectorAll('[data-scramble]').forEach((el) => {
  // lock width so the layout doesn't jitter while glyphs swap
  if (getComputedStyle(el).display === 'inline') el.style.display = 'inline-block';
  el.style.minWidth = el.getBoundingClientRect().width + 'px';
  scramble(el);
  el.addEventListener('mouseenter', () => scramble(el));
  el.addEventListener('focus', () => scramble(el));
});
