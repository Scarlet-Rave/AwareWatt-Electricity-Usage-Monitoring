// All the calculations. Nothing here touches the page, so every rule can be tested on its own.
import { TODAY, addDays } from './data.js';
const sum = a => a.reduce((x, y) => x + y, 0), kwh = wh => wh / 1000;
export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const f1 = n => n.toLocaleString('en-MY', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
export const shortDate = iso => `${MONTHS[+iso.slice(5, 7) - 1]} ${+iso.slice(8)}`, weekday = iso => ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][new Date(iso + 'T00:00:00Z').getUTCDay()];
export const longDate = iso => `${['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][new Date(iso + 'T00:00:00Z').getUTCDay()]}, ${+iso.slice(8)} ${LONG[+iso.slice(5, 7) - 1]} ${iso.slice(0, 4)}`;
export const monthName = m => `${LONG[+m.slice(5) - 1]} ${m.slice(0, 4)}`, clock = h => `${h % 12 || 12}:00 ${h < 12 ? 'AM' : 'PM'}`, clockShort = h => `${h % 12 || 12}${h < 12 ? 'am' : 'pm'}`;
export const ordinal = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th');
const THIS = TODAY.slice(0, 7), before = m => addDays(m + '-01', -1).slice(0, 7);

export const DEFAULTS = { threshold: 230, limit: 25, report: 'Monthly', retention: 12 };
export const CHOICES = { report: ['Weekly', 'Monthly', 'Quarterly'], retention: [2, 3, 6, 12] };
export const LIMITS = { threshold: [220, 260], limit: [1, 100], goal: [0.5, 30] };
/** Returns the number, or a sentence that says what is wrong. */
export function checkNumber(kind, text) { const [lo, hi] = LIMITS[kind], unit = kind === 'threshold' ? 'V' : ' kWh', n = Number(String(text).trim()); return String(text).trim() === '' || !Number.isFinite(n) || n < lo || n > hi ? `Enter a number from ${lo}${unit} to ${hi}${unit}.` : Math.round(n * 10) / 10; }

/** Readings kept under the retention setting: this month and the months before it. */
export function keep(data, months) {
  let first = THIS; for (let i = 1; i < months; i++) first = before(first);
  const at = data.dates.findIndex(d => d.slice(0, 7) >= first);
  return { dates: data.dates.slice(at), shared: data.shared.slice(at), rooms: data.rooms.map(r => ({ ...r, use: r.use.slice(at), volts: r.volts.slice(at) })) };
}
export const dayUse = (room, i) => kwh(sum(room.use[i]));
export const hostelHour = (data, i, h) => kwh(data.shared[i][h] + sum(data.rooms.map(r => r.use[i][h])));
export const hostelDays = data => data.dates.map((date, i) => ({ date, kwh: kwh(sum(data.shared[i]) + sum(data.rooms.map(r => sum(r.use[i])))) }));
export const roomDays = (data, id) => { const r = data.rooms.find(r => r.id === id); return data.dates.map((date, i) => ({ date, kwh: dayUse(r, i) })); };
const mean = a => a.length ? sum(a) / a.length : 0, best = (list, sign) => list.reduce((a, b) => (b.kwh - a.kwh) * sign > 0 ? b : a);
export const months = data => [...new Set(data.dates.map(d => d.slice(0, 7)))];

/** Compared with the average room: above 110% is Bad, 60% or less is Good, the rest is Normal. */
export const rate = (use, average) => use > average * 1.1 ? 'Bad' : use <= average * .6 ? 'Good' : 'Normal';
export function ranking(data, month = THIS) {
  const last = before(month), inMonth = (room, m, upTo = 31) => sum(data.dates.map((d, i) => d.slice(0, 7) === m && +d.slice(8) <= upTo ? dayUse(room, i) : 0));
  const days = data.dates.filter(d => d.startsWith(month)).length, lastDays = Math.min(days, data.dates.filter(d => d.startsWith(last)).length);
  const rows = data.rooms.map(r => { const use = inMonth(r, month), old = inMonth(r, last, lastDays); return { id: r.id, block: r.block, kwh: use, change: lastDays ? Math.round((use / days / (old / lastDays) - 1) * 100) : null }; }).sort((a, b) => b.kwh - a.kwh);
  const average = mean(rows.map(r => r.kwh)); return rows.map((r, i) => ({ ...r, rank: i + 1, status: rate(r.kwh, average), average }));
}
export function overview(data) {
  const days = hostelDays(data), n = days.length, perHour = Array.from({ length: 24 }, (_, h) => mean(data.dates.map((_, i) => hostelHour(data, i, h)))), peak = perHour.indexOf(Math.max(...perHour)), least = perHour.indexOf(Math.min(...perHour));
  const average = mean(days.map(d => d.kwh)), march = mean(days.filter(d => d.date.startsWith(THIS)).map(d => d.kwh)), change = Math.round((march / average - 1) * 100), ms = months(data), name = m => MONTHS[+m.slice(5) - 1];
  return { total: sum(days.map(d => d.kwh)), high: best(days, 1), low: best(days, -1), peak: { hour: peak, kwh: perHour[peak] }, least: { hour: least, kwh: perHour[least] }, average, change, status: change >= 10 ? 'Bad' : change <= -15 ? 'Good' : 'Normal', months: ms.length, period: ms.length > 1 ? `${name(ms[0])}–${name(ms.at(-1))} ${ms.at(-1).slice(0, 4)}` : `${name(ms[0])} ${ms[0].slice(0, 4)}`, n };
}
export const hourly = (data, date) => { const i = data.dates.indexOf(date); return Array.from({ length: 24 }, (_, hour) => ({ hour, kwh: hostelHour(data, i, hour) })); };

/** A spike is a reading at least 5 V above the room's middle reading. It is Low under the alert level, Medium from the alert level, and High from 15 V above it. */
export function spikes(data, threshold) {
  const out = [];
  for (const r of data.rooms) {
    const all = r.volts.flat().map(x => x.v).sort((a, b) => a - b), middle = all[all.length >> 1];
    r.volts.forEach((day, i) => day.forEach((x, h) => { if (x.v >= middle + 5) out.push({ room: r.id, block: r.block, date: data.dates[i], time: `${String(h).padStart(2, '0')}:${String(x.m).padStart(2, '0')}`, volts: x.v, level: x.v >= threshold + 15 ? 'High' : x.v >= threshold ? 'Medium' : 'Low' }); }));
  }
  return out.sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
}
export const when = s => `${s.date === TODAY ? 'Today' : s.date === addDays(TODAY, -1) ? 'Yesterday' : shortDate(s.date)}, ${s.time}`;
export const overLimit = (data, limit) => data.rooms.flatMap(r => data.dates.map((date, i) => ({ room: r.id, date, kwh: dayUse(r, i) })).filter(d => d.kwh > limit)).sort((a, b) => b.date.localeCompare(a.date) || b.kwh - a.kwh);

/** The findings behind the staff "AI Insight" card. */
export function insight(data) {
  const o = overview(data), ranks = ranking(data), last7 = data.dates.length - 7, week = data.rooms.map(r => ({ id: r.id, kwh: sum(data.dates.map((_, i) => i >= last7 ? dayUse(r, i) : 0)) })), marchDays = data.dates.map((d, i) => d.startsWith(THIS) ? i : -1).filter(i => i >= 0);
  const evening = rs => { let e = 0, t = 0; for (const r of rs) for (const i of marchDays) { e += r.use[i][19] + r.use[i][20] + r.use[i][21]; t += sum(r.use[i]); } return e / t; }, all = evening(data.rooms), blocks = [...new Set(data.rooms.map(r => r.block))].sort();
  const top = ranks[0], over = ranks.filter(r => r.block === top.block && r.kwh > r.average);
  return { change: o.change, evening: blocks.filter(b => evening(data.rooms.filter(r => r.block === b)) > all * 1.03), top: best(week, 1).id, good: ranks.filter(r => r.status === 'Good').reverse().map(r => r.id), block: top.block, saving: Math.round(sum(over.map(r => r.kwh - r.average)) / marchDays.length * 30) };
}

export const TIPS = [ // watts × hours a day × 30 days ÷ 1000
  { text: 'Turn off the fan when leaving the room', watts: 55, hours: 3 }, { text: 'Unplug chargers when not in use', watts: 3, hours: 24 }, { text: 'Use natural light in the morning', watts: 20, hours: 5 },
  { text: 'Set your computer to sleep mode after 10 minutes of inactivity', watts: 65, hours: 2 }, { text: 'Wash clothes in cold water and air-dry when possible', watts: 900, hours: .26 }, { text: 'Close curtains at night to reduce heat loss and AC usage', watts: 850, hours: .2 }
].map(t => ({ ...t, save: Math.round(t.watts * t.hours * 30 / 1000) }));
/** Efficient rooms see the quick habits first. Other rooms see the biggest savings first. */
export const tipsFor = status => status === 'Good' ? TIPS : [...TIPS].sort((a, b) => b.save - a.save);

export const REWARDS = [{ id: 'rm5', name: 'RM 5', what: 'Cafeteria Coupon', pts: 200, icon: 'coffee', tone: 'amber' }, { id: 'rm10', name: 'RM 10', what: 'Cafeteria Coupon', pts: 400, icon: 'coffee', tone: 'sky' }, { id: 'book', name: '10% Off', what: 'Bookstore Discount', pts: 500, icon: 'book-open', tone: 'violet', next: true }, { id: 'print', name: '50 pages', what: 'Print Credits', pts: 300, icon: 'printer', tone: 'mint' }];
export const TIER = 1000;
/** Ten points for each day a room uses less than the average room. The bookstore discount belongs to the next tier. */
export function student(data, id) {
  const days = roomDays(data, id), avg = data.dates.map((_, i) => mean(data.rooms.map(r => dayUse(r, i)))), below = days.map((d, i) => d.kwh < avg[i]), ranks = ranking(data), me = ranks.find(r => r.id === id), month = days.filter(d => d.date.startsWith(THIS)), week = days.slice(-7);
  let run = 0, longest = 0; for (const b of below) longest = Math.max(longest, run = b ? run + 1 : 0);
  const points = Math.min(TIER, below.filter(Boolean).length * 10), lowest = list => list.reduce((a, b) => b.kwh < a.kwh ? b : a).id;
  return { ...me, days, high: best(month, 1), low: best(month, -1), week: sum(week.map(d => d.kwh)), daily: mean(week.map(d => d.kwh)), versus: Math.round((me.kwh / me.average - 1) * 100), points,
    badges: [{ name: 'Energy Saver', note: '5 days below avg', icon: 'zap', tone: 'sky', got: longest >= 5 }, { name: 'Eco Warrior', note: 'Best in block', icon: 'shield', tone: 'green', got: lowest(ranks.filter(r => r.block === me.block)) === id }, { name: 'Green Champion', note: 'Top 10% this month', icon: 'trophy', tone: 'amber', got: me.rank > ranks.length - Math.max(1, Math.round(ranks.length * .1)) }, { name: 'Power Master', note: `Earn ${TIER} pts`, icon: 'lock', tone: 'violet', got: points >= TIER }] };
}
export const rewardState = (reward, s, claimed) => claimed.includes(reward.id) ? 'Claimed' : s.status !== 'Good' || s.points < reward.pts || (reward.next && s.points < TIER) ? 'Locked' : 'Claim';
export const whyLocked = (reward, s) => s.status !== 'Good' ? 'Rewards open when the room’s efficiency is Good.' : s.points < reward.pts ? `You need ${reward.pts - s.points} more points.` : `This reward opens at the next tier (${TIER} points).`;

/** Round axis steps that cover the highest value. */
export function ticks(max, count = 5) { const raw = max / count, p = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 2.5, 5, 10].map(m => m * p).find(s => s >= raw - 1e-9), out = []; for (let v = 0; out.length === 0 || out.at(-1) < max; v += step) out.push(Math.round(v * 100) / 100); return out; }

/** The dates a report covers, from the schedule in Settings. */
export function reportDates(data, schedule) { const d = data.dates; return schedule === 'Weekly' ? d.slice(-7) : schedule === 'Monthly' ? d.filter(x => x.startsWith(THIS)) : d; }
export function clean(saved) { // keeps only settings that make sense, so a damaged save can never break the page
  const s = saved && typeof saved === 'object' ? saved : {}, set = s.settings ?? {}, num = (k, d) => typeof checkNumber(k, set[k]) === 'number' ? checkNumber(k, set[k]) : d, claims = {};
  for (const [k, v] of Object.entries(s.claims && typeof s.claims === 'object' ? s.claims : {})) if (/^[A-D]-\d{3}$/.test(k) && Array.isArray(v)) claims[k] = REWARDS.map(r => r.id).filter(id => v.includes(id));
  return { settings: { threshold: num('threshold', DEFAULTS.threshold), limit: num('limit', DEFAULTS.limit), report: CHOICES.report.includes(set.report) ? set.report : DEFAULTS.report, retention: CHOICES.retention.includes(set.retention) ? set.retention : DEFAULTS.retention, goal: num('goal', 3), weekly: set.weekly !== false, spikes: set.spikes !== false }, claims, dark: s.dark === true, read: { staff: String(s.read?.staff ?? ''), student: String(s.read?.student ?? '') } };
}
