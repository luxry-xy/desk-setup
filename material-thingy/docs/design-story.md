# Design story

How Material Thingy went from a box that only held pens to the V4 design. Each step lists the problem and the fix.

[← Back to the front page](../README.md)

---

## The starting point

The original Material Thingy was a 9.75 × 4 × 5 in. wooden box that held pens, pencils and markers, and that was all.

**Fixed rules for every version:**
- Same outside size, 9.75 × 4 × 5.00 in. It already fits the desk perfectly.
- Every part is 1/4 in. (6.35 mm) wood, the same stock the original was cut from.

---

## V2: holding more than pens

**Problem:** the box only held pens and pencils. It needed to hold sticky notes, tools, a phone, cards and more, without a new box for each.

**Fix: a notch rail and swappable "mods".**
- Each long wall has **10 notches** (0.25 in. wide, 0.375 in. deep, 1 in. apart).
- A mod is its own small piece. It hangs between a pair of notches and lifts straight out.
- Tall mods also have a **key** that drops into a slot in the floor so they can't tip.

**Process:** about 5 designs per mod type were made and the best of each was picked:
- Base: B1–B5. B4, the notch rail with floor slots, won.
- Sticky notes: S1–S5.
- Pens: P1–P5.
- Trays: T1–T5.
- Phone/device stand: D1–D5.
- Cards: C1–C5.
- Tools: L1–L5.

![Base options](../renders/GAL_B.png)

---

## V3: lift-out sections and clip-ons

**Problem 1: pens and markers take about 75% of the space,** and you want to pull a whole marker section out and put it back.
**Fix:** lift-out **sections** (K1–K5). Each is a small open box with a handle. Keys underneath drop into the floor slots, so it always goes back in the same spot.

**Problem 2: sticky notes and trays used up room inside the box.**
**Fix:** **clip-on mods** (CS1–CS5 sticky, CT1–CT5 trays). A wooden bracket hooks through a notch and hangs the mod on the *outside* of the wall, so the inside stays free for pens.

**Problem 3: tape.** A tape holder with an adjustable, removable stud was designed for the short side (TP1–TP3).
It was dropped in V4 as more trouble than it was worth.

![V3 final](../renders/FINAL_V3.png)

---

## V4: more storage, simpler

**Problem: the box needed to hold more stuff,** but a second level on top would cover the pencils and markers, which stand 2–3 in. above the rim.
**Fix:** put the second story **underneath**, as a 2 in. drawer unit. The box sits on it, and nothing on top is blocked.
- Four locator tabs on the story's top drop into the box's existing floor slots.
- Each slot is shared: the front half takes a pen-section key, the back half takes a story tab.
- One drawer bay is 3.25 in. wide to fit 3 × 3 sticky pads.

![Drawer story](../renders/STORY.png)

**Problem: the tape roller made everything more complicated.**
**Fix:** removed it.

**Problem: 3D prints should only be used when necessary.**
**Fix:** everything is wood with tab-and-slot joints. No 3D prints at all.

---

## V4.1: more room for pens

**Problem: cross dividers inside the pen sections wasted space,** and there are a lot of pens and pencils.
**Fix:** **open sections**, with no cross dividers.
- Two sections split the box exactly in half with no gap: markers on the left, pens and pencils on the right.
- The handle is a bar across the top that stops 3 in. above the floor, so pens fill the space under it.

**Problem: the card mods weren't needed.** There's already an index card holder.
**Fix:** removed them.

![V4 final](../renders/FINAL_V4.png)

---

## Making it buildable

**Problem: some parts couldn't be laser-cut.** The story's locator tabs and the sections' floor keys stuck straight out of the board, so they weren't flat pieces.
**Fix:** each tab and key became its own small wooden piece that glues into a slot. Now all 47 parts are flat 6.35 mm boards. As a bonus, the story top and bottom became identical, so one file cuts both.

**Problem: many parts are duplicates** (left and right sides, front and back walls).
**Fix:** identical parts were grouped. That leaves 29 unique DXF files, each named with how many to cut (for example `06_Locator_tab_x4.dxf`).

**Problem: Onshape exported the 3D STEP file in metres.**
**Fix:** it was converted to millimetres so it opens at the right size everywhere.

---

## Building in Onshape (technical notes)

Every design is made by one FeatureScript, [`cad/organizer_v2.fs`](../cad/organizer_v2.fs). One custom feature takes a design code (`B4`, `CS1`, `FINAL_V4` …) and builds all of its parts, so changing one number updates every design.

Bugs found along the way:
- **`concatenate` didn't exist in that FeatureScript version.** A small `cat(a, b)` helper replaced it.
- **CS4 failed with a "non-manifold" error.** A curved scoop just touched a tab slot. The slot was moved and the error went away.
- **Cuts were slow on big designs.** A bounding-box check now skips cuts that can't touch a part.

## Before you cut

Real "1/4 in." plywood is often 5.8–6.0 mm thick, and the slots are drawn at 6.35 mm. Measure your board. If it's thin, either glue the joints or ask the cutter for a kerf offset.
