# Material Thingy

A wooden desk organizer, 9.75 × 4 × 5 in., cut from 1/4 in. wood. It has lift-out pen and marker sections, a drawer underneath, and clip-on mods.

![Material Thingy V4](renders/FINAL_V4.png)

## Download

- **[LightBurn files](download/Material_Thingy_V4_LightBurn.zip)**: open `sheet_1.lbrn2` and cut. All pieces are already laid out on 12 × 24 in. sheets.
- [Everything in one zip](download/Material_Thingy_V4_cut_files_mm.zip): LightBurn files, laser-cut DXFs, parts list and 3D model
- [Cut list](download/CUT_LIST.md): what to cut and how many
- [Parts list spreadsheet](download/parts_list.csv)
- [Laser-cut files (DXF, mm)](download/dxf_mm)
- [3D model (STEP, mm)](download/material_thingy_V4_FINAL_mm.step)

**47 pieces, all wood, nothing to 3D print.**

## Versions

| Version | What changed | Pieces to cut |
|---|---|---|
| V1 | The original box. Pens only. | 5 |
| V2 | Notch rail plus removable mods (sticky notes, trays, phone, tools…) | 10–18 |
| V3 | Lift-out pen sections, clip-on mods outside, tape stud | 32 |
| V4 | Drawer story underneath. Tape stud removed. No 3D prints. | 21 |
| **V4.1** | **Open pen sections with no dividers. Cut files. (final)** | **47** |

Every piece is wood. **Nothing is 3D printed in any version.** Piece counts for every single mod, and full details of each version, are in the [changelog](CHANGELOG.md).

## Build your own

**[Open the builder →](https://luxry-xy.github.io/material-thingy/#build)**

- Pick a version, add or remove mods, and change the length, width, height and wood thickness.
- The mods resize with the base, and a 3D view shows the design as you go.
- **Download your design** gives you a zip with LightBurn files laid out on your sheet size, DXF cut files (mm) and a parts list.

## More

- [Website](https://luxry-xy.github.io/material-thingy/): every version in its own tab, plus the builder
- [Builder source](builder/): `model.js` makes every part from the box size, and `app.js` runs the 3D view and the download
- [Design story](docs/design-story.md): the problems and how each one was solved
- [CAD generator](cad/organizer_v2.fs): Onshape FeatureScript that builds every part
- [LightBurn maker](tools/make_lightburn.py): rebuilds `download/lightburn/` from the Onshape outlines (`python3 tools/make_lightburn.py 12x20` for another sheet size)
