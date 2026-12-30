import { EQUIPMENT, GEAR, MUSCLES, MOVES, ALL_MOVES, EXERCISES, BY_ID, GOALS } from './data.js';
import * as C from './core.js';
import { bodyMap } from './body.js';
import { stepPictures } from './steps.js';

const KEY = 'gym-app', $ = s => document.querySelector(s);
/** Build an element. Text always goes in as text, never as HTML. */
function h(tag, props = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (k === 'value') n.value = v;
    else n.setAttribute(k, v === true ? '' : v);
  }
  n.append(...kids.flat(9).filter(k => k != null && k !== false));
  return n;
}
let toastTimer;
function toast(t) { $('#toast').textContent = t; clearTimeout(toastTimer); toastTimer = setTimeout(() => $('#toast').textContent = '', 3500); }

/* ---------- state ---------- */
function load() {
  let raw = null;
  try { raw = localStorage.getItem(KEY); if (raw) return C.clean(JSON.parse(raw)); } catch {
    try { localStorage.setItem(KEY + '-broken', raw); } catch { /* nothing more to do */ }
    toast('Your saved data could not be read, so the app started fresh. A copy was kept.');
  }
  return C.fresh(/^en-US/.test(navigator.language) ? 'lb' : 'kg');
}
let state = load();
function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { toast('Could not save. This browser is blocking or out of storage.'); } }
addEventListener('storage', e => { if (e.key === KEY && e.newValue) { state = load(); render(); } });

const ui = { tab: 'today', day: null, muscle: 'chest', series: null, cue: new Set() };
const gym = id => state.gyms.find(g => g.id === (id || state.gym));
const fmt = n => String(Math.round(n * 10) / 10);
const num = v => { const n = parseFloat(String(v).replace(',', '.')); return Number.isFinite(n) && n > 0 && n < 5000 ? n : null; };
const today = () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(x => String(x).padStart(2, '0')).join('-'); };
const nice = d => new Date(d + 'T12:00').toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: d.slice(0, 4) === today().slice(0, 4) ? undefined : 'numeric' });
const disc = (g, small) => h('span', { class: 'disc' + (small ? ' s' : ''), 'data-c': g.color, 'aria-hidden': 'true' });
const seg = (label, items, value, pick) => h('div', { class: 'seg', role: 'group', 'aria-label': label }, items.map(([v, t]) => h('button', { type: 'button', 'aria-pressed': String(v === value), onclick: () => pick(v) }, t)));
const kitText = x => x.kit.length ? x.kit.map(a => a.map(k => GEAR[k]).join(' or ')).join(', ') : 'No equipment';
const setText = (x, s, unit) => `${s.w != null && C.isLoaded(x) ? `${fmt(s.w)} ${unit} × ` : ''}${s.r}${C.isTimed(x) ? ' s' : ''}`;

/* ---------- sheet ---------- */
const sheet = $('#sheet');
sheet.addEventListener('click', e => { if (e.target === sheet) sheet.close(); });
function open(title, ...body) {
  sheet.replaceChildren(h('div', { class: 'row spread' }, h('h2', { id: 'sheet-title' }, title), h('button', { class: 'btn', type: 'button', onclick: () => sheet.close() }, 'Close')), ...body);
  if (!sheet.open) sheet.showModal();
  sheet.scrollTop = 0;
}
const ask = (title, text, yes, go, bad) => open(title, h('p', {}, text), h('button', { type: 'button', class: 'btn wide ' + (bad ? 'bad' : 'go'), onclick: () => { sheet.close(); go(); } }, yes));

/* ---------- header and tabs ---------- */
const TABS = { today: 'Workout', plan: 'Plan', moves: 'Exercises', progress: 'Progress', gyms: 'Gyms' };
function chrome() {
  const g = gym(), root = document.documentElement;
  root.dataset.c = g.color;
  $('meta[name=theme-color]').content = getComputedStyle(root).getPropertyValue('--plate').trim();
  $('#gyms').replaceChildren(...state.gyms.map(x => h('button', { type: 'button', 'aria-pressed': String(x.id === g.id), onclick: () => switchGym(x.id) }, disc(x), h('span', {}, x.name))));
  $('#tabs').replaceChildren(...Object.entries(TABS).map(([k, t]) => h('button', { type: 'button', 'aria-current': k === ui.tab && 'page', onclick: () => go(k) }, t)));
}
function switchGym(id) {
  if (id === state.gym) return;
  state.gym = id;
  // Finished sets stay with the gym they were done in. Everything else moves to the new one.
  if (state.draft) for (const [k, e] of Object.entries(state.draft.entries)) if (!e.rows.some(r => r.done)) delete state.draft.entries[k];
  save(); render();
  $('#gyms [aria-pressed=true]').focus({ preventScroll: true });
}
function go(tab) { ui.tab = tab; render(); scrollTo(0, 0); $('#main').focus({ preventScroll: true }); }
function render() { chrome(); $('#main').replaceChildren(...PAGES[ui.tab]().filter(Boolean)); }

/* ---------- workout ---------- */
const currentDay = () => state.plan.days.find(d => d.id === (state.draft?.day || ui.day)) || state.plan.days.find(d => d.id === C.nextDay(state.plan, state.sessions));
const doneCount = () => state.draft ? Object.values(state.draft.entries).flatMap(e => e.rows).filter(r => r.done).length : 0;

function todayPage() {
  const day = currentDay(), next = C.nextDay(state.plan, state.sessions), picks = C.resolveDay(day, gym(), state.swaps);
  return [
    !state.checked && h('section', { class: 'card' }, h('h2', {}, 'Check your three gyms first'),
      h('p', {}, 'The equipment lists are guesses. Tick what each gym really has and the workouts will match.'),
      h('div', { class: 'row wrap' }, h('button', { class: 'btn go', type: 'button', onclick: () => { state.checked = true; save(); go('gyms'); } }, 'Set up gyms'), h('button', { class: 'btn', type: 'button', onclick: () => { state.checked = true; save(); render(); } }, 'Later'))),
    h('div', {}, h('h1', {}, day.name), h('p', { class: 'dim' }, `${day.id === next ? 'Next in your plan' : 'From your plan'}, set up for ${gym().name}`)),
    seg('Workout day', state.plan.days.map(d => [d.id, d.name]), day.id, id => pickDay(id)),
    ...day.slots.map(s => slotCard(day, s, picks[s.id])),
    !day.slots.length && h('p', {}, 'This day is empty. Add movements in Plan.'),
    h('div', { class: 'row wrap', id: 'finish' }, finishRow()),
  ];
}
const finishRow = () => { const n = doneCount(); return [
  h('button', { class: 'btn go', style: 'flex:1', type: 'button', disabled: !n, onclick: finish }, n ? `Finish workout (${n} ${n === 1 ? 'set' : 'sets'})` : 'Tick a set to start'),
  state.draft && h('button', { class: 'btn bad', type: 'button', onclick: () => ask('Discard this workout?', 'The sets you entered will be deleted.', 'Discard', () => { state.draft = null; save(); render(); }, true) }, 'Discard'),
].filter(Boolean); };
function pickDay(id) {
  const move = () => { ui.day = id; state.draft = null; save(); render(); };
  if (id === currentDay().id) return;
  if (doneCount()) ask('Switch day?', 'You have ticked sets in this workout. Switching deletes them.', 'Delete and switch', move, true); else move();
}

function slotCard(day, slot, planned) {
  const entry = state.draft?.entries[slot.id], x = entry ? BY_ID.get(entry.ex) : planned, g = gym(entry?.gym);
  const loaded = C.isLoaded(x), [lo, hi] = C.range(x, state.plan.goal), unit = state.unit, sec = C.isTimed(x);
  const past = C.history(state.sessions, x, g.id, unit), tip = C.suggest(x, past, { gym: g, unit, goal: state.plan.goal, sets: slot.sets });
  const rows = entry ? entry.rows : Array.from({ length: slot.sets }, () => ({ w: tip.w, r: null, done: false }));
  const redraw = focus => { const n = slotCard(day, slot, planned); card.replaceWith(n); $('#finish').replaceChildren(...finishRow()); if (focus) n.querySelector(focus)?.focus(); };
  const edit = () => {
    state.draft ??= { day: day.id, entries: {} };
    return state.draft.entries[slot.id] ??= { ex: x.id, gym: g.id, rows };
  };
  const input = (i, k, label, hint) => h('input', { type: 'text', inputmode: 'decimal', autocomplete: 'off', 'data-k': k + i, 'aria-label': `Set ${i + 1} ${label}`, placeholder: hint, value: rows[i][k] == null ? '' : fmt(rows[i][k]),
    onfocus: e => e.target.select(),
    oninput: e => { const r = edit().rows[i]; r[k] = num(e.target.value); if (r[k]) e.target.removeAttribute('aria-invalid'); if (r.done && !r[k]) { r.done = false; e.target.closest('.set').querySelector('.tick').setAttribute('aria-pressed', 'false'); } save(); $('#finish').replaceChildren(...finishRow()); } });
  const tick = i => {
    const list = edit().rows, r = list[i];
    if (!r.done && loaded && !r.w) { const f = card.querySelector(`[data-k=w${i}]`); f.setAttribute('aria-invalid', 'true'); f.focus(); return toast('Enter the weight first.'); }
    r.done = !r.done; $('#toast').textContent = '';
    if (r.done) { r.r ??= tip.r; for (const o of list.slice(i + 1)) if (!o.done) o.w = r.w; }
    save(); redraw(`[data-t="${i}"]`);
  };
  const per = x.load === 'db' || x.load === 'dbsec' ? ' each' : '';
  const card = h('section', { class: 'card' },
    h('div', {}, h('p', { class: 'dim' }, ALL_MOVES[slot.move], entry && entry.gym !== state.gym ? `, done at ${g.name}` : ''), h('h2', {}, x.name)),
    h('p', { class: 'target' }, `${rows.length} × ${lo}–${hi}${sec ? ' sec' : ''}`, tip.w ? ` at ${fmt(tip.w)} ${unit}${per}` : ''),
    h('p', { class: 'dim' }, tip.why),
    h('div', { class: 'sets' },
      h('div', { class: 'set head' + (loaded ? '' : ' nw'), 'aria-hidden': 'true' }, h('span', {}, 'Set'), loaded && h('span', {}, `Weight, ${unit}${per}`), h('span', {}, sec ? 'Seconds' : 'Reps'), h('span', {}, 'Done')),
      rows.map((r, i) => h('div', { class: 'set' + (loaded ? '' : ' nw') }, h('span', {}, String(i + 1)), loaded && input(i, 'w', `weight in ${unit}`, '–'), input(i, 'r', sec ? 'seconds' : 'reps', String(tip.r)),
        h('button', { class: 'tick', type: 'button', 'data-t': String(i), 'aria-pressed': String(r.done), 'aria-label': `Set ${i + 1} done`, onclick: () => tick(i) }, '✓')))),
    h('div', { class: 'row wrap', style: 'column-gap:20px' },
      h('button', { class: 'link', type: 'button', 'aria-expanded': String(ui.cue.has(x.id)), onclick: () => { ui.cue.has(x.id) ? ui.cue.delete(x.id) : ui.cue.add(x.id); redraw('[aria-expanded]'); } }, 'How to'),
      h('button', { class: 'link', type: 'button', onclick: () => swapSheet(day, slot, g) }, 'Swap'),
      h('button', { class: 'link', type: 'button', disabled: rows.length > 11, onclick: () => { const l = edit().rows; l.push({ w: l.at(-1)?.w ?? null, r: null, done: false }); save(); redraw(); } }, 'Add set')),
    ui.cue.has(x.id) && h('div', { class: 'cue' }, stepPictures(x), h('p', {}, x.cue), h('p', { class: 'dim' }, kitText(x))));
  return card;
}

function swapSheet(day, slot, g) {
  const now = C.resolveDay(day, g, state.swaps)[slot.id], list = C.available(g, slot.move);
  const choose = x => {
    const put = () => { (state.swaps[g.id] ??= {})[slot.id] = x.id; if (state.draft) delete state.draft.entries[slot.id]; save(); sheet.close(); render(); };
    if (state.draft?.entries[slot.id]?.rows.some(r => r.done)) ask('Swap this exercise?', 'You have ticked sets for it. Swapping deletes them.', 'Delete and swap', put, true); else put();
  };
  open(`${ALL_MOVES[slot.move]} at ${g.name}`, h('p', { class: 'dim' }, 'Your choice is kept for this gym only.'),
    h('div', {}, list.map(x => h('button', { class: 'pick', type: 'button', onclick: () => choose(x) }, h('span', {}, h('b', {}, x.name), h('br'), h('span', { class: 'dim' }, kitText(x))), x === now && h('span', { class: 'end' }, 'Current')))));
}

function finish() {
  const day = currentDay(), items = [];
  for (const s of day.slots) {
    const e = state.draft.entries[s.id], sets = e?.rows.filter(r => r.done).map(r => ({ w: C.isLoaded(BY_ID.get(e.ex)) ? r.w : null, r: r.r }));
    if (sets?.length) items.push({ ex: e.ex, gym: e.gym, sets });
  }
  if (!items.length) return;
  state.sessions.push({ id: C.uid(), date: today(), at: Date.now(), day: day.id, name: day.name, gym: state.gym, unit: state.unit, items });
  state.draft = null; ui.day = null; save(); go('progress'); toast('Workout saved.');
  navigator.storage?.persist?.().catch(() => {});
}

/* ---------- plan ---------- */
function planPage() {
  const p = state.plan, touch = () => { save(); render(); };
  const replace = n => ask(`Start a new ${n}-day plan?`, 'This replaces your current plan, your swaps and any workout in progress. Finished workouts stay.', 'Replace plan', () => { state.plan = C.makePlan(n, p.goal); state.swaps = {}; state.draft = null; ui.day = null; touch(); });
  return [
    h('div', {}, h('h1', {}, 'Your plan'), h('p', { class: 'dim' }, 'One plan, three gyms. Tap an exercise to change it for that gym.')),
    h('section', { class: 'card' },
      h('h3', {}, 'Days a week'), seg('Days a week', [2, 3, 4, 5].map(n => [n, String(n)]), p.days.length, replace),
      h('h3', {}, 'Goal'), seg('Goal', Object.entries(GOALS), p.goal, g => { p.goal = g; for (const d of p.days) for (const s of d.slots) s.sets = C.setsFor(s.move, g); if (state.draft && !doneCount()) state.draft = null; touch(); })),
    ...p.days.map((d, di) => {
      const by = state.gyms.map(g => [g, C.resolveDay(d, g, state.swaps)]);
      return h('section', { class: 'card' },
        h('label', { class: 'field' }, `Day ${di + 1}`, h('input', { type: 'text', maxlength: '40', value: d.name, onchange: e => { d.name = e.target.value.trim() || `Day ${di + 1}`; e.target.value = d.name; save(); } })),
        d.slots.map((s, i) => h('div', { class: 'slot' },
          h('h3', {}, ALL_MOVES[s.move]),
          by.map(([g, r]) => h('button', { class: 'pick', type: 'button', 'aria-label': `${g.name}: ${r[s.id].name}. Change`, onclick: () => swapSheet(d, s, g) }, disc(g, true), h('span', {}, r[s.id].name), h('span', { class: 'end' }, g.name))),
          h('div', { class: 'row wrap' },
            h('button', { class: 'icon', type: 'button', 'aria-label': `Fewer sets of ${ALL_MOVES[s.move]}`, disabled: s.sets < 2, onclick: () => { s.sets--; touch(); } }, '−'),
            h('span', { class: 'count' }, `${s.sets} ${s.sets === 1 ? 'set' : 'sets'}`),
            h('button', { class: 'icon', type: 'button', 'aria-label': `More sets of ${ALL_MOVES[s.move]}`, disabled: s.sets > 7, onclick: () => { s.sets++; touch(); } }, '+'),
            h('button', { class: 'icon', style: 'margin-left:auto', type: 'button', 'aria-label': `Move ${ALL_MOVES[s.move]} up`, disabled: !i, onclick: () => { d.slots.splice(i - 1, 0, d.slots.splice(i, 1)[0]); touch(); } }, '↑'),
            h('button', { class: 'btn bad', type: 'button', 'aria-label': `Remove ${ALL_MOVES[s.move]}`, onclick: () => {
              const drop = () => { d.slots.splice(i, 1); if (state.draft) delete state.draft.entries[s.id]; touch(); };
              if (state.draft?.entries[s.id]?.rows.some(r => r.done)) ask('Remove this movement?', 'You have ticked sets for it in the current workout. They will be deleted.', 'Remove', drop, true); else drop();
            } }, 'Remove')))),
        d.slots.length < 20 && h('select', { 'aria-label': `Add a movement to ${d.name}`, onchange: e => { d.slots.push({ id: C.uid(), move: e.target.value, sets: C.setsFor(e.target.value, p.goal) }); touch(); } }, h('option', { value: '' }, 'Add a movement'), Object.entries(ALL_MOVES).map(([k, t]) => h('option', { value: k }, t))));
    }),
  ];
}

/* ---------- exercises ---------- */
function movesPage() {
  const g = gym(), m = ui.muscle, pick = v => { ui.muscle = v; render(); };
  const main = EXERCISES.filter(x => x.muscle === m), can = main.filter(x => C.canDo(x, g)), not = main.filter(x => !C.canDo(x, g)), also = EXERCISES.filter(x => x.others.includes(m) && C.canDo(x, g));
  const line = x => {
    const at = state.gyms.filter(y => C.canDo(x, y));
    return h('details', { class: 'slot', ontoggle: e => { const c = e.target.querySelector('.cue'); if (e.target.open && !c.querySelector('.steps')) c.prepend(...stepPictures(x)); } }, h('summary', { style: 'min-height:44px;display:flex;align-items:center;gap:10px;cursor:pointer' }, h('b', { style: 'font-weight:600' }, x.name), h('span', { class: 'row', style: 'margin-left:auto;gap:5px', role: 'img', 'aria-label': `At ${at.map(y => y.name).join(', ') || 'none of your gyms'}` }, at.map(y => disc(y, true)))),
      h('div', { class: 'cue' }, h('p', {}, x.cue), h('p', { class: 'dim' }, kitText(x)), h('p', { class: 'dim' }, `${ALL_MOVES[x.move]}, ${x.lo}–${x.hi} ${C.isTimed(x) ? 'seconds' : 'reps'}${x.others.length ? `. Also works ${x.others.map(o => MUSCLES[o].toLowerCase()).join(', ')}` : ''}`)));
  };
  return [
    h('div', {}, h('h1', {}, 'Exercises'), h('p', { class: 'dim' }, 'Tap a muscle. The discs show which of your gyms can do each exercise.')),
    h('section', { class: 'card' }, h('div', { class: 'figures' }, bodyMap(m, pick)), h('select', { id: 'muscle', 'aria-label': 'Muscle', value: m, onchange: e => { pick(e.target.value); $('#muscle').focus(); } }, Object.entries(MUSCLES).map(([k, t]) => h('option', { value: k, selected: k === m }, t)))),
    h('section', { class: 'card' }, h('h2', {}, `${MUSCLES[m]} at ${g.name}`), can.length ? can.map(line) : h('p', {}, 'Nothing for this muscle with the equipment here.')),
    also.length ? h('section', { class: 'card' }, h('h2', {}, `Also works ${MUSCLES[m].toLowerCase()}`), also.map(line)) : null,
    not.length ? h('section', { class: 'card' }, h('h2', {}, `Not possible at ${g.name}`), not.map(line)) : null,
  ];
}

/* ---------- progress ---------- */
function seriesList() {
  const map = new Map();
  for (const s of [...state.sessions].sort((a, b) => b.at - a.at)) for (const i of s.items) {
    const x = BY_ID.get(i.ex), key = C.isGymBound(x) ? `${x.id}@${i.gym}` : x.id;
    if (!map.has(key)) map.set(key, { key, x, gym: i.gym, label: C.isGymBound(x) ? `${x.name}, ${gym(i.gym).name}` : x.name });
  }
  return [...map.values()];
}
function chart(x, points, out) {
  const W = 340, H = 170, L = 6, R = 44, T = 14, B = 26, v = points.map(p => p.v), t = points.map(p => p.at);
  let lo = Math.min(...v), hi = Math.max(...v); const pad = (hi - lo) * .15 || Math.max(1, hi * .1); lo = Math.max(0, lo - pad); hi += pad;
  const X = i => L + (points.length < 2 ? .5 : (t[i] - t[0]) / (t.at(-1) - t[0] || 1)) * (W - L - R), Y = n => T + (hi - n) / (hi - lo) * (H - T - B);
  const s = (tag, a, txt) => { const n = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const k in a) n.setAttribute(k, a[k]); if (txt) n.textContent = txt; return n; };
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'chart', role: 'img', 'aria-label': `${x.name}: from ${fmt(v[0])} to ${fmt(v.at(-1))} over ${points.length} sessions. The table below has every session.` });
  for (const n of [lo, (lo + hi) / 2, hi]) svg.append(s('line', { x1: L, x2: W - R, y1: Y(n), y2: Y(n), class: 'grid' }), s('text', { x: W - R + 8, y: Y(n) + 4 }, String(Math.round(n))));
  svg.append(s('path', { class: 'path', d: points.map((p, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(p.v).toFixed(1)}`).join('') }));
  points.forEach((p, i) => {
    if (points.length < 25 || i === points.length - 1) svg.append(s('circle', { class: 'dot', cx: X(i), cy: Y(p.v), r: 5 }));
    const hit = s('circle', { class: 'hit', cx: X(i), cy: Y(p.v), r: 16 }), say = () => out.textContent = `${nice(p.date)}: ${fmt(p.v)}${p.unit}, ${p.text}`;
    hit.addEventListener('pointerenter', say); hit.addEventListener('click', say); svg.append(hit);
  });
  svg.append(s('text', { x: L, y: H - 4 }, nice(points[0].date))); if (points.length > 1) svg.append(s('text', { x: W - R, y: H - 4, 'text-anchor': 'end' }, nice(points.at(-1).date)));
  return svg;
}
function progressPage() {
  const list = seriesList();
  if (!list.length) return [h('h1', {}, 'Progress'), h('section', { class: 'card' }, h('p', {}, 'Finish a workout and your numbers will show up here.'), h('button', { class: 'btn go', type: 'button', onclick: () => go('today') }, 'Go to workout'))];
  const cur = list.find(s => s.key === ui.series) || list[0], { x } = cur, past = C.history(state.sessions, x, cur.gym, state.unit);
  const unit = C.isLoaded(x) ? ` ${state.unit}` : C.isTimed(x) ? ' s' : ' reps', what = !C.isLoaded(x) ? (C.isTimed(x) ? 'Longest hold' : 'Most reps in a set') : C.isTimed(x) ? 'Heaviest weight' : 'Estimated one-rep max';
  const text = p => p.sets.map(s => setText(x, s, state.unit)).join(', ');
  const points = past.map(p => ({ at: p.at, date: p.date, v: C.score(x, p.sets), unit, text: text(p) })).reverse(), out = h('p', { class: 'dim', role: 'status' }, 'Tap a point to see the sets.');
  const sessions = [...state.sessions].sort((a, b) => b.at - a.at);
  return [
    h('div', {}, h('h1', {}, 'Progress'), h('p', { class: 'dim' }, `${sessions.length} ${sessions.length === 1 ? 'workout' : 'workouts'} saved on this device`)),
    h('section', { class: 'card' },
      h('select', { 'aria-label': 'Exercise', onchange: e => { ui.series = e.target.value; render(); } }, list.map(s => h('option', { value: s.key, selected: s === cur }, s.label))),
      h('div', {}, h('p', { class: 'dim' }, what), h('p', { class: 'target' }, fmt(points.at(-1).v) + unit)), chart(x, points, out), out,
      h('table', {}, h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Date'), h('th', { scope: 'col' }, 'Sets'), h('th', { scope: 'col' }, 'Gym'))), h('tbody', {}, past.slice(0, 12).map(p => h('tr', {}, h('td', { style: 'white-space:nowrap' }, nice(p.date)), h('td', {}, text(p)), h('td', {}, gym(p.gym).name)))))),
    h('section', { class: 'card' }, h('h2', {}, 'Workouts'), sessions.slice(0, 60).map(s => h('details', { class: 'slot' }, h('summary', { style: 'min-height:44px;display:flex;align-items:center;gap:10px;cursor:pointer' }, disc(gym(s.gym), true), h('b', { style: 'font-weight:600' }, s.name), h('span', { class: 'dim', style: 'margin-left:auto' }, `${gym(s.gym).name}, ${nice(s.date)}`)),
      s.items.map(i => h('p', {}, `${BY_ID.get(i.ex).name}: ${i.sets.map(k => setText(BY_ID.get(i.ex), k, s.unit)).join(', ')}`)),
      h('div', {}, h('button', { class: 'btn bad', type: 'button', onclick: () => ask('Delete this workout?', `${s.name}, ${nice(s.date)}. This cannot be undone.`, 'Delete', () => { state.sessions = state.sessions.filter(o => o.id !== s.id); save(); render(); }, true) }, 'Delete workout'))))),
  ];
}

/* ---------- gyms and settings ---------- */
function gymsPage() {
  const g = gym(), set = (k, el) => { g[k] = num(el.value); el.value = g[k] ? fmt(g[k]) : ''; save(); };
  const file = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try { const got = C.clean(JSON.parse(await f.text())); ask('Restore this backup?', `It has ${got.sessions.length} workouts. It replaces everything on this device, including ${state.sessions.length} workouts here now.`, 'Replace with backup', () => { state = got; ui.day = null; save(); render(); toast('Backup restored.'); }); }
    catch { toast('That file is not a backup from this app.'); }
  } });
  return [
    h('div', {}, h('h1', {}, g.name), h('p', { class: 'dim' }, 'Switch gym at the top to edit another one.')),
    h('section', { class: 'card' }, h('label', { class: 'field' }, 'Name', h('input', { type: 'text', maxlength: '24', value: g.name, onchange: e => { g.name = e.target.value.trim() || g.name; save(); render(); } })),
      g.kit.includes('dumbbell') && h('div', { class: 'row', style: 'align-items:end' }, h('label', { class: 'field' }, `Heaviest dumbbell, ${state.unit}`, h('input', { type: 'text', inputmode: 'decimal', placeholder: 'Not set', value: g.dbMax ? fmt(g.dbMax) : '', onchange: e => set('dbMax', e.target) })), h('label', { class: 'field' }, `Dumbbell jump, ${state.unit}`, h('input', { type: 'text', inputmode: 'decimal', placeholder: state.unit === 'lb' ? '5' : '2', value: g.dbStep ? fmt(g.dbStep) : '', onchange: e => set('dbStep', e.target) }))),
      Object.entries(EQUIPMENT).map(([title, items]) => h('fieldset', { style: 'border:0;padding:0;min-width:0' }, h('legend', { style: 'padding:6px 0' }, h('h3', {}, title)), h('div', { class: 'checks' }, Object.entries(items).map(([k, t]) => h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: g.kit.includes(k), onchange: e => { g.kit = e.target.checked ? [...g.kit, k] : g.kit.filter(o => o !== k); save(); if (k === 'dumbbell') render(); } }), t)))))),
    h('section', { class: 'card' }, h('h2', {}, 'Units'), seg('Units', [['lb', 'Pounds'], ['kg', 'Kilograms']], state.unit, u => {
      if (u === state.unit) return;
      for (const x of state.gyms) { x.dbMax = C.convert(x.dbMax, state.unit, u); x.dbStep = null; }
      for (const e of Object.values(state.draft?.entries || {})) for (const r of e.rows) r.w = C.convert(r.w, state.unit, u);
      state.unit = u; save(); render();
    })),
    h('section', { class: 'card' }, h('h2', {}, 'Backup'), h('p', {}, 'Everything is stored only in this browser. Clearing its data deletes your history, so save a backup now and then.'),
      h('div', { class: 'row wrap' }, h('button', { class: 'btn go', type: 'button', onclick: () => { const a = h('a', { href: URL.createObjectURL(new Blob([JSON.stringify(state)], { type: 'application/json' })), download: `gym-backup-${today()}.json` }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); } }, 'Save backup'), h('button', { class: 'btn', type: 'button', onclick: () => file.click() }, 'Restore backup'), file)),
    h('p', { class: 'dim' }, 'General training information, not medical advice. If something hurts, stop.'),
  ];
}

const PAGES = { today: todayPage, plan: planPage, moves: movesPage, progress: progressPage, gyms: gymsPage };
render();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
