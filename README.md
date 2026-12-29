# MINDLOCK · The Vanished Monograph

An illustrated browser investigation for psychology workshops. Set at the fictional St. Jude’s Research Institute in Bengaluru, the case asks students to recover a missing backup before a review panel meets.

![MINDLOCK](public/assets/title/wordmark.svg)

## Play

[Play on Vercel](https://mindlock-osc.vercel.app/). Select **Open the case**, remove the review notice, check the pass and match it to a film strip by room and time. Controls appear beside the objects you need. Use Guide or H to recall a pointer, then use Guide again for a hint. Tutorial pointers, captions, reduced motion and audio are available in Settings.

Use Tab and Enter for buttons, arrow keys for sliders, N for the field notebook and Escape for the menu. Touch players can swipe through the room or use its controls. The lens can be dragged, tapped on the document or advanced with Enter. Tap a record or drag thread from the pinned clue. Set the earlier event first. Use the arrow keys or playback controls to revisit the final reconstruction. Expand a notebook photograph to inspect it. The Concepts tab records first decisions, corrections and explanations. A first-try solution earns 40 points. A correction earns 20.

A live investigation has a room-specific save. Outside the workshop, the regular game uses the existing `mindlock:402:v3` local save.

## Run locally

Node 22 or newer is required. The local preview, build and test suite use built-in Node modules only.

```sh
npm test
npm run build
npm run dev -- --port 5173
```

Visit http://localhost:5173. Development defaults to local practice. The build copies the static game into `dist`. Static-only hosting supports the investigation and private report but requires the included API for shared scores.

## Drive geometry

The recovery desk and final hearing use the same solid ML-17 model. The checked-in mesh runs with WebGL 2 or a software 3D renderer. To regenerate the mesh after a geometry change, compile the C++17 tool from the root of the repository.

```sh
g++ -std=c++17 -O2 scripts/native/drive.cpp -o /tmp/mindlock-drive
/tmp/mindlock-drive > public/assets/mbd/mesh.js
```

## Browser checks

Run `npm run test:browser` and open [the local test runner](http://127.0.0.1:5181/test-run.html) in a fresh browser profile. Keep the tab visible through the timed evidence playback. The runner uses the frame’s local save and exercises the full case without posting a score. Append `?title,phone` to test a 390 px viewport or `?title,retry` to test nine corrected decisions, missed interview prompts and the reconstruction controls. Expected results are 1,000 on the perfect path and 820 on the retry path. The runner and fixtures are excluded from production.

## Deploy

MINDLOCK is deployed at https://mindlock-osc.vercel.app/. Its same-origin `/api/session` function relays a narrow set of fields to the OSC portal at `https://osc-aub.in/api/live/mindlock`. Session status, registration, immutable completed decisions and standings use the portal’s event database. The portal validates the room and recomputes the grade. Keep its `src/rules.js` in sync with `public/case.js` if changing questions.

Open [OSC Live mode](https://osc-aub.in/admin#live), select MINDLOCK and start the session. Project [live scores](https://osc-aub.in/live/mindlock) and enlarge the game QR. It is unique to this room. Results are refreshed every 4.5 seconds. A valid live session is required for uploads. Practice remains on the device. See [Workshop](docs/WORKSHOP.md) for privacy and operation.

The earlier optional alias API at `/api/standings` and its Vercel Blob configuration are retained for legacy cases only. New live results are managed in OSC. This classroom activity exposes game logic to players, so avoid using it for high-stakes assessment.

## Project map

- `public/case.js` holds the seven chapters, decisions, witness dialogue, explanations, sources and scoring rules.
- `public/main.js` handles transitions, concept feedback, menus, the notebook and score submission.
- `public/progress.js` records first attempts and corrections. A completed correction uses `retry:<first index>:<correct index>`. Numeric choices keep their original meaning. `public/guide.js` follows the active control as the view changes.
- `public/cinema.js`, `watch.js`, `lab.js`, `archive.js`, `interview.js`, `board.js` and `finale.js` contain the playable scenes and use matching stylesheets.
- `public/sound.js` synthesises the soundscape and evidence clips. No microphone, audio download or model service is needed.
- `public/team.js` manages pair entry and retries. `api/session.js` bridges the workshop. `server/` retains the legacy scoreboard.
- `tests/` checks both ends of the scoring range, dialogue paths, retry behavior, privacy and storage contention.
- [Workshop guide](docs/WORKSHOP.md) covers facilitation and learning objectives. [Art notes](docs/ART.md) describe the HD plates, magnifier, staged loading, witness sprites and type licences.

The case, characters and institute are fictional. Use the game for teaching and discussion. No score supports a clinical conclusion.
