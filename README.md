# MINDLOCK · The Vanished Monograph

An illustrated browser investigation for psychology workshops. Set at the fictional St. Jude’s Research Institute in Bengaluru, the case asks students to recover a missing backup before a review panel meets.

![MINDLOCK](public/assets/title/wordmark.svg)

## Play

[Play on Vercel](https://mindlock-osc.vercel.app/). Select **Open the case**, remove the review notice, check the pass and match it to a film strip by room and time. Controls appear beside the objects you need. Use Guide or H to recall a pointer, then use Guide again for a hint. Tutorial pointers, captions, reduced motion and audio are available in Settings.

Use Tab and Enter for buttons, arrow keys for sliders, N for the field notebook and Escape for the menu. Touch players can swipe through the room or use its controls. The lens can be dragged, tapped on the document or advanced with Enter. Link evidence and arrange slips by dragging or selecting two endpoints. Expand a notebook photograph to inspect it. The Concepts tab records first decisions and explanations.

This artwork update reuses the existing local save named `mindlock:402:v3`. The opening screen offers Continue when that browser already has an investigation. Posted workshop records use the existing API, scoring scale and storage.

## Run locally

Node 22 or newer is required. The local preview, build and test suite use built-in Node modules only.

```sh
npm test
npm run build
npm run dev -- --port 5173
```

Visit http://localhost:5173. The local scoreboard is ephemeral. The build copies the static game into `dist`. Static-only hosting supports the investigation and private report but requires the included API for shared scores.

## Drive geometry

The recovery desk and final hearing use the same solid ML-17 model. The checked-in mesh runs with WebGL 2 or a software 3D renderer. To regenerate the mesh after a geometry change, compile the C++17 tool from the root of the repository.

```sh
g++ -std=c++17 -O2 scripts/native/drive.cpp -o /tmp/mindlock-drive
/tmp/mindlock-drive > public/assets/mbd/mesh.js
```

## Browser checks

Run `npm run test:browser` and open [the local test runner](http://127.0.0.1:5181/test-run.html) in a fresh browser profile. Keep the tab visible through the timed evidence playback. The runner uses the frame’s local save and exercises the full case without posting a score. Append `?title,phone` to test a 390 px viewport or `?title,retry` to test a contradicted theory followed by correction. Expected results are 1,000 on the perfect path and 960 on the retry path. The runner and fixtures are excluded from production.

## Deploy

The repository is configured for Vercel with a Node function at `/api/standings` and a static output directory. Connect a private Vercel Blob store that supplies `BLOB_READ_WRITE_TOKEN`. Set a SHA-256 hex digest of a high-entropy organizer secret in `MINDLOCK_ADMIN_HASH`. Redeploy after changing environment variables. Never put the original secret in Git or a public build variable. Visit `/admin` to view chapter totals or export CSV. Lock the view when leaving a shared machine.

The API recomputes points, checks answer ranges and deduplicates submissions by run ID. It retains team aliases, ID, chapter totals, total and submission time. The top 25 aliases and scores can be seen by players. Notes, confidence and follow-up reflections remain in the browser. A new case replaces the local save. Server records survive a browser reset. The leaderboard is a classroom aid. Students can inspect the client-side answers, so avoid using it for secure assessment.

## Project map

- `public/case.js` holds the seven chapters, decisions, witness dialogue, explanations, sources and scoring rules.
- `public/main.js` handles transitions, concept feedback, menus, the notebook and score submission.
- `public/progress.js` records first attempts. `public/guide.js` follows the active control as the view changes.
- `public/cinema.js`, `watch.js`, `lab.js`, `archive.js`, `interview.js`, `board.js` and `finale.js` contain the playable scenes and use matching stylesheets.
- `public/sound.js` synthesises the soundscape and evidence clips. No microphone, audio download or model service is needed.
- `server/` provides score validation, private storage and organizer authorization.
- `tests/` checks both ends of the scoring range, dialogue paths, retry behavior, privacy and storage contention.
- [Workshop guide](docs/WORKSHOP.md) covers facilitation and learning objectives. [Art notes](docs/ART.md) describe the HD plates, magnifier, staged loading, witness sprites and type licences.

The case, characters and institute are fictional. Use the game for teaching and discussion. No score supports a clinical conclusion.
