# Desk Setup

All of my desk and bathroom projects in one place. Each one is 3D printed, laser cut from 1/4″ wood, or both.

**Website:** https://luxry-xy.github.io/desk-setup/

## See it all together

[![Both desks with every project in place](setup/overview.jpg)](https://luxry-xy.github.io/desk-setup/setup/)

**[Open the 3D setup](https://luxry-xy.github.io/desk-setup/setup/)** to look around, move both arms and slide the drawers open.

The black desk has the monitor arm, the brown desk has the laptop arm, and they share the drawer tower between them.

The furniture sizes are estimates. The laptop arm is shown with 150 mm sections instead of the default 220 mm, so the laptop sits closer to the shelf.

## What it takes to build everything

The Laptop Arm comes in two designs and with 2, 3 or 4 arm sections, so the totals depend on what you build. These are for the default size.

| Laptop Arm option | 3D prints (all projects) | Laser-cut pieces (all projects) | Sheets of 1/4″ wood |
|---|---|---|---|
| Design 1, 2 sections | **134** | **159** | 17 |
| Design 1, 3 sections | 140 | 164 | 18 |
| Design 1, 4 sections | 146 | 173 | 18 |
| Design 2, 2 sections | **154** | **158** | 17 |
| Design 2, 3 sections | 160 | 163 | 18 |
| Design 2, 4 sections | 166 | 172 | 18 |

The bathroom builds are 5 prints, 50 laser-cut pieces and 7 of those sheets. Their sheets are 36 × 24 in. The desk ones are 20 × 12 in and 12 × 24 in.

**[Build list spreadsheet](desk-setup-build-list.xlsx):** the counts with a status for each project, plus what to test first. It doesn't list the bathroom prints.

## The projects

| Project | 3D print | Laser cut | Folder here | Own repo |
|---|---|---|---|---|
| Cable Holder (quick print) | 1 (PLA) | 0 | [`prints/`](prints/) | none |
| Laptop Arm + Mini Desk | 31–43 (D1) or 51–63 (D2), PETG + TPU | 36–50 (D1) or 35–49 (D2), on 4–5 sheets | [`laptop-arm/`](laptop-arm/) | [laptop-arm](https://github.com/luxry-xy/laptop-arm) |
| Monitor Arm | 22, PETG + TPU | 0 | [`laptop-arm/files/monitor/`](laptop-arm/files/monitor/) | [laptop-arm](https://github.com/luxry-xy/laptop-arm) |
| iPhone MagSafe Stand (quick print) | 1 (PLA) | 0 | [`prints/`](prints/) | none |
| Pull Out Tray | 5 (filament not set) | 0 | [`pull-out-tray/`](pull-out-tray/) | [pull-out-tray](https://github.com/luxry-xy/pull-out-tray) |
| Gridfinity Drawer Bins | 62 (PLA) | 26 dividers, on 3 sheets | [`gridfinity/`](gridfinity/) | none |
| Speed Champions Car Holders | 7 (PLA), one stand and one hanger | 0 | [`car-holders/`](car-holders/) | none |
| Material Thingy | 0 | 47 (three 12 × 24″ sheets) | [`material-thingy/`](material-thingy/) | [material-thingy](https://github.com/luxry-xy/material-thingy) |
| Under-Sink Tool Shelf | 0 | 16, on 3 sheets | [`bathroom/tool-shelf/`](bathroom/tool-shelf/) | none |
| Shoe Rack + Clothes Cubby | 0 | 34, on 4 sheets | [`bathroom/shoe-rack-and-cubby/`](bathroom/shoe-rack-and-cubby/) | none |
| Bathroom Organizers | 5 (PETG) | 0 | [`bathroom/prints/`](bathroom/prints/) | none |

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

**Gridfinity Drawer Bins**
- Clear 3-drawer unit: print 22 (6 baseplate halves, 3 long trays, 13 bins), laser cut 8 dividers on 1 sheet
- 4-drawer weave tower: print 40 (16 baseplate quarters, 18 bins, 2 paper tray halves, 4 tray keys), laser cut 18 dividers on 2 sheets
- Folders: `3mf-plates/` is laid out for a 256 mm bed, `stl/` has one file per part with the quantity in its name, and `laser-dxf/` has the dividers

**Speed Champions Car Holders** (one stand and one hanger)
- Print (7): base, height slide, tilt arm, angle key, hinge pin, tilting top, wall hanger. The `-line` files are the red accents, for a second color.

**Bathroom builds** (build steps and settings in [`bathroom/`](bathroom/))
- Tool shelf, laser cut (16): end panels ×2, shelves ×2, rails ×4, wedges ×8
- Shoe rack, laser cut (16): end panels ×2, shelves ×2, rails ×4, wedges ×8
- Clothes cubby, laser cut (18): end panels ×2, shelves ×2, rails ×4, dividers ×2, wedges ×8
- Print (5): pole clip ×3, can and tube caddy ×1, sink caddy ×1
- Check first: the laser cutter has to fit 36 × 24 in sheets, and the slots are made for 6 mm plywood

## More builds (not in the totals)

- [Door Stopper Tip](https://github.com/luxry-xy/door-stopper): a printed replacement foot for a door stop
- [Lock In](https://github.com/luxry-xy/Lock-In): new-tab study planner browser extension

## How this repo is laid out

`setup/` is the 3D setup page: `desk.glb` is the model and the JPGs are renders of it. `models/` holds the 3D models shown on the main page: the Laptop Arm (one per design and section count, made from the arm's own code), the Monitor Arm, the car holders and the bathroom builds. `models/parts.json` has the shapes of the laser-cut pieces, for the 3D popups you get by clicking a part's name. The printed parts in those popups are the STL files in this repo, so those update by themselves. If you change a laser-cut piece, `parts.json` has to be updated too. `laptop-arm/`, `pull-out-tray/` and `material-thingy/` are copies of each project's own repo, so their websites work inside this one. If you change a project in its own repo, copy the changes here too.
