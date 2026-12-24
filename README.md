# Desk Setup

All of my desk projects in one place. Each one was designed in Onshape and is 3D printed, laser cut from 1/4″ wood, or both.

**Website:** https://luxry-xy.github.io/desk-setup/

## See it all together

[![Both desks with every project in place](layouts/overview.jpg)](https://luxry-xy.github.io/desk-setup/layouts/)

**[Open the 3D setup](https://luxry-xy.github.io/desk-setup/layouts/)** to switch between four layouts, move both arms and slide the drawers open.

| Layout | Best for | Catch |
|---|---|---|
| Side by side | Everyday homework plus projects | The monitor clamp needs a 2 cm gap behind the desk |
| U-shape | Using both computers at once | The back of the black desk and its cables face the room |
| Two zones | Focus: study at one desk, build at the other | The drawers are out of reach from the black desk |
| Clean tops | A minimalist look and quick resets | Papers and cart items need another home first |

The furniture sizes are estimates. The laptop arm is shown with 150 mm sections instead of the default 220 mm, so the laptop sits closer to the shelf.

## What it takes to build everything

The Laptop Arm comes in two designs and with 2, 3 or 4 arm sections, so the totals depend on what you build. These are for the default size.

| Laptop Arm option | 3D prints (all projects) | Laser-cut pieces (all projects) | Sheets of 1/4″ wood |
|---|---|---|---|
| Design 1, 2 sections | **60** | **83** | 7 |
| Design 1, 3 sections | 66 | 88 | 8 |
| Design 1, 4 sections | 72 | 97 | 8 |
| Design 2, 2 sections | **80** | **82** | 7 |
| Design 2, 3 sections | 86 | 87 | 8 |
| Design 2, 4 sections | 92 | 96 | 8 |

## The projects

| Project | 3D print | Laser cut | Folder here | Own repo |
|---|---|---|---|---|
| Cable Holder (quick print) | 1 (PLA) | 0 | [`prints/`](prints/) | none |
| Laptop Arm + Mini Desk | 31–43 (D1) or 51–63 (D2), PETG + TPU | 36–50 (D1) or 35–49 (D2), on 4–5 sheets | [`laptop-arm/`](laptop-arm/) | [laptop-arm](https://github.com/luxry-xy/laptop-arm) |
| Monitor Arm | 22, PETG + TPU | 0 | [`laptop-arm/files/monitor/`](laptop-arm/files/monitor/) | [laptop-arm](https://github.com/luxry-xy/laptop-arm) |
| iPhone MagSafe Stand (quick print) | 1 (PLA) | 0 | [`prints/`](prints/) | none |
| Pull Out Tray | 5 (filament not set) | 0 | [`pull-out-tray/`](pull-out-tray/) | [pull-out-tray](https://github.com/luxry-xy/pull-out-tray) |
| Material Thingy | 0 | 47 (three 12 × 24″ sheets) | [`material-thingy/`](material-thingy/) | [material-thingy](https://github.com/luxry-xy/material-thingy) |

### Per-project print and cut lists

**Cable Holder:** print 1 × `Cable-Holder-smooth.stl` in PLA. It is built from `cable_holder_v2.fs` (the Onshape FeatureScript, slot height 0.5 in), so the clips come out smooth and round.

**Laptop Arm + Mini Desk** (used to be the Laptop Stand + HDMI Holder). The build guide now resizes everything and recounts the parts for you. Default size, 2 sections:
- Laser cut, both designs: tray ×9 (plate, 4 fin layers, 2 guardrails, back rail, front lip), lower arm ×5, upper arm ×9, shelf clamp ×6, HDMI hub cradle ×4
- Design 1 adds: mini desk base ×3 (2 sides + brace) → **36 laser parts on 4 sheets**
- Design 2 adds: folding legs ×2 → **35 laser parts on 4 sheets**
- Print, both designs: PETG M8 knob ×7, M6 knob ×1, clamp pressure pad ×1, twin swivel yoke ×1; TPU 95A edge bumper quarters ×4, foot caps ×4, clamp pad grip ×1, M8 friction washers ×12 → **31 prints** (19 if you buy rubber washers)
- Design 2 adds: PETG M5 knob ×4, leg hinge bracket ×4, leg hinge knuckle ×4; TPU M5 washers ×8 → **51 prints** (31 if you buy rubber washers)
- 3 sections: +5 laser parts (a middle arm, and the upper arm becomes the 5-piece kind), +2 M8 knobs and +4 washers, 5 sheets
- 4 sections: +14 laser parts (two middle arms), +4 M8 knobs and +8 washers, 5 sheets
- Plus bolts, nuts and steel washers (full list in the build guide)
- A free version is 3D print only. Its part list is in the build guide and isn't counted here.

**Monitor Arm**
- Print (22): desk clamp, pressure pad, pole ×3 (lower, upper, cap), stop collar, arm links ×2, tilt head, VESA plate and knobs ×7 in PETG; clamp grip ×1 and friction washers ×4 in TPU
- Plus M8 bolts, nuts and washers, four M4 screws and 2-part epoxy (full list in the [build guide](https://luxry-xy.github.io/desk-setup/laptop-arm/monitor-arm.html))
- Check first: the clamp needs about 60 mm of clear depth and 90 mm of height under the desk's back edge

**iPhone MagSafe Stand:** print 1 × `Stand-iPhone-MagSafe-Horizontal.stl` in PLA.

**Pull Out Tray** (used to be Desk Extension)
- Print (5): paper tray ×1, handle ×1, left rail ×1, right rail ×1, stop block ×1
- The repo doesn't name a filament. The tray is 366 × 435 mm, bigger than most print beds, so print it in pieces or make it from thin plywood.

**Material Thingy**
- Laser cut (47): drawer story ×16, main box ×5, marker section ×8, pen/pencil section ×8, sticky-note mod ×4, tray mod ×6
- Nothing to print. Full list in [`material-thingy/download/CUT_LIST.md`](material-thingy/download/CUT_LIST.md).

## More builds (not in the totals)

- Gridfinity drawer bins and Speed Champions car holders: designed and shown in the 3D setup, but their print files aren't in this repo yet
- [Door Stopper Tip](https://github.com/luxry-xy/door-stopper): a printed replacement foot for a door stop
- [Lock In](https://github.com/luxry-xy/Lock-In): new-tab study planner browser extension

## How this repo is laid out

`layouts/` is the 3D setup page: `desk.glb` is the model and the JPGs are renders of it. `models/` holds the 3D models shown on the main page: the Laptop Arm (one per design and section count, made from the arm's own code) and the Monitor Arm. `laptop-arm/`, `pull-out-tray/` and `material-thingy/` are copies of each project's own repo, so their websites work inside this one. If you change a project in its own repo, copy the changes here too.
