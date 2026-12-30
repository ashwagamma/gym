import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { EXERCISES, MUSCLES, GEAR, ALL_MOVES, DEFAULT_GYMS, TEMPLATES } from '../data.js';
import * as C from '../core.js';
import { GUIDE, MOTIONS, frames } from '../steps.js';

const gym = (o = {}) => ({ id: 'near', kit: Object.keys(GEAR), dbMax: null, dbStep: null, ...o });
const ex = id => EXERCISES.find(e => e.id === id);
const past = (...s) => s.map(sets => ({ sets: sets.map(([w, r]) => ({ w, r })) }));
const opt = o => ({ gym: gym(), unit: 'lb', goal: 'muscle', sets: 3, ...o });

test('the library is well formed', () => {
  assert.equal(new Set(EXERCISES.map(e => e.id)).size, EXERCISES.length);
  for (const e of EXERCISES) {
    assert.ok(ALL_MOVES[e.move], e.name); assert.ok(e.cue?.length > 10, e.name); assert.ok(e.lo > 0 && e.hi > e.lo, e.name);
    for (const m of [e.muscle, ...e.others]) assert.ok(MUSCLES[m], `${e.name}: ${m}`);
    for (const k of e.kit.flat()) assert.ok(GEAR[k], `${e.name}: ${k}`);
    assert.match(e.load, /^(bar|db|db1|dbsec|kb|machine|cable|band|body|sec)$/, e.name);
  }
  for (const m of Object.keys(MUSCLES)) assert.ok(EXERCISES.some(e => e.muscle === m), m);
});
test('every movement can be done with no equipment', () => {
  for (const m of Object.keys(ALL_MOVES)) assert.ok(C.available(gym({ kit: [] }), m).length, m);
});
test('every template fills at every gym, with kit it has and no repeats', () => {
  for (const days of Object.keys(TEMPLATES)) for (const g of DEFAULT_GYMS) for (const d of C.makePlan(days, 'muscle').days) {
    const got = Object.values(C.resolveDay(d, g));
    assert.equal(got.length, d.slots.length);
    assert.equal(new Set(got.map(x => x.id)).size, got.length);
    for (const x of got) assert.ok(C.canDo(x, g), `${x.name} at ${g.name}`);
  }
});
test('the same slot changes with the gym', () => {
  const day = { slots: [{ id: 'a', move: 'squat' }] };
  assert.deepEqual(DEFAULT_GYMS.map(g => C.resolveDay(day, g).a.name), ['Barbell back squat', 'Leg press', 'Dumbbell goblet squat']);
});
test('a swap applies to its gym only, and is ignored when the kit is gone', () => {
  const day = { slots: [{ id: 'a', move: 'squat' }] }, swaps = { near: { a: 'leg-press' } };
  assert.equal(C.resolveDay(day, gym(), swaps).a.id, 'leg-press');
  assert.notEqual(C.resolveDay(day, gym({ id: 'office' }), swaps).a.id, 'leg-press');
  assert.equal(C.resolveDay(day, gym({ kit: ['dumbbell'] }), swaps).a.id, 'dumbbell-goblet-squat');
});
test('suggestions: first time, hold, up, down', () => {
  const x = ex('dumbbell-bench-press');
  assert.equal(C.suggest(x, [], opt()).w, null);
  let s = C.suggest(x, past([[50, 10], [50, 9], [50, 9]]), opt()); assert.deepEqual([s.w, s.r, s.kind], [50, 10, 'same']);
  s = C.suggest(x, past([[50, 12], [50, 12], [50, 12]]), opt()); assert.deepEqual([s.w, s.r, s.kind], [55, 8, 'up']);
  s = C.suggest(x, past([[50, 6]], [[50, 7]]), opt()); assert.deepEqual([s.w, s.kind], [45, 'down']);
  s = C.suggest(x, past([[50, 6]], [[45, 7]]), opt()); assert.equal(s.kind, 'same');
});
test('one top set out of three is not enough to move up', () => {
  const x = ex('dumbbell-bench-press');
  assert.equal(C.suggest(x, past([[40, 12], [45, 12], [50, 12]]), opt()).kind, 'same');
  assert.equal(C.suggest(x, past([[50, 12]]), opt({ sets: 1 })).kind, 'up');
});
test('suggestions respect the heaviest dumbbell', () => {
  const x = ex('dumbbell-bench-press'), g = gym({ dbMax: 50 });
  let s = C.suggest(x, past([[70, 10], [70, 10]]), opt({ gym: g })); assert.deepEqual([s.w, s.kind], [50, 'cap']);
  s = C.suggest(x, past([[50, 12], [50, 12]]), opt({ gym: g })); assert.deepEqual([s.w, s.r, s.kind], [50, 13, 'cap']);
});
test('a drop never reaches zero', () => {
  const s = C.suggest(ex('dumbbell-side-raise'), past([[5, 6]], [[5, 6]]), opt()); assert.equal(s.w, 5);
});
test('machines are tracked per gym, free weights are shared, units convert', () => {
  const item = (e, g) => ({ ex: e, gym: g, sets: [{ w: 100, r: 8 }] });
  const ss = [{ at: 1, date: '2026-01-01', unit: 'kg', items: [item('leg-press', 'office'), item('dumbbell-curl', 'office')] }];
  assert.equal(C.history(ss, ex('leg-press'), 'near', 'lb').length, 0);
  assert.equal(C.history(ss, ex('leg-press'), 'office', 'lb').length, 1);
  assert.equal(C.history(ss, ex('dumbbell-curl'), 'near', 'lb')[0].sets[0].w, 220.5);
});
test('next day follows the last one done and wraps', () => {
  const p = C.makePlan(3, 'muscle'), d = p.days.map(x => x.id);
  assert.equal(C.nextDay(p, []), d[0]);
  assert.equal(C.nextDay(p, [{ at: 1, day: d[0] }]), d[1]);
  assert.equal(C.nextDay(p, [{ at: 2, day: d[2] }, { at: 1, day: d[0] }]), d[0]);
});
test('a save survives a round trip and junk is refused or dropped', () => {
  const s = C.fresh('kg'); s.sessions = [{ id: 'x', date: '2026-01-01', at: 5, day: s.plan.days[0].id, name: 'A', gym: 'home', unit: 'kg', items: [{ ex: 'push-up', gym: 'home', sets: [{ w: null, r: 10 }] }] }];
  const back = C.clean(JSON.parse(JSON.stringify(s)));
  assert.deepEqual(back.sessions, s.sessions); assert.deepEqual(back.plan, s.plan); assert.deepEqual(back.gyms, s.gyms);
  for (const bad of [null, 5, {}, [], { v: 1 }, { v: 2, gyms: [], sessions: [] }]) assert.throws(() => C.clean(bad));
  const j = C.clean({ v: 1, gyms: [null, { id: 'home', name: 7, kit: ['bands', 'x', 3] }], sessions: [null, {}, { date: '2026-01-01', items: [{ ex: 'nope' }] }], plan: { goal: 'toString', days: 'x' }, draft: { day: 'q' } });
  assert.deepEqual(j.gyms[2].kit, ['bands']); assert.equal(j.sessions.length, 0); assert.equal(j.plan.days.length, 3); assert.equal(j.plan.goal, 'muscle'); assert.equal(j.draft, null);
});
test('the offline list matches the files on disk', () => {
  const sw = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  const files = [...sw.match(/FILES = \[([^\]]+)\]/)[1].matchAll(/'([^']+)'/g)].map(m => m[1]);
  for (const f of files) assert.ok(f === './' || fs.existsSync(new URL('../' + f, import.meta.url)), f);
  for (const f of ['index.html', 'app.js', 'core.js', 'data.js', 'body.js', 'steps.js', 'style.css']) assert.ok(files.includes(f), f);
});
test('every exercise has four captioned step pictures', () => {
  assert.equal(GUIDE.size, EXERCISES.length);
  for (const e of EXERCISES) {
    assert.ok(MOTIONS[GUIDE.get(e.id)?.motion], e.id);
    const f = frames(e);
    assert.equal(f.list.length, 4); assert.equal(f.caps.length, 4, e.id); assert.ok(f.caps.every(Boolean), e.id);
    assert.ok(!/NaN|undefined/.test(f.view + JSON.stringify(f.list.map(l => l.items))), e.id);
    assert.notDeepEqual(f.list[0].items, f.list[2].items, e.id);
  }
});
test('strength defaults to 3 sets, and old saves move over once', () => {
  const s = C.fresh(); s.plan = C.makePlan(3, 'strength');
  const sets = p => p.days.flatMap(d => d.slots.map(x => x.sets));
  assert.ok(sets(s.plan).every(n => n === 3));
  const squat = s.plan.days[0].slots[0]; squat.sets = 4;
  assert.equal(C.clean(s).plan.days[0].slots[0].sets, 4, 'a 4 you pick yourself is kept');
  delete s.rev;
  const moved = C.clean(s); assert.equal(moved.plan.days[0].slots[0].sets, 3); assert.equal(moved.rev, 2);
});
