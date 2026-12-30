// Exercise library, equipment and plan templates. No page code here.

export const EQUIPMENT = {
  'Free weights': {
    dumbbell: 'Dumbbells', barbell: 'Barbell and plates', ez: 'EZ curl bar',
    kettlebell: 'Kettlebells', trapbar: 'Trap bar',
  },
  'Benches and racks': {
    bench: 'Flat bench', incline: 'Adjustable bench', rack: 'Squat rack',
    pullup: 'Pull-up bar', dip: 'Dip bars',
  },
  'Cables and machines': {
    cable: 'Cable station', lat: 'Lat pulldown', row: 'Seated row', chestpress: 'Chest press',
    shoulderpress: 'Shoulder press', pecdeck: 'Pec deck', smith: 'Smith machine',
    legpress: 'Leg press', hack: 'Hack squat', legext: 'Leg extension', legcurl: 'Leg curl',
    calf: 'Calf raise', backext: 'Back extension bench',
  },
  'Small kit': { bands: 'Resistance bands', wheel: 'Ab wheel' },
};
export const GEAR = Object.assign({}, ...Object.values(EQUIPMENT));

export const MUSCLES = {
  chest: 'Chest', shoulders: 'Shoulders', biceps: 'Biceps', triceps: 'Triceps', forearms: 'Forearms',
  traps: 'Traps', lats: 'Lats', midback: 'Upper back', lowback: 'Lower back', abs: 'Abs',
  glutes: 'Glutes', quads: 'Quads', hams: 'Hamstrings', adductors: 'Inner thighs', calves: 'Calves',
};

// A plan is made of movements. Each gym fills a movement with the best exercise it has the kit for.
export const MOVES = {
  squat: 'Squat', hinge: 'Hip hinge', lunge: 'Single-leg', press: 'Chest press', incline: 'Incline press',
  overhead: 'Overhead press', row: 'Row', pulldown: 'Vertical pull', fly: 'Chest fly',
  lateral: 'Side raise', rear: 'Rear shoulder', curl: 'Biceps curl', extension: 'Triceps extension',
  knee: 'Leg extension', legcurl: 'Leg curl', glute: 'Glute bridge', calf: 'Calf raise', core: 'Core',
};
// Extra movements that show up in the library but are not in the starting plans.
export const EXTRA = { shrug: 'Shrug', grip: 'Forearms', lowback: 'Lower back', adduct: 'Inner thigh' };
export const ALL_MOVES = { ...MOVES, ...EXTRA };

export const BIG = new Set(['squat', 'hinge', 'press', 'incline', 'overhead', 'row', 'pulldown']);

/* move | name | muscle | other muscles | kit | load | reps | cue
   kit: space = and, | = or. Within a movement the first match wins, so order is preference.
   load: bar, db (per hand), db1 (one dumbbell), kb, machine, cable, band, body, sec (timed hold) */
const RAW = `
squat|Barbell back squat|quads|glutes,adductors,lowback|barbell rack|bar|6-10|Brace first, then sit down between your hips. Keep the whole foot on the floor.
squat|Hack squat|quads|glutes|hack|machine|8-12|Keep your back flat on the pad and go as deep as you can without your hips lifting.
squat|Leg press|quads|glutes,adductors|legpress|machine|8-12|Lower until just before your hips curl off the seat. Do not lock your knees hard.
squat|Smith machine squat|quads|glutes|smith|machine|8-12|Feet slightly ahead of the bar. Lower under control and drive through mid-foot.
squat|Dumbbell goblet squat|quads|glutes,abs|dumbbell|db1|8-15|Hold one dumbbell upright at your chest and keep your elbows inside your knees.
squat|Kettlebell goblet squat|quads|glutes,abs|kettlebell|kb|8-15|Hold the bell close to your chest and stay tall as you sit down.
squat|Banded squat|quads|glutes|bands|band|12-20|Stand on the band and hold the ends at your shoulders.
squat|Slow bodyweight squat|quads|glutes||body|12-25|Take three seconds down, pause at the bottom, then stand.
hinge|Romanian deadlift|hams|glutes,lowback|barbell|bar|6-10|Push your hips back with soft knees. Stop when your back would start to round.
hinge|Trap bar deadlift|glutes|hams,quads,lowback|trapbar|bar|5-8|Stand in the middle, take the slack out of the bar, then push the floor away.
hinge|Dumbbell Romanian deadlift|hams|glutes,lowback|dumbbell|db|8-12|Slide the dumbbells down your thighs and feel the stretch behind your legs.
hinge|Kettlebell deadlift|glutes|hams,lowback|kettlebell|kb|10-15|Keep the bell between your feet and your back flat from start to finish.
hinge|Cable pull-through|glutes|hams|cable|cable|10-15|Face away from the stack and let the cable pull your hips back.
hinge|Banded good morning|hams|glutes,lowback|bands|band|12-20|Band under your feet and across your upper back. Move only at the hips.
hinge|Single-leg hip hinge|hams|glutes||body|8-15|Reach one leg back as your chest goes down. Keep your hips level. Count one leg.
lunge|Dumbbell split squat|quads|glutes,adductors|dumbbell|db|8-12|Most of your weight goes on the front foot. Count reps for one leg.
lunge|Smith machine split squat|quads|glutes|smith|machine|8-12|Set your feet first, then drop straight down. Count one leg.
lunge|Kettlebell reverse lunge|quads|glutes|kettlebell|kb|8-12|Step back softly and push up through the front foot. Count one leg.
lunge|Barbell reverse lunge|quads|glutes|barbell rack|bar|8-12|Step back under control. Use less weight than you think. Count one leg.
lunge|Bodyweight split squat|quads|glutes||body|10-20|Lower for three seconds. Count reps for one leg.
press|Barbell bench press|chest|triceps,shoulders|barbell rack bench/incline|bar|6-10|Set the safeties. Squeeze your shoulder blades and lower to your lower chest.
press|Dumbbell bench press|chest|triceps,shoulders|dumbbell bench/incline|db|8-12|Lower until your elbows are just below the bench, then press up and slightly in.
press|Machine chest press|chest|triceps,shoulders|chestpress|machine|8-12|Set the seat so the handles line up with mid-chest.
press|Smith machine bench press|chest|triceps,shoulders|smith bench/incline|machine|8-12|Set the stops. Lower to your lower chest with your wrists over your elbows.
press|Dumbbell floor press|chest|triceps|dumbbell|db|8-15|Lie on the floor, let your upper arms touch down gently, then press.
press|Banded push-up|chest|triceps,shoulders|bands|band|8-15|Band across your upper back, ends under your hands.
press|Push-up|chest|triceps,shoulders,abs||body|8-25|Keep a straight line from head to heels. Use a raised surface if you need to.
incline|Incline dumbbell press|chest|shoulders,triceps|dumbbell incline|db|8-12|Set the bench to about 30 degrees and keep your shoulder blades back.
incline|Incline barbell press|chest|shoulders,triceps|barbell rack incline|bar|6-10|Set the safeties and lower to your upper chest.
incline|Incline Smith press|chest|shoulders,triceps|smith incline|machine|8-12|Bench at about 30 degrees, bar to upper chest.
incline|Low-to-high cable press|chest|shoulders|cable|cable|10-15|Start at your hips and press up and in to eye level.
incline|Feet-raised push-up|chest|shoulders,triceps||body|6-20|Put your feet on something stable and low. Keep your ribs down.
overhead|Dumbbell shoulder press|shoulders|triceps|dumbbell|db|8-12|Press up without arching your lower back. Sit or stand.
overhead|Barbell overhead press|shoulders|triceps,traps|barbell rack|bar|6-10|Squeeze your glutes and move your head through once the bar passes it.
overhead|Machine shoulder press|shoulders|triceps|shoulderpress|machine|8-12|Set the seat so the handles start around ear height.
overhead|Kettlebell press|shoulders|triceps|kettlebell|kb|6-12|One arm at a time. Keep your wrist straight. Count one arm.
overhead|Banded overhead press|shoulders|triceps|bands|band|10-15|Stand on the band and press until your arms are by your ears.
overhead|Pike push-up|shoulders|triceps||body|5-15|Hips high, head toward the floor in front of your hands.
row|Seated machine row|midback|lats,biceps|row|machine|8-12|Pull your elbows back and pause for a second. Do not rock.
row|Cable row|midback|lats,biceps|cable|cable|8-12|Sit or stand tall and pull the handle to your lower ribs.
row|Barbell row|midback|lats,biceps,lowback|barbell|bar|6-10|Hinge forward, keep your back flat and pull to your belly button.
row|One-arm dumbbell row|midback|lats,biceps|dumbbell|db1|8-12|Rest a hand on a bench or sturdy chair. Pull your elbow to your hip. Count one arm.
row|Kettlebell row|midback|lats,biceps|kettlebell|kb|8-12|Support yourself with your free hand and pull to your hip. Count one arm.
row|Banded row|midback|lats,biceps|bands|band|12-20|Sit with the band around your feet and pull to your ribs.
row|Prone W raise|midback|shoulders||body|10-20|Lie face down, bend your elbows into a W and squeeze your shoulder blades.
pulldown|Lat pulldown|lats|biceps,midback|lat|machine|8-12|Pull your elbows down to your sides and bring the bar to your upper chest.
pulldown|Pull-up|lats|biceps,midback|pullup|body|4-12|Start from a full hang and bring your chest up. Lower slowly.
pulldown|Kneeling cable pulldown|lats|biceps|cable|cable|10-15|Set the pulley high, kneel, and drive your elbows down.
pulldown|Banded pulldown|lats|biceps|bands|band|12-20|Fix the band to a secure high point and test it before you pull.
pulldown|Dumbbell pullover|lats|chest|dumbbell|db1|10-15|Lie on a bench or the floor. Keep a slight bend in your elbows.
pulldown|Prone lat sweep|lats|midback,shoulders||body|10-20|Lie face down with arms overhead and sweep them down to your hips.
fly|Cable fly|chest|shoulders|cable|cable|10-15|Hug a barrel. Keep the same bend in your elbows throughout.
fly|Pec deck|chest||pecdeck|machine|10-15|Stop when you feel a stretch, before your shoulders roll forward.
fly|Dumbbell fly|chest|shoulders|dumbbell|db|10-15|Go light. Open your arms until you feel a stretch. The floor works too.
fly|Banded fly|chest|shoulders|bands|band|12-20|Band around your back or a fixed point, hands meet in front.
fly|Wide push-up|chest|shoulders,triceps||body|8-20|Hands wider than your shoulders and a slow lower.
lateral|Dumbbell side raise|shoulders|traps|dumbbell|db|10-20|Lead with your elbows and stop at shoulder height.
lateral|Cable side raise|shoulders|traps|cable|cable|10-20|Cable behind your body, one arm at a time. Count one arm.
lateral|Banded side raise|shoulders|traps|bands|band|12-20|Stand on the band and raise slowly to shoulder height.
lateral|Side plank arm raise|shoulders|abs||body|8-15|Hold a side plank and raise your top arm slowly. Count one side.
rear|Cable face pull|shoulders|midback,traps|cable|cable|12-20|Pull toward your forehead and turn your hands up and back.
rear|Reverse pec deck|shoulders|midback|pecdeck|machine|12-20|Face the pad and open your arms without shrugging.
rear|Dumbbell reverse fly|shoulders|midback|dumbbell|db|12-20|Hinge forward and open your arms with light weights.
rear|Band pull-apart|shoulders|midback|bands|band|15-25|Arms straight in front, pull the band to your chest.
rear|Prone T raise|shoulders|midback||body|12-20|Lie face down, arms out to the sides, thumbs up, and lift.
curl|Dumbbell curl|biceps|forearms|dumbbell|db|8-12|Keep your elbows by your sides and lower all the way.
curl|EZ bar curl|biceps|forearms|ez|bar|8-12|Do not swing. Lower for two to three seconds.
curl|Cable curl|biceps|forearms|cable|cable|10-15|Stand a step back so there is tension at the bottom.
curl|Barbell curl|biceps|forearms|barbell|bar|8-12|Stand tall and keep your elbows still.
curl|Dumbbell hammer curl|biceps|forearms|dumbbell|db|8-12|Thumbs up all the way.
curl|Banded curl|biceps|forearms|bands|band|12-20|Stand on the band and squeeze at the top.
curl|Self-resisted towel curl|biceps|forearms||body|8-15|Loop a towel under one foot and push down with the leg as you curl. Count one arm.
extension|Cable triceps pushdown|triceps||cable|cable|10-15|Pin your elbows to your sides and straighten fully.
extension|Dumbbell overhead extension|triceps||dumbbell|db1|10-15|Hold one dumbbell with both hands and lower it behind your head.
extension|EZ bar skullcrusher|triceps||ez bench/incline|bar|8-12|Lower to just behind your head and keep your elbows in.
extension|Dip|triceps|chest,shoulders|dip|body|5-15|Stop when your upper arms are level with the floor.
extension|Banded pushdown|triceps||bands|band|12-20|Fix the band to a secure high point and keep your elbows in.
extension|Close-hands push-up|triceps|chest||body|6-20|Hands under your chest, elbows close to your body.
knee|Machine leg extension|quads||legext|machine|10-15|Pause for a second at the top, then lower slowly.
knee|Banded leg extension|quads||bands|band|12-20|Sit with the band fixed behind you and around your ankle. Count one leg.
knee|Wall sit|quads|glutes||sec|20-60|Thighs level, back flat on the wall. Keep breathing.
legcurl|Machine leg curl|hams|calves|legcurl|machine|10-15|Keep your hips down and lower slowly.
legcurl|Dumbbell leg curl|hams|calves|dumbbell bench/incline|db1|10-15|Face down on the bench with a light dumbbell held between your feet.
legcurl|Banded leg curl|hams|calves|bands|band|12-20|Lie face down with the band fixed low and around your ankle. Count one leg.
legcurl|Towel leg curl|hams|glutes||body|6-15|On your back, heels on a towel on a smooth floor. Slide out slowly, hips up.
glute|Barbell hip thrust|glutes|hams|barbell bench/incline|bar|8-12|Shoulder blades on the bench, chin tucked, ribs down at the top.
glute|Dumbbell glute bridge|glutes|hams|dumbbell|db1|10-20|One dumbbell on your hips. Pause for a second at the top.
glute|Cable kickback|glutes|hams|cable|cable|12-20|Hold on and move only at the hip. Count one leg.
glute|Single-leg glute bridge|glutes|hams||body|8-20|Push through your heel and keep your hips level. Count one leg.
calf|Machine calf raise|calves||calf|machine|10-15|Full stretch at the bottom, pause at the top.
calf|Leg press calf raise|calves||legpress|machine|10-15|Keep the safety stops in. Move only at the ankles.
calf|Dumbbell calf raise|calves||dumbbell|db|12-20|Stand on a stable step and lower your heels below it.
calf|Single-leg calf raise|calves|||body|10-25|Hold a wall for balance and go all the way down. Count one leg.
core|Cable crunch|abs||cable|cable|10-15|Kneel and curl your ribs toward your hips. Do not pull with your arms.
core|Hanging knee raise|abs|forearms|pullup|body|6-15|Curl your hips up at the top and do not swing.
core|Ab wheel rollout|abs|lats|wheel|body|5-15|From your knees. Go only as far as your lower back stays flat.
core|Dead bug|abs|||body|8-15|Press your lower back into the floor. Count one side.
core|Plank|abs|glutes||sec|20-60|Squeeze your glutes and pull your elbows toward your toes.
core|Side plank|abs|||sec|20-45|Hips high in a straight line. Time one side.
shrug|Dumbbell shrug|traps|forearms|dumbbell|db|10-15|Straight up, pause, and lower slowly.
shrug|Barbell shrug|traps|forearms|barbell|bar|8-12|Straight up and down, no rolling.
shrug|Banded shrug|traps|forearms|bands|band|12-20|Stand on the band and lift your shoulders to your ears.
shrug|Prone Y raise|traps|midback||body|10-20|Lie face down, arms in a Y, thumbs up, and lift.
grip|Farmer carry|forearms|traps,abs|dumbbell|dbsec|20-60|Walk tall with heavy dumbbells. Count seconds.
grip|Dead hang|forearms|lats|pullup|sec|15-60|Hang with active shoulders and breathe.
grip|Towel wring|forearms|||body|8-15|Twist a rolled towel as hard as you can each way.
lowback|Back extension|lowback|glutes,hams|backext|body|10-20|Move at the hips and stop when your body is straight.
lowback|Bird dog|lowback|abs,glutes||body|8-15|Reach the opposite arm and leg. Move slowly. Count one side.
adduct|Cable hip adduction|adductors||cable|cable|12-20|Ankle strap on. Pull your leg across in front of you. Count one leg.
adduct|Banded hip adduction|adductors||bands|band|12-20|Band fixed low at your side and around your ankle. Count one leg.
adduct|Side lunge|adductors|quads,glutes||body|8-15|Sit back into one hip and keep the other leg straight. Count one leg.
`;

const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-');
export const EXERCISES = RAW.trim().split('\n').map(line => {
  const [move, name, muscle, others, kit, load, reps, cue] = line.split('|');
  const [lo, hi] = reps.split('-').map(Number);
  return {
    id: slug(name), move, name, muscle, others: others ? others.split(',') : [],
    kit: kit ? kit.split(' ').map(k => k.split('/')) : [], load, lo, hi, cue,
  };
});
export const BY_ID = new Map(EXERCISES.map(e => [e.id, e]));

// Starting guesses. Everything here can be changed in the app.
export const DEFAULT_GYMS = [
  { id: 'near', name: 'Big gym', color: 'blue', kit: Object.keys(GEAR) },
  { id: 'office', name: 'Office', color: 'yellow', kit: ['dumbbell', 'bench', 'incline', 'cable', 'lat', 'row', 'legpress', 'legext', 'legcurl', 'bands'] },
  { id: 'home', name: 'Home', color: 'green', kit: ['dumbbell', 'bands'] },
];

export const TEMPLATES = {
  2: [['Full body A', 'squat press row legcurl lateral curl core'], ['Full body B', 'hinge overhead pulldown lunge fly extension calf']],
  3: [['Full body A', 'squat press row legcurl lateral core'], ['Full body B', 'hinge overhead pulldown knee curl extension'], ['Full body C', 'lunge incline row glute rear calf']],
  4: [['Upper A', 'press row overhead pulldown curl extension'], ['Lower A', 'squat legcurl lunge calf core'], ['Upper B', 'incline pulldown row fly lateral rear'], ['Lower B', 'hinge knee glute calf core']],
  5: [['Upper', 'press row overhead pulldown curl extension'], ['Lower', 'squat hinge knee legcurl calf'], ['Push', 'incline overhead fly lateral extension'], ['Pull', 'pulldown row rear curl core'], ['Legs', 'lunge glute legcurl knee calf']],
};
export const GOALS = { muscle: 'Build muscle', strength: 'Get stronger', fit: 'Stay fit' };
