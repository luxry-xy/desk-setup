# Bathroom Builds

Two laser-cut storage pieces and three small prints for a small bathroom.

| Build | Laser cut | 3D print | Finished size |
|---|---|---|---|
| [`tool-shelf/`](tool-shelf/): two-level shelf for under the sink | 16 pieces, 3 sheets | 0 | 25.7 × 14 × 13.75 in |
| [`shoe-rack-and-cubby/`](shoe-rack-and-cubby/): shoe rack | 16 pieces | 0 | 20.2 × 12.5 × 12.25 in |
| [`shoe-rack-and-cubby/`](shoe-rack-and-cubby/): clothes cubby with six bays | 18 pieces | 0 | 33.1 × 12.5 × 15 in |
| [`prints/`](prints/): pole clips, can and tube caddy, sink caddy | 0 | 5 (PETG) | |

The shoe rack and cubby share 4 sheets.

## Laser cutting

- `laser-svg/`: full sheets, laid out for 36 × 24 in plywood. Red lines are outlines and blue lines are holes, so cut blue first.
- `laser-dxf/`: one file per part, in mm. The number at the end is how many to cut.
- Everything is drawn at exact size, with no kerf offset. Set that in the laser software.

**Before cutting it all:**

1. Check that the laser cutter fits 36 × 24 in sheets. The cubby shelves are the longest parts at about 33 in, so they need a big bed.
2. Measure the plywood. The slots are made for 6 mm sheets, and "1/4 in" plywood varies. Thicker wood won't fit.
3. Cut one wedge and one slot from scrap. The wedge should slide in by hand without wobbling.

## Putting it together

No glue or screws. Wedges lock everything, so it also comes apart flat.

1. Sand off the soot, then seal the wood with two thin coats of water-based polyurethane. Keep it thin on the tabs and slots.
2. Slot the rails onto each shelf.
3. Push one end panel onto the lower shelf and drop in two wedges, thin end down.
4. For the cubby, stand the two dividers in the lower shelf.
5. Add the upper shelf, then the other end panel.
6. Drop in the rest of the wedges with one light tap each. Hitting them harder can split the tabs.

Press the wedges down again after the first week, since they can loosen as the wood dries.

## 3D prints

| File | Print | Settings |
|---|---|---|
| `pole-clip_x3.stl` | 3 | PETG, 4 walls, 40% infill |
| `can-and-tube-caddy_x1.stl` | 1 | PETG, 3 walls, 15% infill |
| `sink-caddy_x1.stl` | 1 | PETG, 3 walls, 15% infill |

The clip fits a 28 mm round pole. That size and the caddy bays (67 mm cans, 50 mm tubes, 42 mm flashlights) are estimates, so measure yours and print one clip first. Screw the clips into solid wood or proper wall anchors.
