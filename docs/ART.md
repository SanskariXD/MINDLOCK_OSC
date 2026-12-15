# The Vanished Monograph · Visual assets and controls

The first screen uses the third supplied reference, the amber evidence wall. The player opens the case there, removes the review notice and room pass, and selects the strip with the same room and time and takes it to the viewer. The notice, pass and negative are separate controls. Text on the props and in the field notebook carries the case evidence. Incidental lettering in the reference images is scenery.

## Image credits

The project owner supplied the six scene references. The table follows their original order. Paths in this section are relative to `public/assets/`.

| Reference | Distributed file | Source size | Use in the game |
| --- | --- | --- | --- |
| 1 · Interview | `source/questioning.png` | 1510 × 835 | The room, Maya, the folder and the recorder use different masked regions. The live dialogue and witness selector sit over the scene. |
| 2 · Darkroom | `source/darkroom.webp` | 1485 × 835 | The portrait, paper, glass rim and handle have separate outlines. Moving the lens enlarges the content underneath it, including the words on the index card. |
| 3 · Evidence wall | `source/wall.png` | 736 × 473 | Masks in `title/` separate the observer from the wall. The title uses its own `wordmark.svg`. |
| 4 · Deduction board | `source/strings.webp` | 1198 × 672 | The lamp, file stack and paper textures sit around movable evidence. The red threads follow the pins as the player moves the prints. |
| 5 · Witness register | `source/registry.png` | 736 × 414 | Eight controls follow the perspective of the photographed sheet on wide displays. Narrow displays lay out the witness portraits and five exhibits in a grid. |
| 6 · Evidence desk | `source/tabletop.png` | 736 × 414 | The proof, notebook, watch, cassette and loose prints use separate crops. Moving an object changes its position and which paper lies on top. |

The four PNGs retain the supplied bytes. The darkroom and deduction board are WebP conversions at their original dimensions. The checksums in `tests/workshop.test.js` identify the six distributed files. The supplied references have no separate artist credits or licence terms recorded here.

### Edited and additional images

- Generative image editing filled areas exposed when foreground objects move. The resulting backgrounds are `title/empty.webp` for the wall, `room/felt.webp` for the desk, `room/bath.webp` for the darkroom and `room/cork.webp` for the board.
- The portraits in `cast/julian.webp` and `cast/vance.webp` were made with generative image editing using the interview reference. They have transparent backgrounds. Maya comes directly from the supplied image.
- `public/art/tape.webp` is the existing generated illustration of four monochrome corridor frames. The viewer, witness comparison and notebook use crops of this same sheet so the evidence stays consistent.
- The other props include SVG film guides and optics in `wt/`, the desk clip in `ml/`, the cabinet plan in `ar/`, dialogue borders in `iv/` and the cabinet, rack, latch and drive parts in `mbd/`.

## How the scenes move

The game combines image layers, SVG masks, browser controls and canvas drawing. On the title screen the observer shifts slightly with the mouse and dust moves through the light. In the viewer the two comparison lenses share the same film coordinates. On the board each thread has two anchored ends and a flexible middle. Drag a tack to connect prints or drag the paper to reposition it.

The drive inspection uses a mesh built in C++ and displayed with WebGL. A Canvas fallback supports inspection without WebGL. Tap or swipe to turn the drive over and copy its inventory digits. The rest of the investigation uses staged views with specific objects the player can handle.

Interview lines and responses are scripted. The opening question affects the reply, posture and follow-up choices. The player can pause a line with the recorder, replay it, reveal the full reply or consult the first statement. These movements illustrate the exchange. They provide no measure of honesty.

## Type and sound

The game serves DM Sans, DM Mono, Montserrat and Lora locally. Their SIL Open Font Licence files are in `public/type/`. The cover also uses a system serif for the institute name and opening prompt.

Web Audio generates the score, ambience, prop sounds and comparison clips. The research reel and interviews use timed text. There is no recorded speech. The cassette can show pitch and timing visually with sound muted.

## Checks after an asset change

Keep the source dimensions and crop coordinates together. Check the title silhouette, both lens positions, contact sheet hit areas, portrait alignment and the digits on the drive in portrait and landscape views. If a source changes intentionally, review the result before replacing its checksum. The browser checks in `tests/browser/` exercise the scene controls separately from the file checks.

