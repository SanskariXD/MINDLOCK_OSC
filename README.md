# MINDLOCK · The Vanished Monograph

An illustrated browser investigation for psychology workshops. Set at the fictional St. Jude’s Research Institute in Bengaluru, the case asks students to recover a missing backup before a review panel meets.

![Room 402](public/art/cover.webp)

## Play

Open the published project URL. There is no sign-in. Sound starts on interaction and can be muted. Descriptions and visual sound cues are available in Settings. Use the notebook to check the original evidence, review explanations or write private notes. On a small screen, swipe the room, fit the scene to the screen or choose an object from the list.

Use Tab and Enter for object selection, A–D for decisions and Escape for the case menu or to dismiss a panel. Select two exhibits in sequence as an alternative to dragging. The same interaction swaps timeline entries.

## Run locally

Node 22 or newer is required. The local preview, build and test suite use built-in Node modules only.

```sh
npm test
npm run build
npm run dev -- --port 5173
```

Visit http://localhost:5173. The local scoreboard is ephemeral. The build copies the static game into `dist`. Static-only hosting supports the investigation and private report but requires the included API for shared scores.

## Deploy

The repository is configured for Vercel with a Node function at `/api/standings` and a static output directory. Connect a private Vercel Blob store that supplies `BLOB_READ_WRITE_TOKEN`. Set a SHA-256 hex digest of a high-entropy organizer secret in `MINDLOCK_ADMIN_HASH`. Redeploy after changing environment variables. Never put the original secret in Git or a public build variable. Visit `/admin` to view chapter totals or export CSV. Lock the view when leaving a shared machine.

The API recomputes points, checks answer ranges and deduplicates submissions by run ID. It retains team aliases, ID, chapter totals, total and submission time. The top 25 aliases and scores can be seen by players. Notes, confidence and follow-up reflections remain in the browser. A new case replaces the local save. Server records survive a browser reset. The leaderboard is a classroom aid. Students can inspect the client-side answers, so avoid using it for secure assessment.

## Project map

- `public/case.js` holds the seven chapters, decisions, witness dialogue, explanations, sources and scoring rules.
- `public/main.js` controls saves, exploration, object handling, interviews, deduction, the report and score submission.
- `public/sound.js` synthesises the soundscape and evidence clips. No microphone, audio download or model service is needed.
- `server/` provides score validation, private storage and organizer authorization.
- `tests/` checks both ends of the scoring range, dialogue paths, retry behavior, privacy and storage contention.
- [Workshop guide](docs/WORKSHOP.md) covers facilitation and learning objectives. [Art notes](docs/ART.md) record the illustration briefs and type licences.

The case, characters and institute are fictional. The game is a teaching activity, not a psychological or clinical assessment.
