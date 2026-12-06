# Desk Setup

All of my desk projects in one place. Each one was designed in Onshape and is either 3D printed, laser cut from 1/4″ wood, or both.

**Website:** https://luxry-xy.github.io/desk-setup/

## What it takes to build everything

| | |
|---|---|
| Projects | **5** |
| 3D prints | **15** (2 PLA, 8 TPU, 5 for the desk piece) |
| Laser-cut pieces | **65** (on 5 sheets of 1/4″ wood) |

## The projects

| Project | 3D print | Laser cut | Folder here | Own repo |
|---|---|---|---|---|
| Cable Holder | 1 (PLA) | 0 | [`prints/`](prints/) | none |
| Laptop Stand + HDMI Holder | 8 (TPU 95A) | 18 (two 20 × 12″ sheets) | [`laptop-stand/`](laptop-stand/) | [Desk-platform](https://github.com/luxry-xy/Desk-platform) |
| iPhone MagSafe Stand | 1 (PLA) | 0 | [`prints/`](prints/) | none |
| Desk Piece (pull-out paper tray) | 5 (filament not set) | 0 | [`desk-extension/`](desk-extension/) | [Desk-extension](https://github.com/luxry-xy/Desk-extension) |
| Material Thingy | 0 | 47 (three 12 × 24″ sheets) | [`material-thingy/`](material-thingy/) | [Material-thing](https://github.com/luxry-xy/Material-thing) |

### Per-project print and cut lists

**Cable Holder:** print 1 × `Cable-Holder-3.stl` in PLA. `cable_holder_v2.fs` is the Onshape FeatureScript version with an adjustable slot height.

**Laptop Stand + HDMI Holder**
- Laser cut (18): top plate ×1, back leg layers ×4, front leg layers ×4, back brace ×1, guardrails ×2, HDMI rail ×1, HDMI rail spacer ×1, HDMI clip layers ×4
- Print in TPU 95A (8): edge bumper quarter ×2, mirrored edge bumper quarter ×2, leg feet ×4

**iPhone MagSafe Stand:** print 1 × `Stand-iPhone-MagSafe-Horizontal.stl` in PLA.

**Desk Piece**
- Print (5): paper tray ×1, handle ×1, left rail ×1, right rail ×1, stop block ×1
- The repo doesn't name a filament. The tray is 366 × 435 mm, bigger than most print beds, so print it in pieces or make it from thin plywood.

**Material Thingy**
- Laser cut (47): drawer story ×16, main box ×5, marker section ×8, pen/pencil section ×8, sticky-note mod ×4, tray mod ×6
- Nothing to print. Full list in [`material-thingy/download/CUT_LIST.md`](material-thingy/download/CUT_LIST.md).

## How this repo is laid out

The folders `laptop-stand/`, `desk-extension/` and `material-thingy/` are copies of each project's own repo, so their websites work inside this one. If you change a project in its own repo, copy the changes here too.
