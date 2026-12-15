# The Vanished Monograph · Art and interaction

The shipped artwork in `public/assets/hd/` was generated for this fictional case using the supplied references for direction. The six original screenshots and their clipped props have been removed from the game. All subject names, timestamps, form entries and answers that affect the investigation are rendered by the game. Incidental writing on the illustrated surfaces serves as texture.

## Scenes and controls

| Scene | Artwork and behaviour |
| --- | --- |
| Opening | A new amber 402 investigation wall and a separate close-up of the research board. The white wordmark, menus, dust and interactive notice remain independent. |
| Camera 04 | Four independent 1672 × 941 frames. The two comparison lenses share the same film coordinates. A small contact sheet is reserved for the opening film strips. |
| Room 402 | The steel desk, log book, dossier, two sides of the watch, cassette and backup drive each have a dedicated WebP. The 16 minute selectors sit directly over the physical keys. Each playing reel rotates a circular portion of the cassette texture around its own spindle. |
| Archive | The safelight, portrait and loupe are independent images. The glass magnifies the original portrait or the live index, including its type and stamps. |
| Register | Eight separate exhibits sit on the light box. The portrait buttons and interview seats use the same actors. |
| Interview | Each witness uses a continuous waist-up image. The only body clipping plane is the table edge. The face, speech and posture share a coordinate system. The folder and recorder have independent buttons and textures. |
| Deduction | Pins and threads follow movable prints, with the lamp and case notes registered to the light and stack of papers. |
| Review | The backup drive is a mesh generated in C++ and displayed via WebGL. Canvas provides the fallback renderer. |

## Magnification

The lens uses the entire negative at every power. Under it, high-resolution details are aligned to regions measured from the top left of the 1672 × 941 master. The empty floor and the trolley occupy the rectangle at (67, 461) with dimensions 602 × 480. The bench occupies (1091, 330) with dimensions 390 × 354. Optional detail textures blend into the negative, so the image remains visible if those textures are unavailable. Check the wheel centres and the bench against the visible prints whenever replacing a plate.

## Loading

The production build includes the title artwork in the initial HTML, preloads the cover and bundles the styles into one file with a content hash. `public/scenes.js` groups the artwork by scene. A scene waits for essential images to decode before mounting its buttons, clock or tutorial. Delayed loads keep the preceding view inert behind a progress indicator. A failed request can be retried without clearing the save. When data saving is disabled, up to two background workers per scene warm the next set of images. The server sends cache headers for WebP files and local fonts.

Interview lines and responses are scripted. The opening question affects the reply, posture and follow-up choices. The player can pause a line with the recorder, replay it, reveal the full reply or consult the first statement. These movements illustrate the exchange. They provide no measure of honesty.

## Type and sound

The game serves DM Sans, DM Mono, Montserrat and Lora locally. Their SIL Open Font Licence files are in `public/type/`. The cover also uses a system serif for the institute name and opening prompt.

Web Audio generates the score, ambience, prop sounds and comparison clips. The research reel and interviews use timed text. There is no recorded speech. The cassette can show pitch and timing visually with sound muted.

## Verification

Run `npm test` to check image dimensions, transparency, size limits, scoring and the simulated decoding failure. Run `npm run build` to verify all static dependencies. Use the local browser test in the README to exercise the live controls, lenses, seat changes and report. Recheck the portrait and landscape layouts after moving a control.
