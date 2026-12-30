# gym

One training plan that adapts to three gyms. Pick the gym you are in at the top, and every exercise changes to the best one that gym has equipment for.

- **Workout**: today's exercises, a suggested weight, boxes to log each set, and a four-picture how-to.
- **Plan**: 2 to 5 days a week. Change movements, sets and order, or swap an exercise at one gym only.
- **Exercises**: tap a muscle on the body map to see what you can do and where.
- **Progress**: a chart and history for each exercise. Machines and cables are tracked per gym; free weights are shared.
- **Gyms**: equipment, heaviest dumbbell, units, and backup.

There is no server and no account. Data stays in the browser, so save a backup from the Gyms page now and then.

## Run it

`npm start`, then open http://localhost:8080. There is nothing to install or build. `npm test` runs the tests.

## Put it on your phone

Host the folder on any static HTTPS host, such as GitHub Pages (Settings, Pages, deploy from a branch, root folder). Open it on your phone and choose "Add to Home Screen". It then works offline.

When you change any file, also change `VERSION` in `sw.js`, or phones will keep the old copy.

## Files

`steps.js` the four step pictures, drawn from joint positions. `data.js` exercises, equipment, starting plans. `core.js` exercise choice, weight suggestions, backup checks. `app.js` pages. `body.js` body map. `sw.js` offline copy.

The font is Archivo, under the SIL Open Font License (`fonts/OFL.txt`).
