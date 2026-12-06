# Desk Extension

A slim pull-out paper tray that hides under a desk and rolls out when you need it.

**Website — make it your size:** https://luxry-xy.github.io/Desk-extension/
Type in your tray and desk sizes (or upload a 3D model of your desk), turn on Gridfinity for a bin grid in the floor, watch the 3D model update, and download print-ready files for your exact size.

**Download everything:** [Desk-extension-main.zip](https://github.com/luxry-xy/Desk-extension/archive/refs/heads/main.zip)

| | |
|---|---|
| Tray (inside) | 12.5 in deep × 14.5 in wide × 1.5 in |
| Overall height | 2 in |
| Pulls out | 9.25 in |
| Closed | Fully hidden behind the desk's front edge |

## Files

| File | What it is |
|---|---|
| [`cad/paper_tray.fs`](cad/paper_tray.fs) | Onshape FeatureScript that builds the whole model. You can change the pull-out distance. |
| `cad/paper-tray.stl`, `handle.stl`, `left-rail.stl`, `right-rail.stl`, `stop-block.stl` | One mesh per part in millimetres, ready to 3D print. |
| `cad/desk-board.stl` | The desk top, for reference only. |
| `index.html`, `app.js`, `style.css`, `favicon.svg` | The website: live 3D customizer and downloads. |
| [`docs/design-log.md`](docs/design-log.md) | Each problem that came up and how it was solved. |

## How it works

Two rails screw to the underside of the desk. The tray's side lips slide in the rails' slots. A small stop block stops the tray before it pulls all the way out. To use it, pull the round handle and push it back when you're done.

The handle prints as its own part and pushes onto two studs on the tray's front panel, so both print flat without supports and the handle can be swapped or glued on later.

See [`docs/design-log.md`](docs/design-log.md) for the full build story.
