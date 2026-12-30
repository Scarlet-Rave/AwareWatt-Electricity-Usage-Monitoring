// The hostel's sample readings: hourly electricity use (in Wh) and hourly highest voltage for each room, 1 January to 27 March 2026.
// They are made from fixed patterns, so every visitor sees the same data. Everything on screen is calculated from these readings in calc.js.
export const TODAY = '2026-03-27';
const DAYS = 86, FEB = 31, MAR = 59;
export const addDays = (iso, n) => { const d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

// kWh the whole hostel used each day (rooms and shared areas together).
const shape = [53.2, 48.8, 63.7, 71.6, 79.9, 84.6, 80.3, 60.1, 52.2, 58.3, 67.6, 73, 79.3, 75.7, 58.5, 50.8, 65.1, 70.4, 78.7, 84.3, 79.6, 59.4, 54.6, 65.4, 71.9, 67, 56.5, 48.5, 53.1, 61.4, 68.8, 73.8, 80.9, 75.2, 62.3, 54, 48.4, 57.7, 66.3, 75.4, 81.8, 77.9, 64.4, 58.3, 70.7, 67.9, 76.2, 82.7, 86.7, 80.9, 72.1, 60.5, 53.5, 62.3, 71.2, 79.3, 84.3, 79.9, 67.7,
  31.7, 12.4, 43.8, 38.5, 68.2, 89.3, 70.4, 54.3, 48.5, 61.1, 72.5, 57.7, 41.6, 36.1, 50.7, 65.4, 79.4, 75.6, 59, 47.4, 38.9, 54.6, 68.5, 82.1, 71.6, 60.3, 49.7];
const hours = [8.3, 5.2, 4.4, 3.8, 4.1, 6.7, 14.3, 22.8, 31.4, 35, 33.5, 30, 28.5, 27.2, 26.7, 29.3, 34, 42.2, 55, 68.5, 78, 81.9, 71.5, 45];
// March total, change from February, and how strongly the room's use leans to the evening.
const rooms = [['A-201', 189.3, 12, 1.35], ['B-105', 167.8, 8, .8], ['C-312', 143.2, 3, 1.3], ['A-408', 98.6, -2, 1.2], ['B-220', 84.1, -5, .85], ['C-115', 71.9, -8, 1.2], ['A-309', 58.3, -15, 1], ['D-204', 42.1, -22, .7]];
// Voltage readings that jumped above the room's usual level: room, day, hour, minute, volts.
const spikes = [['A-201', 85, 14, 32, 248], ['B-105', 85, 11, 15, 232], ['C-312', 84, 22, 47, 228], ['D-204', 84, 19, 22, 226], ['A-408', 68, 8, 55, 235], ['B-220', 67, 23, 10, 251]];

const rnd = (a, b, c = 0) => { let x = (a + 1) * 374761393 + (b + 1) * 668265263 + (c + 1) * 1442695041 | 0; x = Math.imul(x ^ x >>> 13, 1274126177); return ((x ^ x >>> 16) >>> 0) / 4294967296; };
/** Shares a whole number out by weight, so the parts always add up to it exactly. */
export function share(total, weights) {
  const all = weights.reduce((a, b) => a + b, 0), raw = weights.map(w => total * w / all), out = raw.map(Math.floor);
  let left = total - out.reduce((a, b) => a + b, 0);
  for (const i of raw.map((v, i) => [v - out[i], i]).sort((a, b) => b[0] - a[0]).map(x => x[1])) { if (left-- <= 0) break; out[i]++; }
  return out;
}
function dailyTotals() {
  const fit = (from, to, wh) => { const fixed = i => i === 60 || i === 64, own = shape.slice(from, to), keep = own.reduce((s, v, i) => s + (fixed(i + from) ? v * 1000 : 0), 0), parts = share(Math.round(wh - keep), own.map((v, i) => fixed(i + from) ? 0 : v)); return own.map((v, i) => fixed(i + from) ? Math.round(v * 1000) : parts[i]); };
  return [...fit(0, MAR, 3844700), ...fit(MAR, DAYS, 1467700)];
}

export function makeData() {
  const total = dailyTotals(), list = rooms.map(([id, march, change, evening], r) => {
    const weight = d => shape[d] * (.9 + rnd(r, d) * .2) * (id === 'D-204' && d === 64 ? 3.1 : 1), span = (from, to, kwh) => share(Math.round(kwh * 1000), Array.from({ length: to - from }, (_, i) => weight(from + i)));
    const feb = march / (1 + change / 100), days = [...span(0, FEB, feb / 27 * 31 * (1.02 + rnd(r, 900) * .05)), ...span(FEB, FEB + 27, feb), ...span(FEB + 27, MAR, feb / 27), ...span(MAR, DAYS, march)];
    const use = days.map((wh, d) => share(wh, hours.map((h, i) => h * (i >= 19 && i <= 21 ? evening : 1) * (.85 + rnd(r, d, i) * .3))));
    const volts = days.map((_, d) => hours.map((_, h) => { const s = spikes.find(s => s[0] === id && s[1] === d && s[2] === h); return s ? { v: s[4], m: s[3] } : { v: 217 + Math.round(rnd(r, d, h + 40) * 3), m: Math.floor(rnd(r, d, h + 90) * 60) }; }));
    return { id, block: id[0], use, volts };
  });
  const shared = total.map((wh, d) => share(wh - list.reduce((s, r) => s + r.use[d].reduce((a, b) => a + b, 0), 0), hours.map((h, i) => h * (.95 + rnd(50, d, i) * .1))));
  return { dates: total.map((_, i) => addDays('2026-01-01', i)), rooms: list, shared };
}
