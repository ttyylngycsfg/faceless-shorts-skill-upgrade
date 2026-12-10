# Component inventory — how many objects does the upgraded skill have?

Short answer: **~136 drawable components ship with the skill** (144 component
implementations across the six styles, minus 8 pure helpers/material factories),
plus the shared drawing primitives underneath them, 16 procedural sound-cue
types and 2 music beds. **And yes — new topics still add new components**: the
library is a starting zoo, not a closed asset pack. Per the original
`STYLE.md` rule, a new video reuses the hero/sets/props that fit and adds any
missing real-world objects as new drawing functions in that style's `kit.js`,
in the same flat look, then composes them in `shots.js`.

## How the count was made (reproducible)

Counted `export function` / `export class` in each style's component files
(`kit.js`, `props.js`, `world.js`, `sets.js`, `sets3d.js`, `toon.js`,
`human.js`, `look2d.js`) — not palette constants, caption/timing plumbing,
board tools or the camera engine:

| Style | Component files | Callable components | Drawable* |
|---|---|---|---|
| Inside Out (2D) | `kit.js` | 35 functions (+5 consts) | **34** |
| Stick Story (2D) | `kit.js` | 25 functions | **25** |
| Paper Atlas (2D) | `kit.js` | 16 functions | **14** (+`cut`, `landPts` helpers) |
| Night File (2D kit + 3D sets) | `kit.js` + `sets3d.js` | 22 (19 unique names) | **20** |
| Deep Dive (3D) | `sets.js` + `human.js` + `look2d.js` | 11 | **10** |
| Tall Tale (3D + 2D toon) | `props.js` + `world.js` + `toon.js` | 35 | **33** |
| **Total** | | **144 implementations** | **~136 drawable** |

\* Drawable = actually puts pixels/forms on screen. Excluded as helpers:
Inside Out `foodAt` (path lookup), Paper Atlas `cut`/`landPts`, Deep Dive
`xrayMaterial`, Night File `witnessMat`/`subjectMat`, Tall Tale `shadeOf`/
`canvasTex`. Night File's `corridor`/`houseNight`/`caseWall` exist as both a
2D-kit and a 3D-set implementation, so they count twice as implementations.

Underneath all of it, every style also ships the same primitive layer
(`lib.js`: `rr`, `circle`, `ell`, `line`, `bigText`, seeded `rnd`, easings)
and the 3D styles ship 12 SDF primitives (`sphere`, `ellipsoid`, `capsule`,
`rbox`, `torus`, `smin`/`smax`/`ssub`, `noise3`, `mesh`, …) — which is how new
3D objects are formed without any imported models.

## What's in each zoo

- **Inside Out — 34 drawable**, the v3 long-form style (`core/kit.js`, also
  copied into `examples/long-2d-moon-receding/`): hero `man` (+ `ARM` poses);
  body kit `gum`, `stomach`, `heart`, `stopwatch`, `calendar`, `chomper`,
  `makeGut`/`gutTube`, scenes `room`/`xray`/`insideStomach`; graphics `pill`,
  `tag`, `redX`, `arrow`, `warning`, `burst`, `speedLines`, `shockLines`;
  **v3 additions** `nightSky`, `earthBall`, `moonBall`, `sunBall`, `orbitDash`,
  `telescope`, `observatory`, `laserBeam`, `mirrorPanel`, `greyGround`,
  `flag`, `oceanBands`, `house`, `coralScene`.
- **Stick Story — 25**: `person`/`bigHead`; rooms `livingRoom`/`kitchen`/
  `hallway` with `windowPane`, `couch`, `lamp`, `frameArt`, `plant`, `door`,
  `fridge`, `counter`; props `phone`, `bottle`, `can`, `flashlight`,
  `backpack`; graphics `stepCard`, `check`, `cross`, `counterPill`,
  `thought`, `cinemaBars`, `captionBar`.
- **Paper Atlas — 14 drawable** (+2 helpers): `parchment`, `map`/`landPts`,
  `dashedRoute`, `compass`, `label`, `figure`, `hall`, `harbor`, `ship`,
  `ribbon`, `seal`, `timeline`, `slip`, `captionStrip`.
- **Night File — 20 drawable implementations**: 2D kit `figure`, `beam`,
  `corridor`, `houseNight`, `caseWall`, `polaroid`, `caseFile`, `clock`,
  `cassette`, `marker`, `redCircle`, `dateStamp`, `redacted`, `filmLook`,
  `captionMono`; 3D sets `lightCone`, `corridor`, `houseNight`, `caseWall`,
  `planeCabin` (+2 materials).
- **Deep Dive — 10 drawable** (+1 material factory): sets `kitchen`,
  `xrayStage`, `insides`, `vessel`; `Human` figure class; 2D overlays
  `caption`, `label`, `pill`, `warning`, `blackout`. New organs/objects are
  built from the 12 SDF primitives in `sdf.js`.
- **Tall Tale — 33 drawable** (+2 helpers): props `house`, `signpost`,
  `platformScale`, `rails`, `train`, `cubbies`, `mailSack`, `parcel`, `desk`,
  `poster`, `chickCrate`; world `facade`, `signBoard`, `sky`, `clouds`,
  `sunlight`, `hills`, `tree`, `pole`, `wire`, `lamp`, `barrel`, `crate`,
  `car`, `fence`, `bunting`, `extras`, `mainStreet`, `interior`, `meadow`,
  `snapshot`; character `Toon`/`drawToon`.

Shared audio zoo (`tools/mix.py`, every style): **16 procedural cue types** —
`whoosh slide pop plop gulp boing bubbles sizzle sparkle thud slam tock zip
alarm inhale heartbeat` — plus two generated music beds (`bed`, `tension`).

## So: reuse, or make per video? Both — that's the design

1. **Reuse first.** Heroes/figures, room/set builders, props and graphic
   devices (pills, tags, arrows, calendars, stopwatches…) carry across topics
   inside a style. A new body explainer reuses most of Inside Out's body kit;
   a new survival video reuses Stick Story's rooms and props.
2. **Add what's missing, in-style.** Objects no style has yet (e.g. a black
   hole's accretion disk, a submarine, a stadium) are written as new functions
   in that style's `kit.js` — same palette, flat shapes, seeded randomness,
   pure functions of time — exactly how the 14 space/Earth components were
   added for the moon long-form demo. In 3D styles, new forms are SDF
   compositions (`smin` of spheres/capsules…) rendered by the existing engine.
3. **Compose in `shots.js`.** The per-video file is the shot list: it places
   components, animates them on film time, lands reveals on spoken words
   (`Wd(...)`) and fires sound cues. Aspect-safe layout uses
   `X(f)/Y(f)/U()/capTopFrac()` (see `styles/inside-out/STYLE.md`).

Honest scope note: in v3 only **Inside Out** has the variable-aspect
(9:16 + 16:9) layout and karaoke captions ported. The other five styles still
use their original absolute 9:16 layouts and caption systems — their ~102
components are reusable as-is for 9:16 videos, and porting a style to 16:9 /
karaoke means applying Inside Out v3's `lib.js`/`captions.js` pattern to it.
