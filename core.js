// The rules of the app: which exercise a gym gets, what to lift next, and what a valid save looks like.
// No page code here, so all of it is tested in tests/core.test.js.
import { EXERCISES, BY_ID, GEAR, ALL_MOVES, BIG, DEFAULT_GYMS, TEMPLATES, GOALS } from './data.js';

export const uid = () => Math.random().toString(36).slice(2, 10);
export const isTimed = x => x.load === 'sec' || x.load === 'dbsec';
export const isLoaded = x => !['body', 'band', 'sec'].includes(x.load);
export const isDumbbell = x => x.load.startsWith('db');
// 40 on one cable stack is not 40 on another, so these are tracked separately at each gym.
export const isGymBound = x => x.load === 'machine' || x.load === 'cable';

export const canDo = (x, gym) => x.kit.every(any => any.some(k => gym.kit.includes(k)));
export const available = (gym, move) => EXERCISES.filter(x => (!move || x.move === move) && canDo(x, gym));

/** Exercise for each slot of a day at one gym: your saved swap first, then the best match not already used. */
export function resolveDay(day, gym, swaps = {}) {
  const mine = swaps[gym.id] || {}, used = new Set(), out = {};
  for (const s of day.slots) {
    const x = BY_ID.get(mine[s.id]);
    if (x && x.move === s.move && canDo(x, gym)) { out[s.id] = x; used.add(x.id); }
  }
  for (const s of day.slots) {
    if (out[s.id]) continue;
    const list = available(gym, s.move);
    const x = list.find(e => !used.has(e.id)) || list[0];
    out[s.id] = x; used.add(x.id);
  }
  return out;
}

export function makePlan(days, goal) {
  return {
    goal,
    days: TEMPLATES[days].map(([name, moves]) => ({
      id: uid(), name,
      slots: moves.split(' ').map(move => ({ id: uid(), move, sets: setsFor(move, goal) })),
    })),
  };
}
export const setsFor = (move, goal) => goal === 'fit' ? 2 : 3;

/** Rep range for an exercise. The goal only moves it where the load can follow. */
export function range(x, goal) {
  if (isTimed(x) || !isLoaded(x)) return [x.lo, x.hi];
  if (goal === 'strength' && BIG.has(x.move)) return x.load === 'bar' ? [3, 6] : [5, 8];
  if (goal === 'fit') return [12, 15];
  return [x.lo, x.hi];
}

const STEP = { lb: { bar: 5, db: 5, kb: 10, machine: 10, cable: 5 }, kg: { bar: 2.5, db: 2, kb: 4, machine: 5, cable: 2.5 } };
export const stepFor = (x, gym, unit) => isDumbbell(x) ? gym.dbStep || STEP[unit].db : STEP[unit][x.load] || 0;

const LB = 2.2046226;
export const convert = (w, from, to) => w == null || from === to ? w : Math.round((to === 'kg' ? w / LB : w * LB) * 10) / 10;

/** Past efforts at one exercise, newest first, in the unit asked for. */
export function history(sessions, x, gymId, unit) {
  const out = [];
  for (const s of sessions) for (const i of s.items) {
    if (i.ex !== x.id || (isGymBound(x) && i.gym !== gymId)) continue;
    out.push({ date: s.date, at: s.at, gym: i.gym, sets: i.sets.map(k => ({ w: convert(k.w, s.unit, unit), r: k.r })) });
  }
  return out.sort((a, b) => b.at - a.at);
}

const topSets = (x, sets) => {
  if (!isLoaded(x)) return { w: null, reps: sets.map(s => s.r) };
  const w = Math.max(...sets.map(s => s.w ?? 0));
  return { w, reps: sets.filter(s => (s.w ?? 0) === w).map(s => s.r) };
};

/** What to do today: double progression. Earn the top of the rep range on every set, then add the smallest step. */
export function suggest(x, past, { gym, unit, goal, sets = 3 }) {
  const [lo, hi] = range(x, goal), sec = isTimed(x), n = sec ? 'seconds' : 'reps';
  const cap = isDumbbell(x) ? gym.dbMax || null : null;
  if (!past.length) return {
    w: null, r: lo, kind: 'new',
    why: !isLoaded(x) ? `First time. Aim for ${lo} to ${hi} ${n}.`
      : `First time${isGymBound(x) ? ' at this gym' : ''}. Pick a weight that leaves about 2 ${sec ? 'hard seconds' : 'reps'} in you.`,
  };
  const { w, reps } = topSets(x, past[0].sets), low = Math.min(...reps);
  if (cap && w > cap) return { w: cap, r: hi, kind: 'cap', why: `You last used ${w} ${unit}. This gym stops at ${cap}, so go for more ${n}.` };
  // One heavy set after lighter ones is not enough to move up.
  const all = low >= hi && reps.length >= Math.min(sets, 2);
  if (!isLoaded(x)) return all
    ? { w: null, r: hi + (sec ? 10 : 2), kind: 'up', why: `You hit ${hi} ${n} on every set. ${x.load === 'band' ? 'Use a stronger band' : 'Slow it down'} or go past ${hi}.` }
    : { w: null, r: Math.max(lo, Math.min(hi, low + (sec ? 5 : 1))), kind: 'same', why: `Last time your lowest set was ${low} ${n}. Beat it.` };
  const step = stepFor(x, gym, unit);
  if (all) {
    const next = Math.round((w + step) * 100) / 100;
    if (cap && next > cap) return { w, r: low + (sec ? 5 : 1), kind: 'cap', why: `${w} ${unit} is about as heavy as this gym goes. Add ${n} or lower more slowly.` };
    return { w: next, r: lo, kind: 'up', why: `You hit ${hi} ${n} at ${w} ${unit}. Go up ${step} ${unit}.` };
  }
  if (low < lo && past[1]) {
    const b = topSets(x, past[1].sets);
    if (b.w === w && Math.min(...b.reps) < lo) {
      const down = Math.min(w - step, Math.round(w * 0.9 / step) * step);
      if (down > 0) return { w: Math.round(down * 100) / 100, r: lo, kind: 'down', why: `Under ${lo} ${n} twice at ${w} ${unit}. Drop a little and build back.` };
    }
  }
  return { w, r: Math.max(lo, Math.min(hi, low + (sec ? 5 : 1))), kind: 'same', why: `Stay at ${w} ${unit} until every set reaches ${hi} ${n}.` };
}

/** One number per session for the progress chart: estimated one-rep max (Epley), or best reps or seconds. */
export function score(x, sets) {
  if (!isLoaded(x)) return Math.max(...sets.map(s => s.r));
  if (isTimed(x)) return Math.max(...sets.map(s => s.w ?? 0));
  return Math.round(Math.max(...sets.map(s => (s.w ?? 0) * (s.r === 1 ? 1 : 1 + s.r / 30))) * 10) / 10;
}

export function nextDay(plan, sessions) {
  const ids = plan.days.map(d => d.id), last = [...sessions].sort((a, b) => b.at - a.at).find(s => ids.includes(s.day));
  return last ? ids[(ids.indexOf(last.day) + 1) % ids.length] : ids[0];
}

export const fresh = (unit = 'lb') => ({
  v: 1, rev: 2, unit, gym: 'near', gyms: DEFAULT_GYMS.map(g => ({ ...g, kit: [...g.kit], dbMax: null, dbStep: null })),
  plan: makePlan(3, 'muscle'), swaps: {}, sessions: [], draft: null, checked: false,
});

const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
const arr = v => Array.isArray(v) ? v : [];
const str = (v, d, n = 40) => typeof v === 'string' && v.trim() ? v.trim().slice(0, n) : d;
const pos = v => typeof v === 'number' && Number.isFinite(v) && v > 0 && v < 5000 ? v : null;
const id = v => typeof v === 'string' && /^[a-z0-9-]{1,40}$/i.test(v) && !['constructor', 'prototype'].includes(v) ? v : null;
const isDate = v => typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) && !Number.isNaN(Date.parse(v));

/** Turn anything (an old save, a backup file) into a state the app can run on. Throws if it is not one of ours. */
export function clean(raw) {
  if (obj(raw).v !== 1 || !Array.isArray(raw.gyms) || !Array.isArray(raw.sessions)) throw new Error('This is not a backup from this app.');
  const base = fresh(raw.unit === 'kg' ? 'kg' : 'lb');
  const gyms = base.gyms.map(g => {
    const r = obj(raw.gyms.find(x => obj(x).id === g.id));
    return { ...g, name: str(r.name, g.name, 24), kit: Array.isArray(r.kit) ? r.kit.filter(k => typeof k === 'string' && Object.hasOwn(GEAR, k)) : g.kit, dbMax: pos(r.dbMax), dbStep: pos(r.dbStep) };
  });
  const gymId = v => gyms.some(g => g.id === v) ? v : null;
  const days = arr(obj(raw.plan).days).slice(0, 7).map(d => ({
    id: id(obj(d).id) || uid(), name: str(obj(d).name, 'Workout'),
    slots: arr(obj(d).slots).filter(s => typeof obj(s).move === 'string' && Object.hasOwn(ALL_MOVES, s.move)).slice(0, 20)
      .map(s => ({ id: id(s.id) || uid(), move: s.move, sets: Math.min(8, Math.max(1, Math.round(pos(s.sets) || 3))) })),
  }));
  const goal = typeof obj(raw.plan).goal === 'string' && Object.hasOwn(GOALS, raw.plan.goal) ? raw.plan.goal : 'muscle';
  // Saves from before rev 2 gave big lifts 4 sets for strength. The default is 3 now, so move those over once.
  if (!(raw.rev >= 2) && goal === 'strength') for (const d of days) for (const s of d.slots) if (s.sets === 4 && BIG.has(s.move)) s.sets = 3;
  const swaps = {};
  for (const g of gyms) {
    swaps[g.id] = {};
    for (const [k, v] of Object.entries(obj(obj(raw.swaps)[g.id]))) if (id(k) && BY_ID.has(v)) swaps[g.id][k] = v;
  }
  const sessions = arr(raw.sessions).map(obj).filter(s => isDate(s.date)).map(s => ({
    id: id(s.id) || uid(), date: s.date, at: typeof s.at === 'number' && Number.isFinite(s.at) ? s.at : Date.parse(s.date),
    day: id(s.day), name: str(s.name, 'Workout'), gym: gymId(s.gym) || 'near', unit: s.unit === 'kg' ? 'kg' : 'lb',
    items: arr(s.items).map(obj).filter(i => BY_ID.has(i.ex)).map(i => ({
      ex: i.ex, gym: gymId(i.gym) || gymId(s.gym) || 'near',
      sets: arr(i.sets).map(obj).filter(k => pos(k.r)).map(k => ({ w: pos(k.w), r: k.r })),
    })).filter(i => i.sets.length),
  })).filter(s => s.items.length);
  const plan = days.length ? { goal, days } : base.plan;
  const d = obj(raw.draft), entries = {};
  for (const [k, e] of Object.entries(obj(d.entries))) {
    if (!id(k) || !BY_ID.has(obj(e).ex) || !gymId(e.gym)) continue;
    entries[k] = { ex: e.ex, gym: e.gym, rows: arr(e.rows).map(obj).slice(0, 12).map(r => ({ w: pos(r.w), r: pos(r.r), done: r.done === true && !!pos(r.r) })) };
  }
  const draft = plan.days.some(x => x.id === d.day) ? { day: d.day, entries } : null;
  return { ...base, gym: gymId(raw.gym) || 'near', gyms, plan, swaps, sessions, draft, checked: raw.checked === true };
}
