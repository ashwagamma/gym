// Four step pictures for every exercise, drawn from a small jointed figure.
// Units: floor is y = 0, up is positive, a standing person is about 165 tall. In side views the person faces right.
const TORSO = 52, UP = 28, FORE = 27, THIGH = 42, SHIN = 42, RAD = Math.PI / 180;

/* A pose:
   h [x, y] hip   t torso lean from upright (90 = lying face down, -90 = lying on the back)
   a [upper, fore] arm angles: 0 down, 90 forward, 180 up   A [x, y] hand planted at a point
   L [thigh, shin] leg angles in the same way   f [x, y] ankle planted at a point   toe [x, y] fixed toe
   a2, A2, L2, f2: the far limb (front view: the left one), same as the near one if left out
   Front views: angles open away from the body. sit: seated legs. tl: shortened torso (bent toward you). sh: shrug */
const STAND = { h: [0, 87.8], t: 0, a: [0, 4], f: [0, 4] };
const lerp = (a, b, t) => Array.isArray(a) ? a.map((v, i) => lerp(v, b[i], t)) : typeof a === 'number' ? a + (b - a) * t : a;
const blend = (s, e, t) => Object.fromEntries(Object.keys(s).map(k => [k, lerp(s[k], e[k] ?? s[k], t)]));
const go = ([x, y], deg, len, side = 1) => [x + side * len * Math.sin(deg * RAD), y - len * Math.cos(deg * RAD)];
/** Middle joint of a two-part limb between two points. bend picks which way it folds. */
function joint([x, y], [u, v], l1, l2, bend) {
  let dx = u - x, dy = v - y; const d = Math.min(Math.hypot(dx, dy) || 1, l1 + l2 - .01), k = Math.hypot(dx, dy) || 1; dx /= k; dy /= k;
  const m = (l1 * l1 - l2 * l2 + d * d) / (2 * d), q = Math.sqrt(Math.max(0, l1 * l1 - m * m)) * bend;
  return [x + dx * m - dy * q, y + dy * m + dx * q];
}

function solve(p, front) {
  const out = { p };
  if (front) {
    const [hx, hy] = p.h, T = p.tl ?? TORSO, sy = hy + T + (p.sh || 0);
    out.sh0 = [hx, sy]; out.hip = [hx, hy]; out.head = [hx, hy + T + (p.tl != null ? 7 : 19)];
    for (const [n, s] of [['', 1], ['2', -1]]) {
      const S = [hx + s * 17, sy - 3], H = [hx + s * 9, hy], a = p['a' + n] ?? p.a, A = p['A' + n] ?? (n && p.A ? [-p.A[0], p.A[1]] : p.A);
      const hand = A && !(n && p.a2) ? A : go(go(S, a[0], UP, s), a[1], FORE, s), elbow = A && !(n && p.a2) ? joint(S, A, UP, FORE, p.eb ?? -s) : go(S, a[0], UP, s);
      let ankle, knee; const L = p['L' + n];
      if (p.sit) { knee = [hx + s * 15, hy - 5]; ankle = [hx + s * 15, 4]; }
      else if (L) { knee = go(H, L[0], THIGH, s); ankle = go(knee, L[1], SHIN, s); }
      else { ankle = p['f' + n] ?? (n ? [-p.f[0], p.f[1]] : p.f); knee = joint(H, ankle, THIGH, SHIN, s); }
      out['S' + n] = S; out['E' + n] = elbow; out['W' + n] = hand; out['H' + n] = H; out['K' + n] = knee; out['F' + n] = ankle; out['T' + n] = p.hang ? [ankle[0] + s * 2, ankle[1] - 9] : [ankle[0] + s * 5, ankle[1] - 2];
    }
    return out;
  }
  const hip = p.h, S = [hip[0] + TORSO * Math.sin(p.t * RAD), hip[1] + TORSO * Math.cos(p.t * RAD)], ha = (p.hd ?? p.t) * RAD;
  out.hip = hip; out.sh0 = S; out.head = [S[0] + 18 * Math.sin(ha), S[1] + 18 * Math.cos(ha)];
  for (const n of ['', '2']) {
    const A = n ? (p.A2 ?? (p.a2 ? null : p.A)) : p.A, a = n ? (p.a2 ?? p.a) : p.a, L = n ? (p.L2 ?? (p.f2 ? null : p.L)) : p.L, f = n ? (p.f2 ?? p.f) : p.f;
    const elbow = A ? joint(S, A, UP, FORE, p.eb ?? -1) : go(S, a[0], UP), hand = A || go(elbow, a[1], FORE);
    const knee = L ? go(hip, L[0], THIGH) : joint(hip, f, THIGH, SHIN, p.kb ?? 1), ankle = L ? go(knee, L[1], SHIN) : f;
    const lie = L ? L[1] : 0, toe = p.toe && !L ? p.toe : go(ankle, p.ft ?? (Math.abs(lie) > 50 || L ? lie + 80 : 80), 13);
    out['S' + n] = S; out['E' + n] = elbow; out['W' + n] = hand; out['H' + n] = hip; out['K' + n] = knee; out['F' + n] = ankle; out['T' + n] = toe;
  }
  return out;
}

/* ---------- motions ----------
   [view, start, end, captions, tracked point, scenery]. view: s side, f front, t from above, b from behind.
   Track: W hand, hip, sh0 shoulder, F foot, F2 far foot, head. A + moves the arrow further out. */
const M = {
  squat: ['s', { t: 4, a: [-25, 150] }, { h: [-26, 44], t: 36, a: [-5, 172] }, 'Stand tall and brace|Sit down between your hips|Thighs about level|Push the floor away', 'hip'],
  goblet: ['s', { t: 0, a: [15, 140] }, { h: [-24, 42], t: 24, a: [25, 140] }, 'Weight at your chest|Sit straight down|Elbows inside your knees|Stand up tall', 'hip'],
  airsquat: ['s', { a: [10, 20] }, { h: [-26, 44], t: 34, a: [88, 90] }, 'Stand tall|Three seconds down|Pause at the bottom|Stand up', 'hip'],
  hack: ['s', { h: [-22, 80], t: -25, a: [-20, 150], f: [14, 8] }, { h: [-7, 47] }, 'Back flat on the pad|Lower slowly|Go as deep as your hips allow|Push through your whole foot', 'hip', 'pad sled:14,4'],
  legpress: ['s', { h: [-34, 26], t: -50, a: [30, 60], f: [34, 70], ft: 140 }, { f: [6, 53] }, 'Hips and back on the pad|Bring your knees in|Stop before your hips lift|Press, knees stay soft', 'F', 'seat back plate'],
  rdl: ['s', { t: 4, a: [2, 4] }, { h: [-22, 78], t: 72, a: [-8, -4] }, 'Stand tall, soft knees|Push your hips back|Feel the stretch, back flat|Drive your hips forward', 'sh0'],
  deadlift: ['s', { h: [-26, 50], t: 55, a: [0, 0] }, { h: [0, 87.8], t: 0, a: [2, 4] }, 'Grip it with a flat back|Push the floor away|Stand tall|Hips back, lower it down', 'sh0'],
  pullthrough: ['s', { h: [-22, 76], t: 72, a: [-28, -35] }, { h: [0, 87.8], t: 0, a: [5, 12] }, 'Hinge, hands between legs|Drive your hips forward|Squeeze your glutes|Let your hips go back', 'sh0'],
  morning: ['s', { t: 4, a: [-10, 160] }, { h: [-22, 78], t: 72, a: [50, 215] }, 'Band over your upper back|Push your hips back|Back flat, soft knees|Stand up by squeezing glutes', 'sh0'],
  singlehinge: ['s', { a: [5, 10], L2: [0, -5] }, { h: [-6, 84], t: 76, a: [5, 5], L2: [-84, -88] }, 'Stand on one leg|Chest down, back leg up|Hips level, flat back|Come back up tall', 'F2'],
  split: ['s', { h: [-4, 80], t: 3, f: [24, 4], f2: [-36, 10] }, { h: [-6, 43], t: 8 }, 'One foot well in front|Drop straight down|Back knee near the floor|Push through the front foot', 'hip'],
  revlunge: ['s', { t: 2, f: [10, 4], f2: [6, 4] }, { h: [-12, 44], t: 10, f2: [-56, 11] }, 'Stand with feet together|Step back and drop|Back knee near the floor|Push off the front foot', 'hip'],
  bench: ['s', { h: [10, 50], t: -90, a: [180, 180], f: [46, 4] }, { a: [68, 180] }, 'Arms straight over your chest|Lower under control|Elbows just below the bench|Press back up', 'W', 'bench:-68,18,41'],
  smithbench: ['s', { h: [10, 50], t: -90, A: [-28, 103], f: [46, 4] }, { A: [-28, 60] }, 'Arms straight, stops set|Lower under control|Bar to your lower chest|Press back up', 'W', 'bench:-68,18,41'],
  smithincline: ['s', { h: [14, 48], t: -56, A: [-16, 129], f: [48, 4] }, { A: [-16, 90] }, 'Bench at about 30 degrees|Lower under control|Bar to your upper chest|Press back up', 'W', 'incline'],
  floorpress: ['s', { h: [10, 10], t: -90, a: [180, 180], f: [48, 4] }, { a: [84, 180] }, 'Lie down, knees bent|Lower slowly|Upper arms touch the floor|Press back up', 'W'],
  chestmachine: ['s', { h: [-12, 48], t: -4, a: [-18, 88], f: [26, 4] }, { a: [84, 88] }, 'Handles level with mid-chest|Press forward|Arms almost straight|Return slowly', 'W', 'seat back'],
  pushup: ['s', { h: [3, 37], t: 68.5, A: [51, 3], f: [-75, 9], ft: 5, eb: -1 }, { h: [8, 16], t: 84 }, 'Straight from head to heels|Lower as one piece|Chest close to the floor|Push up, stay straight', 'sh0+'],
  feetup: ['s', { h: [8, 50], t: 83, A: [58, 3], f: [-75, 42], ft: 5, eb: -1 }, { h: [8, 28], t: 99 }, 'Feet on something stable|Lower as one piece|Chest close to the floor|Push up, ribs down', 'sh0+', 'box:-92,-62,34'],
  inclinepress: ['s', { h: [14, 48], t: -56, a: [180, 180], f: [48, 4] }, { a: [52, 180] }, 'Bench at about 30 degrees|Lower to your upper chest|Elbows below your shoulders|Press up over your chest', 'W', 'incline'],
  lowhigh: ['s', { t: 6, a: [-10, 40], f: [14, 4], f2: [-18, 6] }, { a: [98, 108] }, 'Hands by your hips|Press up and forward|Finish at eye level|Lower slowly', 'W'],
  overhead: ['s', { a: [22, 165] }, { a: [178, 180] }, 'Weight at your shoulders|Press up, ribs down|Arms by your ears|Lower to your shoulders', 'W'],
  overheadsit: ['s', { h: [-12, 48], t: -4, a: [22, 165], f: [26, 4] }, { a: [176, 178] }, 'Handles at ear height|Press up|Arms almost straight|Lower slowly', 'W', 'seat back'],
  pike: ['s', { h: [-5, 80], t: 130, A: [58, 3], f: [-38, 8], ft: 25, eb: -1 }, { h: [0, 73], t: 143 }, 'Hips high, legs straight|Bend your elbows|Head near the floor|Push back up', 'sh0'],
  seatrow: ['s', { h: [-24, 34], t: 4, a: [72, 78], f: [46, 30] }, { t: -4, a: [-38, 72] }, 'Sit tall, arms long|Pull your elbows back|Pause, chest up|Let your arms go long', 'W', 'low:-44,-6,25 plate'],
  floorrow: ['s', { h: [-24, 10], t: 4, a: [62, 66], f: [54, 6] }, { t: -4, a: [-38, 66] }, 'Sit tall, band around feet|Pull your elbows back|Squeeze your shoulder blades|Let your arms go long', 'W'],
  bentrow: ['s', { h: [-22, 78], t: 68, a: [0, 0] }, { a: [-72, 0] }, 'Hinge with a flat back|Pull your elbows up|Bar to your belly button|Lower until arms are long', 'W+'],
  onerow: ['s', { h: [-22, 78], t: 76, a: [0, 0], A2: [48, 46] }, { a: [-78, 0] }, 'One hand on a support|Pull your elbow to your hip|Pause, back flat|Lower all the way', 'W', 'bench:40,104,42'],
  prone_w: ['t', { a: [150, 170] }, { a: [50, 150] }, 'Face down, arms overhead|Pull your elbows down|Make a W, squeeze|Reach back overhead', 'W'],
  prone_t: ['t', { a: [40, 40] }, { a: [90, 90] }, 'Face down, thumbs up|Lift your arms out|Make a T, squeeze|Lower slowly', 'W'],
  prone_y: ['t', { a: [120, 120] }, { a: [152, 152] }, 'Face down, thumbs up|Lift and reach|Make a Y, squeeze|Lower slowly', 'W'],
  sweep: ['t', { a: [165, 168] }, { a: [12, 6] }, 'Face down, arms overhead|Sweep your arms out|Hands to your hips|Sweep back overhead', 'W'],
  pulldown: ['f', { h: [0, 48], sit: 1, a: [152, 168] }, { a: [28, 165] }, 'Sit tall, arms long|Pull your elbows down|Bar to your upper chest|Let it rise slowly', 'W', 'stool'],
  pullup: ['f', { h: [0, 95], A: [30, 198], L: [2, 2], L2: [2, 2], hang: 1 }, { h: [0, 129] }, 'Full hang, arms long|Pull your elbows down|Chin over the bar|Lower slowly', 'sh0+', 'hbar:198'],
  kneelpull: ['s', { h: [0, 46], t: 6, a: [148, 150], f: [-42, 5], ft: -80 }, { a: [-12, 55] }, 'Kneel, arms long|Drive your elbows down|Elbows by your ribs|Let your arms go long', 'W'],
  pullover: ['s', { h: [10, 50], t: -90, a: [178, 180], f: [46, 4] }, { a: [246, 250] }, 'Weight over your chest|Lower it behind your head|Stop at a good stretch|Pull it back over', 'W', 'bench:-68,18,41'],
  fly: ['f', { a: [84, 92] }, { a: [26, -62] }, 'Arms wide, soft elbows|Hug a barrel|Hands meet in front|Open up slowly', 'W'],
  pecdeck: ['f', { h: [0, 48], sit: 1, a: [88, 92] }, { a: [40, -80] }, 'Back on the pad|Bring your arms together|Squeeze your chest|Open until you feel a stretch', 'W', 'stool'],
  lyingfly: ['t', { a: [60, -78] }, { a: [84, 92] }, 'Weights over your chest|Open your arms wide|Stop at a good stretch|Hug them back up', 'W', 'mat'],
  lateral: ['f', { a: [6, 4] }, { a: [84, 88] }, 'Arms by your sides|Lead with your elbows|Stop at shoulder height|Lower slowly', 'W'],
  lateral1: ['f', { a: [-4, -10], a2: [40, -60] }, { a: [84, 88] }, 'Cable behind your body|Lead with your elbow|Stop at shoulder height|Lower slowly', 'W'],
  sideplankraise: ['s', { h: [8, 21], t: 80, A: [84, 4], a2: [-82, -86], f: [-75, 7], ft: 40, eb: -1 }, { a2: [-178, -180] }, 'Side plank, arm on your side|Raise your top arm|Reach straight up|Lower it slowly', 'W2'],
  facepull: ['s', { a: [92, 94], f: [10, 4], f2: [-12, 4] }, { a: [70, 175] }, 'Arms long, stand tall|Pull toward your forehead|Hands up and back|Let your arms go long', 'W'],
  revpec: ['b', { h: [0, 48], sit: 1, a: [55, -75] }, { a: [88, 90] }, 'Chest on the pad|Open your arms|Squeeze, no shrugging|Return slowly', 'W', 'stool'],
  revfly: ['f', { h: [0, 86], tl: 18, a: [2, -4] }, { a: [82, 88] }, 'Hinge toward the floor|Open your arms|Level with your back|Lower slowly', 'W'],
  apart: ['f', { a: [50, -78] }, { a: [86, 90] }, 'Arms in front of you|Pull the band apart|Band to your chest|Return slowly', 'W'],
  curl: ['s', { a: [0, 6] }, { a: [6, 142] }, 'Arms long, elbows in|Curl it up|Squeeze at the top|Lower all the way', 'W'],
  towelcurl: ['s', { a: [4, 30], L2: [58, -6] }, { a: [6, 118], L2: [92, 4] }, 'Towel under one foot|Curl as your leg resists|Pull to the top|Lower while resisting', 'W'],
  pushdown: ['s', { t: 8, a: [2, 118] }, { a: [2, 6] }, 'Elbows pinned to your sides|Push down|Arms fully straight|Let it rise slowly', 'W'],
  ohext: ['s', { a: [176, 180] }, { a: [172, 318] }, 'Weight overhead|Lower behind your head|Elbows point up|Straighten your arms', 'W'],
  skull: ['s', { h: [10, 50], t: -90, a: [184, 182], f: [46, 4] }, { a: [192, 278] }, 'Arms straight over you|Bend only your elbows|Just behind your head|Straighten your arms', 'W', 'bench:-68,18,41'],
  dip: ['s', { h: [0, 94], t: 4, A: [6, 90], L: [12, -62], eb: -1 }, { h: [-4, 72], t: 20 }, 'Arms straight, shoulders down|Lower slowly|Upper arms level|Push up tall', 'sh0', 'rail:90'],
  legext: ['s', { h: [-14, 50], t: -10, a: [0, 20], L: [86, -4] }, { L: [86, 82] }, 'Sit back, knees at the edge|Straighten your legs|Pause at the top|Lower slowly', 'F', 'seat back'],
  wallsit: ['s', { h: [0, 80], a: [4, 6], f: [28, 4] }, { h: [0, 47], f: [38, 4] }, 'Back flat on the wall|Slide down|Thighs level, hold|Push back up', 'hip', 'wall:-11'],
  legcurl: ['s', { h: [0, 50], t: 90, a: [30, 100], L: [-90, -90] }, { L: [-90, -178] }, 'Face down, knees at the edge|Bend your knees|Heels toward your hips|Lower slowly', 'F', 'bench:-38,72,41'],
  floorcurl: ['s', { h: [0, 10], t: 90, a: [92, 95], L: [-90, -90], L2: [-90, -90] }, { L: [-90, -176] }, 'Face down, band on one ankle|Bend your knee|Heel toward your hip|Lower slowly', 'F'],
  towelslide: ['s', { h: [0, 30], t: -115, a: [84, 86], f: [38, 5], ft: 110 }, { h: [0, 18], t: -101, f: [72, 6] }, 'Hips up, heels on a towel|Slide your heels out|Hips stay off the floor|Pull your heels back in', 'F'],
  thrust: ['s', { h: [0, 22], t: -62, hd: -40, a: [66, 84], f: [44, 4] }, { h: [6, 47], t: -90, hd: -65, a: [92, 90] }, 'Shoulder blades on the bench|Drive your hips up|Hips level, chin tucked|Lower under control', 'hip', 'bench:-84,-40,38'],
  bridge: ['s', { h: [0, 10], t: -90, a: [88, 88], f: [38, 4] }, { h: [-4, 32], t: -115, a: [100, 98] }, 'Lie down, knees bent|Push your hips up|Pause and squeeze|Lower slowly', 'hip'],
  bridge1: ['s', { h: [0, 10], t: -90, a: [88, 88], f: [38, 4], L2: [135, 128] }, { h: [-4, 32], t: -115, a: [88, 88], L2: [122, 118] }, 'One foot down, one leg up|Push through your heel|Hips level, squeeze|Lower slowly', 'hip'],
  kickback: ['s', { t: 14, a: [62, 80], L: [14, 0] }, { t: 20, L: [-38, -48] }, 'Hold on, soft knee|Push your heel back|Squeeze, back still|Return slowly', 'F', 'post:62'],
  calf: ['s', { h: [0, 91], f: [0, 9], toe: [13, 15], a: [0, 4] }, { h: [2, 111], f: [2, 29] }, 'Heels low, full stretch|Rise onto your toes|Pause at the top|Lower all the way', 'hip', 'box:6,34,12'],
  calfwall: ['s', { h: [0, 87], t: 3, f: [0, 6], toe: [13, 3], a: [70, 84], L2: [20, -70] }, { h: [3, 103], f: [3, 20] }, 'One foot, hand on the wall|Rise onto your toes|Pause at the top|Lower slowly', 'hip', 'wallr:58'],
  presscalf: ['s', { h: [-34, 26], t: -50, a: [30, 60], f: [32, 66], ft: 165 }, { f: [36, 70], ft: 118 }, 'Balls of your feet on the plate|Push with your toes|Pause, knees soft|Let your heels drop', 'T', 'seat back plate'],
  cablecrunch: ['s', { h: [-10, 46], t: 14, a: [100, 200], f: [-52, 5], ft: -80 }, { t: 82, a: [150, 230] }, 'Kneel, hands by your head|Curl your ribs down|Elbows toward your knees|Uncurl slowly', 'sh0+'],
  kneeraise: ['s', { h: [0, 95], t: 0, A: [2, 198], L: [4, -4] }, { h: [-4, 96], t: -8, L: [112, 14] }, 'Hang still|Lift your knees|Curl your hips up|Lower without swinging', 'K', 'hbar:198'],
  wheel: ['s', { h: [-10, 46], t: 75, A: [50, 8], f: [-52, 5], ft: -80 }, { h: [20, 33], t: 82, A: [108, 8] }, 'Kneel, hands on the wheel|Roll out slowly|Stop before your back sags|Pull back to your knees', 'W'],
  deadbug: ['s', { h: [0, 10], t: -90, a: [180, 180], a2: [180, 180], L: [180, 90], L2: [180, 90] }, { a2: [254, 258], L: [104, 96] }, 'Arms and knees up|Reach opposite arm and leg|Lower back stays down|Return and switch', 'F'],
  plank: ['s', { h: [6, 12], t: 78, A: [84, 4], f: [-75, 9], ft: 5, eb: -1 }, { h: [8, 23], t: 81 }, 'Forearms down|Lift your hips|One straight line, hold|Lower your hips', 'hip'],
  sideplank: ['s', { h: [8, 9], t: 68, A: [84, 4], a2: [-60, -120], f: [-75, 6], ft: 40, eb: -1 }, { h: [8, 21], t: 80 }, 'On your forearm, legs long|Lift your hips|Straight line, hold|Lower your hips', 'hip'],
  shrug: ['f', { a: [5, 3], sh: 0 }, { sh: 9 }, 'Arms long, stand tall|Shoulders straight up|Pause at the top|Lower slowly', 'sh0'],
  carry: ['s', { a: [0, 3], f: [22, 4], f2: [-24, 10], h: [0, 82] }, { f: [-24, 10], f2: [22, 4] }, 'Pick them up, stand tall|Short, steady steps|Shoulders level|Turn and walk back', ''],
  hang: ['f', { h: [0, 95], A: [22, 198], L: [2, 2], L2: [2, 2], hang: 1, sh: 0 }, { h: [0, 99], sh: -4 }, 'Grip the bar, arms long|Pull your shoulders down|Hold and breathe|Step down gently', '', 'hbar:198'],
  wring: ['f', { a: [22, -50], a2: [22, -50] }, { a: [30, -72], a2: [14, -34] }, 'Hold a rolled towel|Twist hard one way|Squeeze and hold|Twist the other way', 'W'],
  backext: ['s', { h: [8, 70], t: 138, a: [170, 250], f: [-50, 12], ft: 45 }, { t: 48, a: [66, 160] }, 'Hang over the pad|Lift your chest|Stop when you are straight|Lower slowly', 'sh0+', 'hyper'],
  birddog: ['s', { h: [-20, 50], t: 80, hd: 70, a: [0, 0], a2: [0, 0], L: [0, -90], L2: [0, -90] }, { a2: [94, 94], L: [-88, -90] }, 'Hands and knees|Reach opposite arm and leg|Hips level, hold|Return and switch', 'F'],
  adduct: ['f', { L: [32, 30], f2: [-10, 4], a: [12, 8], a2: [48, 100] }, { L: [-14, -14] }, 'Strap on your near ankle|Pull your leg across|Cross in front of you|Return slowly', 'F', 'post:-65'],
  sidelunge: ['f', { h: [0, 78], f: [46, 4], a: [24, -60] }, { h: [32, 48] }, 'Feet wide|Sit back into one hip|Other leg stays straight|Push back to the middle', 'head+'],
};

/* exercise -> motion, gear. Gear: db, db1, goblet, bar, back (bar on the shoulders), kb, handle, cable:x,y, band:x,y (from a point),
   band:foot, band:hands, bandback, cablef / bandf (tied to the ankle), dbf (between the feet), hipbar, hipdb, rails, towel, wheel, pads */
const USE = `
barbell-back-squat squat back|hack-squat hack|leg-press legpress|smith-machine-squat squat back rails
dumbbell-goblet-squat goblet goblet|kettlebell-goblet-squat goblet kb|banded-squat goblet band:foot|slow-bodyweight-squat airsquat
romanian-deadlift rdl bar|trap-bar-deadlift deadlift bar|dumbbell-romanian-deadlift rdl db|kettlebell-deadlift deadlift kb
cable-pull-through pullthrough cable:-95,16|banded-good-morning morning bandback|single-leg-hip-hinge singlehinge
dumbbell-split-squat split db|smith-machine-split-squat split back rails|kettlebell-reverse-lunge revlunge kb|barbell-reverse-lunge revlunge back|bodyweight-split-squat split
barbell-bench-press bench bar|dumbbell-bench-press bench db|machine-chest-press chestmachine handle|smith-machine-bench-press smithbench bar railh
dumbbell-floor-press floorpress db|banded-push-up pushup bandup|push-up pushup
incline-dumbbell-press inclinepress db|incline-barbell-press inclinepress bar|incline-smith-press smithincline bar railh|low-to-high-cable-press lowhigh cable:-95,14|feet-raised-push-up feetup
dumbbell-shoulder-press overhead db|barbell-overhead-press overhead bar|machine-shoulder-press overheadsit handle|kettlebell-press overhead kb|banded-overhead-press overhead band:foot|pike-push-up pike
seated-machine-row seatrow handle cable:100,62|cable-row seatrow cable:100,62|barbell-row bentrow bar|one-arm-dumbbell-row onerow db1|kettlebell-row onerow kb1|banded-row floorrow band:foot|prone-w-raise prone_w
lat-pulldown pulldown latbar|pull-up pullup|kneeling-cable-pulldown kneelpull cable:52,178|banded-pulldown kneelpull band:52,178|dumbbell-pullover pullover db1|prone-lat-sweep sweep
cable-fly fly cables|pec-deck pecdeck pads|dumbbell-fly lyingfly db|banded-fly fly bandchest|wide-push-up pushup
dumbbell-side-raise lateral db|cable-side-raise lateral1 cable:-80,8|banded-side-raise lateral band:foot|side-plank-arm-raise sideplankraise
cable-face-pull facepull cable:100,142|reverse-pec-deck revpec pads|dumbbell-reverse-fly revfly db|band-pull-apart apart band:hands|prone-t-raise prone_t
dumbbell-curl curl db|ez-bar-curl curl bar|cable-curl curl cable:70,8|barbell-curl curl bar|dumbbell-hammer-curl curl db|banded-curl curl band:foot|self-resisted-towel-curl towelcurl towelfoot
cable-triceps-pushdown pushdown cable:34,185|dumbbell-overhead-extension ohext db1|ez-bar-skullcrusher skull bar|dip dip|banded-pushdown pushdown band:34,185|close-hands-push-up pushup
machine-leg-extension legext roller|banded-leg-extension legext bandf:-60,8|wall-sit wallsit
machine-leg-curl legcurl roller|dumbbell-leg-curl legcurl dbf|banded-leg-curl floorcurl bandf:-125,10|towel-leg-curl towelslide towelheel
barbell-hip-thrust thrust hipbar|dumbbell-glute-bridge bridge hipdb|cable-kickback kickback cablef:62,8|single-leg-glute-bridge bridge1
machine-calf-raise calf pads|leg-press-calf-raise presscalf|dumbbell-calf-raise calf db|single-leg-calf-raise calfwall
cable-crunch cablecrunch cable:56,180|hanging-knee-raise kneeraise|ab-wheel-rollout wheel wheel|dead-bug deadbug|plank plank|side-plank sideplank
dumbbell-shrug shrug db|barbell-shrug shrug bar|banded-shrug shrug band:foot|prone-y-raise prone_y
farmer-carry carry db|dead-hang hang|towel-wring wring towel
back-extension backext|bird-dog birddog
cable-hip-adduction adduct cablef:88,8|banded-hip-adduction adduct bandf:88,8|side-lunge sidelunge`;
// a few captions that differ from the shared motion
const SAY = {
  'wide-push-up': 'Hands wider than shoulders|Lower as one piece|Chest close to the floor|Push up, stay straight',
  'close-hands-push-up': 'Hands under your chest|Elbows close to your body|Chest close to your hands|Push up, stay straight',
  'banded-squat': 'Stand on the band|Sit straight down|Thighs about level|Stand up tall',
  'banded-leg-extension': 'Band behind you, on your ankle|Straighten your leg|Pause at the top|Lower slowly',
  'dumbbell-hammer-curl': 'Arms long, thumbs up|Curl, thumbs stay up|Squeeze at the top|Lower all the way',
  'cable-curl': 'Step back, elbows in|Curl it up|Squeeze at the top|Lower all the way',
  'machine-calf-raise': 'Pads on shoulders, heels low|Rise onto your toes|Pause at the top|Lower all the way',
};
export const GUIDE = new Map(USE.trim().split(/[|\n]/).map(s => { const [id, motion, ...gear] = s.trim().split(' '); return [id, { motion, gear }]; }));
export const MOTIONS = M;

/* ---------- drawing ---------- */
const NS = 'http://www.w3.org/2000/svg', n1 = v => Math.round(v * 10) / 10;
const PART = { biceps: 'E', triceps: 'E', forearms: 'W', quads: 'K', hams: 'K', glutes: 'K', adductors: 'K', calves: 'F', chest: 'body', shoulders: 'S', traps: 'body', lats: 'body', midback: 'body', lowback: 'body', abs: 'body' };

function frame(def, use, t, back, muscle, arrow) {
  const [view, s, e, , path0, scene = ''] = def, far = path0.endsWith('+'), track = path0.replace('+', ''), front = view !== 's', S = { ...STAND, ...(front ? { a: [6, 4], f: [13, 4] } : {}), ...(view === 't' ? { L: [4, 3], L2: [4, 3], hang: 1 } : {}), ...s };
  // the end pose only lists what changes
  const at = k => solve(blend(S, { ...S, ...e }, k), front), j = at(t), items = [], box = [];
  const see = (...pts) => box.push(...pts);
  const add = (tag, cls, at) => items.push([tag, { class: cls, ...at }]);
  const line = (cls, w, ...pts) => { see(...pts); add('polyline', cls, { points: pts.map(([x, y]) => `${n1(x)},${n1(-y)}`).join(' '), 'stroke-width': w }); };
  const dot = (cls, [x, y], r) => { see([x - r, y - r], [x + r, y + r]); add('circle', cls, { cx: n1(x), cy: n1(-y), r }); };
  const off = ([x, y], dx, dy) => [x + dx, y + dy], mid = (a, b, k) => lerp(a, b, k);
  const spine = [j.sh0[0] - j.hip[0], j.sh0[1] - j.hip[1]].map(v => v / TORSO), rear = [-spine[1], spine[0]];
  const has = g => use.gear.includes(g), val = g => { const f = use.gear.find(x => x.startsWith(g + ':')); return f?.slice(g.length + 1); };

  // scenery
  if (view !== 't') line('ground', 2, [-60, 0], [60, 0]);
  for (const w of scene.split(' ').filter(Boolean)) {
    const [k, v] = w.split(':'), q = (v || '').split(',').map(Number);
    if (k === 'bench') { line('kit', 7, [q[0], q[2] - 4], [q[1], q[2] - 4]); line('kit', 4, [q[0] + 9, q[2] - 6], [q[0] + 9, 2]); line('kit', 4, [q[1] - 9, q[2] - 6], [q[1] - 9, 2]); }
    if (k === 'low') line('kit', 6, [q[0], q[2] - 3], [q[1], q[2] - 3]);
    if (k === 'seat') { const y = j.hip[1] - 11; line('kit', 7, off(j.hip, -12, -11), off(j.hip, 24, -11)); line('kit', 4, [j.hip[0] + 2, y - 3], [j.hip[0] + 2, 2]); }
    if (k === 'back' || k === 'pad') line('kit', 6, off(j.hip, rear[0] * 12, rear[1] * 12), off(j.sh0, rear[0] * 12, rear[1] * 12));
    if (k === 'plate') { const [a, b] = [j.F, j.T], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = 7, m = off(mid(a, b, .5), nx, -1); const u = use.motion === 'seatrow' ? [0, 1] : [-.6, .8]; line('kit', 6, off(m, u[0] * 20 + 3, u[1] * 20), off(m, -u[0] * 20 + 3, -u[1] * 20)); }
    if (k === 'sled') line('kit', 5, [q[0] - 10, 2], [q[0] + 24, 8]);
    if (k === 'box') { add('rect', 'kitfill', { x: q[0], y: -q[2], width: q[1] - q[0], height: q[2], rx: 2 }); see([q[0], 0], [q[1], q[2]]); }
    if (k === 'incline') { const u = off(j.hip, 4, 0); line('kit', 7, off(u, rear[0] * 12, rear[1] * 12), off(j.sh0, rear[0] * 12 - 14, rear[1] * 12 + 9)); line('kit', 7, off(j.hip, -4, -13), off(j.hip, 16, -11)); line('kit', 4, off(j.hip, -2, -15), [j.hip[0] - 2, 2]); }
    if (k === 'hbar') line(front ? 'kit' : 'kit', 5, front ? [-48, q[0]] : [-3, q[0]], front ? [48, q[0]] : [7, q[0]]);
    if (k === 'rail') { line('kit', 5, [-26, q[0] - 4], [30, q[0] - 4]); line('kit', 4, [-22, q[0] - 6], [-22, 2]); line('kit', 4, [26, q[0] - 6], [26, 2]); }
    if (k === 'wall') line('kit', 5, [q[0], 0], [q[0], 150]);
    if (k === 'wallr' || k === 'post') line('kit', 5, [q[0], 0], [q[0], k === 'post' ? 128 : 160]);
    if (k === 'stool') { line('kit', 7, [-20, j.hip[1] - 11], [20, j.hip[1] - 11]); line('kit', 4, [0, j.hip[1] - 14], [0, 2]); }
    if (k === 'mat') line('kitsoft', 46, [0, j.hip[1] - 4], [0, j.sh0[1] + 14]);
    if (k === 'hyper') { line('kit', 8, [-6, 50], [14, 60]); line('kit', 4, [2, 52], [10, 2]); line('kit', 5, [-62, 4], [-44, 4]); }
  }
  if (has('rails')) line('kitsoft', 4, [-6, 0], [-6, 172]);
  if (has('railh')) line('kitsoft', 4, [j.W[0], 0], [j.W[0], 165]);

  // cables and bands go behind the body
  const tie = (cls, from, to) => { line(cls, cls === 'band' ? 3.5 : 2, from, to); };
  for (const cls of ['cable', 'band']) {
    const v = val(cls), w = val(cls + 'f');
    if (v === 'foot') { tie(cls, off(j.F, front ? 0 : 5, -5), j.W); if (front) tie(cls, off(j.F2, 0, -5), j.W2); }
    else if (v === 'hands') tie(cls, off(j.W, 0, -8), off(j.W2, 0, -8));
    else if (v) { const p = v.split(',').map(Number); tie(cls, p, j.W); if (cls === 'cable') line('kit', 6, off(p, 0, -7), off(p, 0, 7)); }
    if (w) { const p = w.split(',').map(Number); tie(cls, p, j.F); line('kit', 6, off(p, 0, -6), off(p, 0, 6)); }
  }
  if (has('cables')) for (const [w, x] of [[j.W, 92], [j.W2, -92]]) { tie('cable', [x, 150], w); line('kit', 5, [x, 0], [x, 156]); }
  if (has('bandchest')) line('band', 3.5, j.W, j.S, j.S2, j.W2);
  if (has('bandback')) line('band', 3.5, off(j.F, 5, -4), off(j.sh0, rear[0] * 10 + spine[0] * 2, rear[1] * 10 + spine[1] * 2));
  if (has('bandup')) line('band', 3.5, off(j.W, 0, -1), off(j.sh0, rear[0] * 11, rear[1] * 11));
  if (has('latbar')) { const y = (j.W[1] + j.W2[1]) / 2; tie('cable', [0, 196], [0, y]); line('kit', 5, [j.W2[0] - 10, y - 3], [j.W2[0], y], [j.W[0], y], [j.W[0] + 10, y - 3]); }

  // body: far limbs, torso and head, near limbs
  const on = PART[muscle], c = (part, far) => (on === part || (on === 'S' && part === 'E') ? 'hot' : 'limb') + (far ? ' far' : '');
  const limb = (n, far) => {
    line(c('K', far), 13, j['H' + n], j['K' + n]); line(c('F', far), 10, j['K' + n], j['F' + n]); line('limb' + (far ? ' far' : ''), 7, j['F' + n], j['T' + n]);
  };
  const arm = (n, far) => { line(c('E', far), 10, j['S' + n], j['E' + n]); line(c('W', far), 8, j['E' + n], j['W' + n]); };
  const torso = on === 'body' ? 'hot' : 'limb';
  if (front) {
    limb('2'); limb(''); const wide = j.p.tl != null ? 20 : 24;
    line(torso, wide, off(j.hip, 0, 2), off(j.sh0, 0, -9)); line(on === 'S' ? 'hot' : torso, 11, off(j.S2, 0, 0), off(j.S, 0, 0));
    line('limb', 8, off(j.sh0, 0, 0), j.head); dot('head', j.head, 10); arm('2'); arm('');
  } else {
    arm('2', true); limb('2', true); line('limb', 8, j.sh0, j.head); line(torso, 19, j.hip, mid(j.hip, j.sh0, .92)); dot('head', j.head, 10); limb(''); 
    if (use.gear.includes('pads')) line('kit', 7, off(j.sh0, -12, 5), off(j.sh0, 9, 5));
    arm('');
  }

  // things in the hands
  const hands = front ? [j.W, j.W2] : [j.W], bell = (p, up) => { const d = up ? [0, 1] : [1, 0]; line('kit', 3, off(p, -d[0] * 9, -d[1] * 9), off(p, d[0] * 9, d[1] * 9)); for (const k of [-1, 1]) { const m = off(p, d[0] * 9 * k, d[1] * 9 * k); line('kit', 5, off(m, -d[1] * 5, -d[0] * 5), off(m, d[1] * 5, d[0] * 5)); } };
  if (has('db')) hands.forEach(p => bell(p, view === 't'));
  if (has('db1')) bell(j.W, use.motion !== 'onerow');
  if (has('goblet')) bell(off(j.W, 4, -2), true);
  if (has('kb') || has('kb1')) { const p = j.W, up = use.motion === 'overhead' ? [-8, -6] : [0, -13]; line('kit', 3, p, off(p, ...up)); dot('kitdot', off(p, ...up), 8); }
  const plate = p => { dot('kitring', p, 15); dot('kitdot', p, 3.5); };
  if (has('bar')) { if (front) { const y = j.W[1]; line('kit', 4, [-66, y], [66, y]); for (const x of [-58, 58]) line('kit', 7, [x, y - 14], [x, y + 14]); } else plate(j.W); }
  if (has('back')) plate(off(j.sh0, rear[0] * 9, rear[1] * 9 + 2));
  if (has('hipbar')) plate(off(j.hip, 2, 13));
  if (has('hipdb')) bell(off(j.hip, 2, 13));
  if (has('dbf')) bell(off(j.F, 0, 0), t > .3 && t < .8 ? false : t < .3);
  if (has('roller')) dot('kitdot', use.motion === 'legext' ? off(j.F, 7 * Math.cos(j.p.L[1] * RAD), 7 * Math.sin(j.p.L[1] * RAD)) : off(j.F, 7 * Math.cos(j.p.L[1] * RAD) * -1, 7 * Math.sin(j.p.L[1] * RAD) * -1), 6);
  if (has('handle')) line('kit', 5, off(j.W, 0, -8), off(j.W, 0, 8));
  if (has('pads') && front) for (const p of [j.W, j.W2]) line('kit', 7, off(p, 0, -13), off(p, 0, 13));
  if (has('wheel')) dot('kitring', j.W, 8);
  if (has('towel')) line('band', 6, j.W, j.W2);
  if (has('towelfoot')) line('band', 4, off(j.F2, 6, -4), j.W);
  if (has('towelheel')) line('band', 4, [j.F[0] - 10, 1.5], [j.F[0] + 10, 1.5]);

  // direction arrow along the real path of the tracked point, set a little to one side
  if (arrow && track) {
    const pts = [.12, .3, .5, .7, .88].map(k => at(k)[track]), a = pts[0], b = pts.at(-1), d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    if (d > 4) {
      const body = lerp(j.hip, j.sh0, track === 'hip' ? 1 : .5); let nx = -(b[1] - a[1]) / d, ny = (b[0] - a[0]) / d;
      const m = pts[2]; if ((m[0] - body[0]) * nx + (m[1] - body[1]) * ny < 0) { nx = -nx; ny = -ny; }
      if (track === 'hip' && Math.abs(nx) > .6) { nx = -Math.abs(nx); ny = 0; }
      const gap = far ? (view === 'f' && track === 'sh0' ? 62 : 36) : track === 'hip' ? 23 : 21, off2 = d < 20 ? pts.map((_, i) => [m[0] + (b[0] - a[0]) / d * (i - 2) * 6, m[1] + (b[1] - a[1]) / d * (i - 2) * 6]) : pts;
      const path = off2.map(p => off(p, nx * gap, ny * gap)); if (back) path.reverse();
      const z = path.at(-1), y = path.at(-2), q = Math.atan2(z[1] - y[1], z[0] - y[0]);
      line('go', 3.5, ...path); line('go', 3.5, off(z, -10 * Math.cos(q - .6), -10 * Math.sin(q - .6)), z, off(z, -10 * Math.cos(q + .6), -10 * Math.sin(q + .6)));
    }
  }
  return { items, box, j };
}

const NOTE = { t: 'Seen from above.', b: 'Seen from behind.' };
/** The four frames as plain data, so they can be tested without a page. */
export function frames(x) {
  const use = GUIDE.get(x.id), def = M[use.motion], caps = (SAY[x.id] || def[3]).split('|');
  const list = [frame(def, use, 0, false, x.muscle), frame(def, use, .5, false, x.muscle, true), frame(def, use, 1, false, x.muscle), frame(def, use, .4, true, x.muscle, true)];
  const all = list.flatMap(f => f.box), xs = all.map(p => p[0]), ys = all.map(p => p[1]), pad = 9;
  let x0 = Math.min(...xs) - pad, x1 = Math.max(...xs) + pad, y0 = Math.min(...ys) - pad, y1 = Math.max(...ys) + pad;
  if (x1 - x0 < (y1 - y0) * .8) { const m = (x0 + x1) / 2, w = (y1 - y0) * .4; x0 = m - w; x1 = m + w; }
  return { caps, note: NOTE[def[0]], view: [x0, -y1, x1 - x0, y1 - y0].map(n1).join(' '), list };
}
export function stepPictures(x) {
  const { caps, note, view, list } = frames(x), ol = document.createElement('ol');
  ol.className = 'steps';
  list.forEach((f, i) => {
    const li = document.createElement('li'), svg = document.createElementNS(NS, 'svg'), p = document.createElement('p'), b = document.createElement('b');
    svg.setAttribute('viewBox', view); svg.setAttribute('aria-hidden', 'true');
    for (const [tag, at] of f.items) { const n = document.createElementNS(NS, tag); for (const k in at) n.setAttribute(k, at[k]); svg.append(n); }
    b.textContent = `${i + 1} `; p.append(b, caps[i]); li.append(svg, p); ol.append(li);
  });
  if (!note) return [ol];
  const p = document.createElement('p'); p.className = 'dim'; p.textContent = note; return [ol, p];
}
