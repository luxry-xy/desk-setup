# Desk Setup

All of my desk projects in one place. Each one was designed in Onshape and is 3D printed, laser cut from 1/4″ wood, or both.

**Website:** https://luxry-xy.github.io/desk-setup/

## What it takes to build everything

The Laptop Arm comes in two designs and with 2, 3 or 4 arm sections, so the totals depend on what you build. These are for the default size.

| Laptop Arm option | 3D prints (all projects) | Laser-cut pieces (all projects) | Sheets of 1/4″ wood |
|---|---|---|---|
| Design 1, 2 sections | **24** | **83** | 7 |
| Design 1, 3 sections | 26 | 88 | 8 |
| Design 1, 4 sections | 28 | 97 | 8 |
| Design 2, 2 sections | **36** | **82** | 7 |
| Design 2, 3 sections | 38 | 87 | 8 |
| Design 2, 4 sections | 40 | 96 | 8 |

## The projects

| Project | 3D print | Laser cut | Folder here | Own repo |
|---|---|---|---|---|
| Cable Holder (quick print) | 1 (PLA) | 0 | [`prints/`](prints/) | none |
| Laptop Arm + Mini Desk | 17–21 (D1) or 29–33 (D2), PETG + TPU | 36–50 (D1) or 35–49 (D2), on 4–5 sheets | [`laptop-arm/`](laptop-arm/) | [laptop-arm](https://github.com/luxry-xy/laptop-arm) |
| iPhone MagSafe Stand (quick print) | 1 (PLA) | 0 | [`prints/`](prints/) | none |
| Pull Out Tray | 5 (filament not set) | 0 | [`pull-out-tray/`](pull-out-tray/) | [pull-out-tray](https://github.com/luxry-xy/pull-out-tray) |
| Material Thingy | 0 | 47 (three 12 × 24″ sheets) | [`material-thingy/`](material-thingy/) | [material-thingy](https://github.com/luxry-xy/material-thingy) |

### Per-project print and cut lists

**Cable Holder:** print 1 × `Cable-Holder-smooth.stl` in PLA. It is built from `cable_holder_v2.fs` (the Onshape FeatureScript, slot height 0.5 in), so the clips come out smooth and round.

**Laptop Arm + Mini Desk** (used to be the Laptop Stand + HDMI Holder). The build guide now resizes everything and recounts the parts for you. Default size, 2 sections:
- Laser cut, both designs: tray ×9 (plate, 4 fin layers, 2 guardrails, back rail, front lip), lower arm ×5, upper arm ×9, shelf clamp ×6, HDMI hub cradle ×4
- Design 1 adds: mini desk base ×3 (2 sides + brace) → **36 laser parts on 4 sheets**
- Design 2 adds: folding legs ×2 → **35 laser parts on 4 sheets**
- Print, both designs: PETG M8 knob ×7, M6 knob ×1, twin swivel yoke ×1; TPU 95A edge bumper quarters ×4, foot caps ×4 → **17 prints**
- Design 2 adds PETG: M5 knob ×4, leg hinge bracket ×4, leg hinge knuckle ×4 → **29 prints**
- 3 sections: +5 laser parts (a middle arm, and the upper arm becomes the 5-piece kind) and +2 M8 knobs, 5 sheets
- 4 sections: +14 laser parts (two middle arms) and +4 M8 knobs, 5 sheets
- Plus bolts, nuts and washers (full list in the build guide)

**iPhone MagSafe Stand:** print 1 × `Stand-iPhone-MagSafe-Horizontal.stl` in PLA.

**Pull Out Tray** (used to be Desk Extension)
- Print (5): paper tray ×1, handle ×1, left rail ×1, right rail ×1, stop block ×1
- The repo doesn't name a filament. The tray is 366 × 435 mm, bigger than most print beds, so print it in pieces or make it from thin plywood.

**Material Thingy**
- Laser cut (47): drawer story ×16, main box ×5, marker section ×8, pen/pencil section ×8, sticky-note mod ×4, tray mod ×6
- Nothing to print. Full list in [`material-thingy/download/CUT_LIST.md`](material-thingy/download/CUT_LIST.md).

## More builds (not in the totals)

- [Door Stopper Tip](https://github.com/luxry-xy/door-stopper): a printed replacement foot for a door stop
- [Lock In](https://github.com/luxry-xy/Lock-In): new-tab study planner browser extension

## How this repo is laid out

`models/` holds the Laptop Arm 3D models shown on the main page (one per design and section count, made from the arm's own code). `laptop-arm/`, `pull-out-tray/` and `material-thingy/` are copies of each project's own repo, so their websites work inside this one. If you change a project in its own repo, copy the changes here too.
