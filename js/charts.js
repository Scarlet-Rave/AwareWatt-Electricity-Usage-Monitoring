// Small SVG charts drawn to the width of their box. They can be read with a mouse, a finger or the arrow keys.
import { ticks, f1 } from './calc.js';
const n = v => Math.round(v * 100) / 100;
/** A smooth line that never rises above or falls below its points (Fritsch-Carlson). */
export function smooth(p) {
  const N = p.length; if (N < 3) return 'M' + p.map(q => q.map(n)).join('L');
  const d = [], m = []; for (let i = 0; i < N - 1; i++) d.push((p[i + 1][1] - p[i][1]) / (p[i + 1][0] - p[i][0]));
  for (let i = 0; i < N; i++) m.push(i === 0 ? d[0] : i === N - 1 ? d[N - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
  return `M${n(p[0][0])},${n(p[0][1])}` + p.slice(1).map((q, i) => { const a = p[i], h = (q[0] - a[0]) / 3; return `C${n(a[0] + h)},${n(a[1] + m[i] * h)},${n(q[0] - h)},${n(q[1] - m[i + 1] * h)},${n(q[0])},${n(q[1])}`; }).join('');
}
/** kind: 'line' or 'bars'. points: [{ label, tick, value }]. */
export function chart(box, { kind, points, average, color, averageColor, height, foot = 32, dots, name, fresh = true }) {
  const draw = again => {
    const W = box.clientWidth, H = height; if (!W) return;
    const L = height > 210 && !dots ? 70 : 62, R = 48 * Math.min(1, W / 900), T = 10, B = foot, y0 = H - B, right = W - R, top = Math.max(...points.map(p => p.value), average), ys = ticks(top), Y = v => y0 - v / ys.at(-1) * (y0 - T), step = kind === 'bars' ? (right - L) / points.length : (right - L) / (points.length - 1), X = i => L + step * (kind === 'bars' ? i + .5 : i), shown = points.map((p, i) => [p, i]).filter(([p]) => p.tick), every = Math.ceil(shown.length / Math.max(2, Math.floor((right - L) / 48)));
    const line = kind === 'line' ? smooth(points.map((p, i) => [X(i), Y(p.value)])) : '', anim = again ? '' : kind === 'line' ? ' class="draw"' : '';
    box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" height="${H}" tabindex="0" role="img" aria-label="${name}">${ys.map(v => `<line x1="${L}" x2="${right}" y1="${n(Y(v))}" y2="${n(Y(v))}" stroke="var(--grid)" stroke-dasharray="3 3"/><text x="${L - 8}" y="${n(Y(v)) + 3.5}" text-anchor="end">${v} kWh</text>`).join('')}
      ${shown.filter((_, i) => i % every === 0).map(([p, i]) => `<text x="${n(X(i))}" y="${y0 + 14}" text-anchor="middle"${dots ? ' style="font-size:11px"' : ''}>${p.tick}</text>`).join('')}
      <g${anim}>${kind === 'line' ? `<path d="${line}L${n(X(points.length - 1))},${y0}L${L},${y0}Z" fill="${color}" fill-opacity=".08"/><path d="${line}" fill="none" stroke="${color}" stroke-width="${dots || height > 210 ? 2.5 : 2}"/>${dots ? points.map((p, i) => `<circle cx="${n(X(i))}" cy="${n(Y(p.value))}" r="3" fill="${color}" stroke="var(--solid)" stroke-width="1.5"/>`).join('') : ''}` : points.map((p, i) => { const h = y0 - Y(p.value), w = step * .8, x = X(i) - w / 2, r = Math.min(4, h); return `<path class="${again ? '' : 'bar'}" style="animation-delay:${i * 12}ms" d="M${n(x)},${y0}V${n(y0 - h + r)}q0,${-r},${r},${-r}H${n(x + w - r)}q${r},0,${r},${r}V${y0}Z" fill="${p.value > average * 2 ? '#0ea5e9' : p.value >= average * .9 ? '#38bdf8' : '#bae6fd'}"/>`; }).join('')}</g>
      <line x1="${L}" x2="${right}" y1="${n(Y(average))}" y2="${n(Y(average))}" stroke="${averageColor[0]}" stroke-width="1.5" stroke-dasharray="5 4"/><text class="avg" x="${right - 5}" y="${n(Y(average)) + 13}" text-anchor="end" style="fill:${averageColor[1]};stroke:${kind === 'bars' ? 'none' : 'var(--halo)'}">Avg ${average >= 20 ? Math.round(average) : f1(average)} kWh</text>
      <g class="at" visibility="hidden"><line y1="${T}" y2="${y0}" stroke="var(--soft)" stroke-opacity=".5"/>${kind === 'line' ? `<circle r="5" fill="${color}" stroke="var(--solid)" stroke-width="2"/>` : ''}</g></svg><div class="tip" hidden></div>`;
    const svg = box.firstChild, tip = box.lastChild, at = svg.querySelector('.at'); let i = -1;
    const show = k => { i = Math.max(0, Math.min(points.length - 1, k)); const x = X(i), y = Y(points[i].value); at.setAttribute('visibility', 'visible'); at.firstChild.setAttribute('transform', `translate(${n(x)})`); at.children[1]?.setAttribute('transform', `translate(${n(x)},${n(y)})`); tip.hidden = false; tip.innerHTML = `${points[i].label}<b>${f1(points[i].value)} kWh</b>`; const w = tip.offsetWidth; tip.style.transform = `translate(${Math.max(0, Math.min(W - w, x + 12 + w > W ? x - w - 12 : x + 12))}px,${Math.max(0, y - 56)}px)`; svg.setAttribute('aria-label', `${name}. ${points[i].label}: ${f1(points[i].value)} kWh`); }, hide = () => { at.setAttribute('visibility', 'hidden'); tip.hidden = true; i = -1; };
    svg.onpointermove = svg.onpointerdown = e => show(Math.round((e.clientX - svg.getBoundingClientRect().left - L) / step - (kind === 'bars' ? .5 : 0))); svg.onpointerleave = hide; svg.onblur = hide;
    svg.onkeydown = e => { const s = { ArrowRight: 1, ArrowLeft: -1, Home: -999, End: 999 }[e.key]; if (s) { e.preventDefault(); show(i < 0 ? s > 0 ? s > 1 ? points.length : 0 : s < -1 ? 0 : points.length : i + s); } if (e.key === 'Escape') hide(); };
  };
  draw(!fresh); let w = box.clientWidth; const watch = new ResizeObserver(() => { if (!box.isConnected) return watch.disconnect(); if (box.clientWidth !== w) { w = box.clientWidth; draw(true); } }); watch.observe(box);
}
