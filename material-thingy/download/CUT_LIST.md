# Material Thingy V4 FINAL: cut list

All units are **millimetres**.

## The short version

| | |
|---|---|
| Total pieces to cut | **47** |
| Unique files (DXF) | **29** (in `dxf_mm/`) |
| Wood pieces | **47**, all 1/4 in. (6.35 mm) board |
| 3D-printed pieces | **0** (none needed) |
| Wood area | about 574 sq in of parts. Buy about **3 sheets of 12 x 24 in.** to leave room for spacing and mistakes. |

Each DXF file name ends in the quantity, e.g. `06_Locator_tab_x4.dxf` means cut **4** of that file.

## Cutting in LightBurn

The `lightburn/` folder has all 47 pieces already laid out on **3 sheets of 12 × 24 in.**

1. Open `lightburn/sheet_1.lbrn2` in LightBurn.
2. Set power and speed on the two layers:
   - **Inner cuts (cut first)**: slots and holes.
   - **Outlines (cut last)**: the outside of each piece.
3. Frame, then cut. Repeat for sheets 2 and 3.

`lightburn/svg/` has the same sheets as SVG files (File → Import, true size). For another sheet size, use the builder on the website, or run `python3 tools/make_lightburn.py 12x20` in the repo.

## What to cut

| # | File | Qty | Part | Size (mm) |
|---|---|---|---|---|
| **Drawer story (sits under the box)** |||||
| 1 | 01_Drawer_back_x1.dxf | 1 | Drawer back | 233.4 x 27.9 |
| 2 | 02_Drawer_divider_x2.dxf | 2 | Drawer dividers | 81.8 x 21.6 |
| 3 | 03_Drawer_floor_x1.dxf | 1 | Drawer floor | 233.4 x 88.1 |
| 4 | 04_Drawer_front_finger_pull_x1.dxf | 1 | Drawer front with finger pull | 233.4 x 36.6 |
| 5 | 05_Drawer_side_x2.dxf | 2 | Drawer sides | 81.8 x 27.9 |
| 6 | 06_Locator_tab_x4.dxf | 4 | Locator tabs | 19.0 x 11.4 |
| 7 | 07_Story_back_x1.dxf | 1 | Story back | 235.0 x 50.8 |
| 8 | 08_Story_side_x2.dxf | 2 | Story sides (left + right) | 101.6 x 50.8 |
| 9 | 09_Story_top_bottom_x2.dxf | 2 | Story top + story bottom (identical) | 247.7 x 101.6 |
| **Main box (B4)** |||||
| 10 | 10_B4_Bottom_x1.dxf | 1 | Box floor with 10 key slots | 247.7 x 101.6 |
| 11 | 11_B4_Long_side_x2.dxf | 2 | Long sides with the notch rail | 247.7 x 120.7 |
| 12 | 12_B4_Short_side_x2.dxf | 2 | Short sides | 88.9 x 120.7 |
| **Marker section (lift-out)** |||||
| 13 | 13_Marker_section_End_x2.dxf | 2 | Ends | 88.9 x 95.3 |
| 14 | 14_Marker_section_Floor_x1.dxf | 1 | Floor | 117.5 x 88.9 |
| 15 | 15_Marker_section_Floor_key_x2.dxf | 2 | Floor keys | 19.1 x 12.7 |
| 16 | 16_Marker_section_Handle_bar_x1.dxf | 1 | Handle bar | 117.5 x 50.8 |
| 17 | 17_Marker_section_Side_x2.dxf | 2 | Sides | 117.5 x 88.9 |
| **Pen/pencil section (lift-out)** |||||
| 18–22 | 18_ to 22_ files | 2 / 1 / 2 / 1 / 2 | Same parts as the marker section, cut a second set | same |
| **Sticky-note clip-on mod (CS1)** |||||
| 23 | 23_CS1_Clip_x2.dxf | 2 | Clips | 101.6 x 31.7 |
| 24 | 24_CS1_Deck_x1.dxf | 1 | Deck | 108.0 x 82.6 |
| 25 | 25_CS1_Front_lip_x1.dxf | 1 | Front lip | 108.0 x 14.0 |
| **Tray clip-on mod (CT2)** |||||
| 26 | 26_CT2_Clip_x2.dxf | 2 | Clips | 63.5 x 50.8 |
| 27 | 27_CT2_Divider_1_x1.dxf | 1 | Divider | 38.1 x 38.1 |
| 28 | 28_CT2_Floor_x1.dxf | 1 | Floor | 107.9 x 50.8 |
| 29 | 29_CT2_Front_back_wall_x2.dxf | 2 | Front + back walls | 107.9 x 31.8 |

The full table, with every model part each file covers, is in `parts_list.csv` (opens in Excel or Google Sheets).

## Files in this folder

- `dxf_mm/`: one 2D outline per unique part, in mm, on layer `CUT`. Ready for a laser cutter or CNC router.
- `parts_list.csv`: the table above as a spreadsheet.
- `cut_preview.svg`: every outline on one page, so you can check shapes before cutting.
- `material_thingy_V4_FINAL_mm.step`: the full 3D model (47 solids) in mm, for checking fit or opening in other CAD apps.

## Notes before you cut

- **Kerf / tightness:** slots and tabs are drawn at exactly 6.35 mm (1/4 in.). Real plywood is often thinner (about 5.8–6.0 mm). Measure your board. If it's thin, tabs will be loose: glue fixes that, or ask the cutter for a kerf offset.
- **Locator tabs (#6) and floor keys (#15, #20)** are small pieces you glue into the matching slots:
  - Locator tabs stand up out of the story top and stick up about 5 mm. They drop into the slots in the bottom of the main box.
  - Floor keys stick down under each section floor. They drop into the main box floor slots.
- **Main box:** if you're keeping the box you already built, you only need parts 10–12 to replace it. Otherwise, cut the notch rail and floor slots into your current box by hand, using the 10–12 files as templates.
- **3D prints:** none. If the drawer slides too far in, a small printed or wooden stop block glued inside the story back would fix it, but try it without one first.
