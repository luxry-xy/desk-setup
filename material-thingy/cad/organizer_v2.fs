FeatureScript 2945;
import(path : "onshape/std/common.fs", version : "2945.0");

// =====================================================================
//  MATERIAL THINGY V2  -  "Notch-Rail" modular desk organizer
//  All parts are 0.25 in. stock (same wood as the original).
//  Overall box: 9.75 x 4.00 x 5.00 in.  (change H below if you want 5.25)
//
//  Coordinates (inches): X = length (0..9.75), Y = depth (0..4, front = 0),
//  Z = height (0..H).
//
//  HOW MODS ATTACH: both long walls have 10 notches (0.25 wide x 0.375 deep)
//  in their top edge on a 1.00 in. pitch, and the bottom has a matching
//  0.25 x 2.00 slot under each notch.  Every mod has an "end plate" whose two
//  ears drop into a pair of notches (flush with the top and the outside), and
//  full-height end plates also key into the floor slot.  Lift a mod straight
//  up to remove it.  A mod that spans S units uses S+1 notches.
//
//  Use: add the "Organizer V2" feature to a Part Studio and type a design
//  code: B1..B5, S1..S5, P1..P5, T1..T5, D1..D5, C1..C5, L1..L5,
//  LAYOUT_A..LAYOUT_D, or a gallery: GAL_B, GAL_S, GAL_P, GAL_T, GAL_D, GAL_C, GAL_L
//  V3: B6, K1..K5 (lift-out sections), CS1..CS5 / CT1..CT5 (clip-ons),
//  TP1..TP3 (tape stud), FINAL_V3, FINAL_V3B, GAL_K, GAL_CS, GAL_CT, GAL_TP
// =====================================================================

const H = 5.0;      // overall height
const L = 9.75;     // overall length
const W = 4.0;      // overall depth
const T = 0.25;     // stock thickness
const h = 0.125;    // half thickness
const EAR = 0.375;  // notch depth / ear height

const WOOD = [0.86, 0.70, 0.49];
const WOOD2 = [0.80, 0.63, 0.42];
const CS = [0.98, 0.80, 0.25];   // sticky notes
const CP = [0.42, 0.60, 0.88];   // pens
const CT = [0.50, 0.78, 0.52];   // tray
const CD = [0.68, 0.55, 0.88];   // device
const CC = [0.96, 0.58, 0.36];   // cards
const CL = [0.35, 0.75, 0.74];   // tools

function xn(k) { return 0.375 + k; } // notch centre, k = 0..9

function cat(a, b)
{
    var out = a;
    for (var x in b)
        out = append(out, x);
    return out;
}

// ---------- primitive items -------------------------------------------
function bx(x0, y0, z0, x1, y1, z1)
{
    return { "b" : [min(x0, x1), min(y0, y1), min(z0, z1), max(x0, x1), max(y0, y1), max(z0, z1)] };
}

function cy(x0, y0, z0, x1, y1, z1, r)
{
    return { "c" : [x0, y0, z0, x1, y1, z1, r] };
}

function itemBox(it)
{
    if (it.b != undefined)
        return it.b;
    const v = it.c;
    return [min(v[0], v[3]) - v[6], min(v[1], v[4]) - v[6], min(v[2], v[5]) - v[6],
            max(v[0], v[3]) + v[6], max(v[1], v[4]) + v[6], max(v[2], v[5]) + v[6]];
}

function hits(a, boxes)
{
    for (var b in boxes)
    {
        if (a[0] < b[3] - 1e-6 && b[0] < a[3] - 1e-6 &&
            a[1] < b[4] - 1e-6 && b[1] < a[4] - 1e-6 &&
            a[2] < b[5] - 1e-6 && b[2] < a[5] - 1e-6)
            return true;
    }
    return false;
}

function sp(name, adds, cuts, col)
{
    return { "name" : name, "adds" : adds, "cuts" : cuts, "color" : col };
}

function withRot(spec, o, deg)
{
    var s = spec;
    s.rot = { "o" : o, "deg" : deg };
    return s;
}

// tab ranges inside [a, b]
function rng(a, b)
{
    const d = b - a;
    if (d < 1.2)
        return [[a + d * 0.25, a + d * 0.75]];
    return [[a + d * 0.15, a + d * 0.4], [a + d * 0.6, a + d * 0.85]];
}

// ---------- building blocks for mods ----------------------------------
// End plate sitting in notch k. zb = bottom. Full height (zb = T) gets a floor key.
function endP(name, k, zb, cuts, col)
{
    var adds = [bx(xn(k) - h, T, zb, xn(k) + h, W - T, H),
                bx(xn(k) - h, 0, H - EAR, xn(k) + h, T, H),
                bx(xn(k) - h, W - T, H - EAR, xn(k) + h, W, H)];
    if (zb < T + 0.001)
        adds = append(adds, bx(xn(k) - h, 1.0, 0, xn(k) + h, 3.0, T));
    return sp(name, adds, cuts, col);
}

// Horizontal plate between end plates k0 and k1, tabbed through them.
function shelf(name, k0, k1, y0, y1, zb, tr, cuts, col)
{
    const ranges = tr == undefined ? rng(y0, y1) : tr;
    var tabs = [];
    for (var k in [k0, k1])
        for (var r in ranges)
            tabs = append(tabs, bx(xn(k) - h, r[0], zb, xn(k) + h, r[1], zb + T));
    const adds = cat([bx(xn(k0) + h, y0, zb, xn(k1) - h, y1, zb + T)], tabs);
    return { "spec" : sp(name, adds, cuts, col), "tabs" : tabs };
}

// Vertical plate running along X (front-to-back thickness) between end plates.
function divX(name, k0, k1, y0, zb, zt, cuts, col)
{
    return divXt(name, k0, k1, y0, zb, zt, undefined, cuts, col);
}

function divXt(name, k0, k1, y0, zb, zt, tz, cuts, col)
{
    var tabs = [];
    const ranges = tz == undefined ? rng(zb, zt) : tz;
    for (var k in [k0, k1])
        for (var r in ranges)
            tabs = append(tabs, bx(xn(k) - h, y0, r[0], xn(k) + h, y0 + T, r[1]));
    const adds = cat([bx(xn(k0) + h, y0, zb, xn(k1) - h, y0 + T, zt)], tabs);
    return { "spec" : sp(name, adds, cuts, col), "tabs" : tabs };
}

// Vertical plate running along Y at x = xc, optionally tabbed down into a floor.
function crossY(name, xc, y0, y1, zb, zt, floorZb, tr, cuts, col)
{
    var tabs = [];
    if (floorZb != undefined)
    {
        const ranges = tr == undefined ? rng(y0, y1) : tr;
        for (var r in ranges)
            tabs = append(tabs, bx(xc - h, r[0], floorZb, xc + h, r[1], zb));
    }
    const adds = cat([bx(xc - h, y0, zb, xc + h, y1, zt)], tabs);
    return { "spec" : sp(name, adds, cuts, col), "tabs" : tabs };
}

// Thumb scoop cut into the top of an end plate (bottom of scoop at zbot)
function scoopX(k, yc, r, zbot)
{
    return [cy(xn(k) - 0.2, yc, zbot + r, xn(k) + 0.2, yc, zbot + r, r),
            bx(xn(k) - 0.2, yc - r, zbot + r, xn(k) + 0.2, yc + r, H + 0.1)];
}

// Oval lift hole in an end plate
function liftHole(k)
{
    return [bx(xn(k) - 0.2, 1.6, 4.35, xn(k) + 0.2, 2.4, 4.75),
            cy(xn(k) - 0.2, 1.6, 4.55, xn(k) + 0.2, 1.6, 4.55, 0.2),
            cy(xn(k) - 0.2, 2.4, 4.55, xn(k) + 0.2, 2.4, 4.55, 0.2)];
}

// Rows of vertical holes. rows = [[y, diameter, count], ...]
function holeRows(xa, xb, z0, z1, rows)
{
    var out = [];
    for (var row in rows)
        for (var i = 0; i < row[2]; i += 1)
        {
            const x = xa + (xb - xa) * (i + 0.5) / row[2];
            out = append(out, cy(x, row[0], z0 - 0.05, x, row[0], z1 + 0.05, row[1] / 2));
        }
    return out;
}

// Half-lap (egg-crate) cuts where a long divider (y = yd) crosses a cross plate (x = xc)
function lapLong(xc, yd, zm, ztop) { return bx(xc - h, yd - 0.05, zm, xc + h, yd + T + 0.05, ztop + 0.1); }
function lapCross(xc, yd, zbot, zm) { return bx(xc - h - 0.05, yd, zbot - 0.1, xc + h + 0.05, yd + T, zm); }

// =====================================================================
//  BASE ITERATIONS
// =====================================================================
function baseSpecs(v)
{
    var wallCuts = [];
    var botCuts = [];
    var shortCuts = [];
    for (var k = 0; k < 10; k += 1)
    {
        if (v == 2) // dado tracks on the inside faces of the long walls
        {
            wallCuts = append(wallCuts, bx(xn(k) - h, T / 2, T, xn(k) + h, T, H + 0.1));
            wallCuts = append(wallCuts, bx(xn(k) - h, W - T, T, xn(k) + h, W - T / 2, H + 0.1));
        }
        if (v == 3) // peg grid in the floor
            for (var yy in [1.0, 2.0, 3.0])
                botCuts = append(botCuts, bx(xn(k) - h, yy - h, -0.1, xn(k) + h, yy + h, T + 0.1));
        if (v >= 4) // notch rail + floor keys
        {
            wallCuts = append(wallCuts, bx(xn(k) - h, -0.1, H - EAR, xn(k) + h, W + 0.1, H + 0.1));
            botCuts = append(botCuts, bx(xn(k) - h, 1.0, -0.1, xn(k) + h, 3.0, T + 0.1));
        }
    }
    if (v == 5) // carry hand-holds in the short walls
        shortCuts = [bx(-0.1, 1.35, H - 1.25, L + 0.1, 2.65, H - 0.65),
                     cy(-0.1, 1.35, H - 0.95, L + 0.1, 1.35, H - 0.95, 0.3),
                     cy(-0.1, 2.65, H - 0.95, L + 0.1, 2.65, H - 0.95, 0.3)];
    if (v == 6) // tape-stud slot in both short walls
        shortCuts = [bx(-0.1, 1.875, H - 1.6 - 0.45, L + 0.1, 2.125, H - 1.6 + 0.45)];
    const n = "B" ~ v;
    return [sp(n ~ " Bottom", [bx(0, 0, 0, L, W, T)], botCuts, WOOD),
            sp(n ~ " Long side front", [bx(0, 0, T, L, T, H)], wallCuts, WOOD),
            sp(n ~ " Long side back", [bx(0, W - T, T, L, W, H)], wallCuts, WOOD),
            sp(n ~ " Short side left", [bx(0, T, T, T, W - T, H)], shortCuts, WOOD2),
            sp(n ~ " Short side right", [bx(L - T, T, T, L, W - T, H)], shortCuts, WOOD2)];
}

// =====================================================================
//  STICKY NOTE MODS  (3 x 3 in. pad, ~0.6 in. thick)
// =====================================================================
function S1(k0) // Floor bin - stores a stack of pads
{
    const k1 = k0 + 4;
    const f = shelf("S1 Bin floor", k0, k1, T, W - T, 2.0, undefined, [], CS);
    return [f.spec,
            endP("S1 End A", k0, T, cat(f.tabs, scoopX(k0, 2.0, 0.6, 3.0)), CS),
            endP("S1 End B", k1, T, cat(f.tabs, scoopX(k1, 2.0, 0.6, 3.0)), CS)];
}

function S2(k0) // Flush writing deck - pad sits level with the rim (BEST)
{
    const k1 = k0 + 4;
    const zd = H - 0.6 - T;
    const f = shelf("S2 Writing deck", k0, k1, T, W - T, zd, [[0.6, 1.2], [2.8, 3.4]], [], CS);
    return [f.spec,
            endP("S2 Hanger A", k0, H - 1.25, cat(f.tabs, scoopX(k0, 2.0, 0.5, zd + T)), CS),
            endP("S2 Hanger B", k1, H - 1.25, cat(f.tabs, scoopX(k1, 2.0, 0.5, zd + T)), CS)];
}

function S3(k0) // Tilted dispenser deck
{
    const k1 = k0 + 4;
    const o = [0, 2.05, 3.4];
    return [withRot(sp("S3 Tilted deck", [bx(xn(k0) + h, 0.55, 3.4, xn(k1) - h, 3.55, 3.65)], [], CS), o, 20),
            withRot(sp("S3 Front lip", [bx(xn(k0) + h, 0.55, 3.65, xn(k1) - h, 0.8, 4.05)], [], CS), o, 20),
            endP("S3 Hanger A", k0, 2.6, scoopX(k0, 2.0, 0.5, 4.0), CS),
            endP("S3 Hanger B", k1, 2.6, scoopX(k1, 2.0, 0.5, 4.0), CS)];
}

function S4(k0) // Vertical pocket - pad stands on edge
{
    const k1 = k0 + 4;
    const dv = divX("S4 Pocket divider", k0, k1, 1.15, T, H - 0.25, [], CS);
    const rs = shelf("S4 Pad riser", k0, k1, T, 1.15, 1.75, [[0.45, 0.95]], [], CS);
    const tabs = cat(dv.tabs, rs.tabs);
    return [dv.spec, rs.spec, endP("S4 End A", k0, T, tabs, CS), endP("S4 End B", k1, T, tabs, CS)];
}

function S5(k0) // Duo deck - 3x3 pad + page flags (6 units wide)
{
    const km = k0 + 4;
    const k1 = k0 + 6;
    const a = shelf("S5 Deck 3x3", k0, km, T, W - T, H - 0.6 - T, [[0.6, 1.2], [2.8, 3.4]], [], CS);
    const b = shelf("S5 Deck flags", km, k1, T, W - T, H - 0.4 - T, [[1.25, 1.5], [2.5, 2.75]], [], CS);
    const tabs = cat(a.tabs, b.tabs);
    return [a.spec, b.spec,
            endP("S5 Hanger A", k0, H - 1.25, cat(tabs, scoopX(k0, 2.0, 0.5, H - 0.6)), CS),
            endP("S5 Middle", km, H - 1.25, tabs, CS),
            endP("S5 Hanger B", k1, H - 1.25, cat(tabs, scoopX(k1, 2.0, 0.5, H - 0.4)), CS)];
}

// =====================================================================
//  PEN / PENCIL / MARKER MODS
// =====================================================================
const P_ROWS = [[0.85, 0.72, 3], [1.75, 0.48, 4], [2.6, 0.48, 4], [3.3, 0.72, 3]];

function P1(k0) // Single hole deck
{
    const k1 = k0 + 3;
    const xa = xn(k0) + h + 0.12;
    const xb = xn(k1) - h - 0.12;
    const d = shelf("P1 Hole deck", k0, k1, T, W - T, H - 0.5, undefined, holeRows(xa, xb, H - 0.5, H - 0.25, P_ROWS), CP);
    return [d.spec, endP("P1 Hanger A", k0, H - 1.0, d.tabs, CP), endP("P1 Hanger B", k1, H - 1.0, d.tabs, CP)];
}

function P2(k0) // Egg-crate grid
{
    const k1 = k0 + 3;
    const xc = (xn(k0) + xn(k1)) / 2;
    const yd = 1.875;
    const zt = H - 0.5;
    const zm = (T + zt) / 2;
    const dv = divX("P2 Long divider", k0, k1, yd, T, zt, [lapLong(xc, yd, zm, zt)], CP);
    const cr = crossY("P2 Cross divider", xc, T, W - T, T, zt, undefined, undefined, [lapCross(xc, yd, T, zm)], CP);
    return [dv.spec, cr.spec, endP("P2 End A", k0, T, dv.tabs, CP), endP("P2 End B", k1, T, dv.tabs, CP)];
}

function P3(k0) // Tilted hole deck
{
    const k1 = k0 + 3;
    const xa = xn(k0) + h + 0.12;
    const xb = xn(k1) - h - 0.12;
    const rows = [[0.95, 0.72, 3], [1.8, 0.48, 4], [2.6, 0.48, 4], [3.2, 0.62, 3]];
    return [withRot(sp("P3 Tilted deck", [bx(xn(k0) + h, T + 0.1, 4.25, xn(k1) - h, W - T - 0.1, 4.5)],
                       holeRows(xa, xb, 4.25, 4.5, rows), CP), [0, 2.0, 4.25], 15),
            endP("P3 Hanger A", k0, 3.4, [], CP), endP("P3 Hanger B", k1, 3.4, [], CP)];
}

function P4(k0) // Stepped - short items sit on a raised floor
{
    const k1 = k0 + 3;
    const xa = xn(k0) + h + 0.12;
    const xb = xn(k1) - h - 0.12;
    const d = shelf("P4 Hole deck", k0, k1, T, W - T, H - 0.5, undefined, holeRows(xa, xb, H - 0.5, H - 0.25, P_ROWS), CP);
    const f = shelf("P4 Short-item floor", k0, k1, T, 2.15, 2.0, [[0.6, 1.6]], [], CP);
    const tabs = cat(d.tabs, f.tabs);
    return [d.spec, f.spec, endP("P4 Hanger A", k0, 1.75, tabs, CP), endP("P4 Hanger B", k1, 1.75, tabs, CP)];
}

function P5(k0) // Two-tier guide - everything stands straight (BEST)
{
    const k1 = k0 + 3;
    const xa = xn(k0) + h + 0.12;
    const xb = xn(k1) - h - 0.12;
    const top = shelf("P5 Top deck", k0, k1, T, W - T, H - 0.5, undefined, holeRows(xa, xb, H - 0.5, H - 0.25, P_ROWS), CP);
    const low = shelf("P5 Guide deck", k0, k1, T, W - T, 1.75, undefined, holeRows(xa, xb, 1.75, 2.0, [[2.6, 0.48, 4]]), CP);
    const tabs = cat(top.tabs, low.tabs);
    return [top.spec, low.spec, endP("P5 End A", k0, T, tabs, CP), endP("P5 End B", k1, T, tabs, CP)];
}

// =====================================================================
//  SMALL-PARTS TRAY MODS (clips, erasers, tacks, sharpener)
// =====================================================================
function trayCore(pre, k0, k1, zf, floorCuts, col)
{
    const fl = shelf(pre ~ " Tray floor", k0, k1, T, W - T, zf, undefined, floorCuts, col);
    const s1 = divX(pre ~ " Side front", k0, k1, T, zf + T, zf + T + 0.6, [], col);
    const s2 = divX(pre ~ " Side back", k0, k1, W - 2 * T, zf + T, zf + T + 0.6, [], col);
    return { "specs" : [fl.spec, s1.spec, s2.spec], "tabs" : cat(fl.tabs, cat(s1.tabs, s2.tabs)) };
}

function T1(k0) // Open lift-out tray
{
    const k1 = k0 + 4;
    const c = trayCore("T1", k0, k1, 3.75, [], CT);
    return cat(c.specs, [endP("T1 Hanger A", k0, 3.5, cat(c.tabs, liftHole(k0)), CT),
                                 endP("T1 Hanger B", k1, 3.5, cat(c.tabs, liftHole(k1)), CT)]);
}

function T2(k0) // 3-bay lift-out tray
{
    const k1 = k0 + 4;
    const a = crossY("T2 Bay divider 1", 1.75 + (k0 * 1.0), 0.5, 3.5, 4.0, 4.6, 3.75, undefined, [], CT);
    const b = crossY("T2 Bay divider 2", 3.0 + (k0 * 1.0), 0.5, 3.5, 4.0, 4.6, 3.75, undefined, [], CT);
    const c = trayCore("T2", k0, k1, 3.75, cat(a.tabs, b.tabs), CT);
    return cat(c.specs, [a.spec, b.spec,
                                 endP("T2 Hanger A", k0, 3.5, cat(c.tabs, liftHole(k0)), CT),
                                 endP("T2 Hanger B", k1, 3.5, cat(c.tabs, liftHole(k1)), CT)]);
}

function T3(k0) // 2x2 grid tray with centre carry handle (BEST)
{
    const k1 = k0 + 4;
    const xc = (xn(k0) + xn(k1)) / 2;
    const yd = 1.875;
    const zm = 4.3;
    const cr = crossY("T3 Cross divider", xc, 0.5, 3.5, 4.0, 4.6, 3.75, [[0.8, 1.6], [2.4, 3.2]], [lapCross(xc, yd, 4.0, zm)], CT);
    const hd = divX("T3 Handle divider", k0, k1, yd, 4.0, 4.95, [lapLong(xc, yd, zm, 4.95)], CT);
    const c = trayCore("T3", k0, k1, 3.75, cr.tabs, CT);
    const tabs = cat(c.tabs, hd.tabs);
    return cat(c.specs, [cr.spec, hd.spec,
                                 endP("T3 Hanger A", k0, 3.5, tabs, CT),
                                 endP("T3 Hanger B", k1, 3.5, tabs, CT)]);
}

function T4(k0) // Deep lift-out bin (tape, glue, chargers)
{
    const k1 = k0 + 4;
    const xc = (xn(k0) + xn(k1)) / 2;
    const cr = crossY("T4 Cross divider", xc, 0.5, 3.5, 1.25, H - 0.5, 1.0, undefined, [], CT);
    const fl = shelf("T4 Bin floor", k0, k1, T, W - T, 1.0, undefined, cr.tabs, CT);
    const s1 = divX("T4 Side front", k0, k1, T, 1.25, H - 0.25, [], CT);
    const s2 = divX("T4 Side back", k0, k1, W - 2 * T, 1.25, H - 0.25, [], CT);
    const tabs = cat(fl.tabs, cat(s1.tabs, s2.tabs));
    return [fl.spec, s1.spec, s2.spec, cr.spec,
            endP("T4 End A", k0, T, tabs, CT), endP("T4 End B", k1, T, tabs, CT)];
}

function T5(k0) // Double decker
{
    const k1 = k0 + 4;
    const up = trayCore("T5 Upper", k0, k1, 3.75, [], CT);
    const lo = shelf("T5 Lower floor", k0, k1, T, W - T, 2.0, undefined, [], CT);
    const lb = divX("T5 Lower back", k0, k1, W - 2 * T, 2.25, 2.85, [], CT);
    const tabs = cat(up.tabs, cat(lo.tabs, lb.tabs));
    return cat(up.specs, [lo.spec, lb.spec,
                                  endP("T5 Hanger A", k0, 1.75, tabs, CT),
                                  endP("T5 Hanger B", k1, 1.75, tabs, CT)]);
}

// =====================================================================
//  PHONE / DEVICE MODS
// =====================================================================
function D1(k0) // Straight slot
{
    const k1 = k0 + 4;
    const f = divX("D1 Slot front", k0, k1, 1.35, T, H, [], CD);
    const b = divX("D1 Slot back", k0, k1, 2.15, T, H, [], CD);
    const fl = shelf("D1 Slot floor", k0, k1, 1.6, 2.15, 2.25, [[1.7, 2.05]], [], CD);
    const tabs = cat(f.tabs, cat(b.tabs, fl.tabs));
    return [f.spec, b.spec, fl.spec, endP("D1 End A", k0, T, tabs, CD), endP("D1 End B", k1, T, tabs, CD)];
}

function tiltSlot(pre, k0, k1, cable)
{
    const o = [0, 1.9, 4.8];
    const xa = xn(k0) + h;
    const xb = xn(k1) - h;
    const xm = (xa + xb) / 2;
    var out = [withRot(sp(pre ~ " Slot front", [bx(xa, 1.375, 1.5, xb, 1.625, 4.8)], [], CD), o, -15),
               withRot(sp(pre ~ " Slot back", [bx(xa, 2.175, 1.0, xb, 2.425, 4.8)],
                          cable ? [bx(xm - 0.3, 2.1, 0.9, xm + 0.3, 2.5, 1.75)] : [], CD), o, -15)];
    if (cable)
        out = cat(out, [withRot(sp(pre ~ " Slot floor L", [bx(xa, 1.625, 1.5, xm - 0.3, 2.175, 1.75)], [], CD), o, -15),
                                withRot(sp(pre ~ " Slot floor R", [bx(xm + 0.3, 1.625, 1.5, xb, 2.175, 1.75)], [], CD), o, -15)]);
    else
        out = append(out, withRot(sp(pre ~ " Slot floor", [bx(xa, 1.625, 1.5, xb, 2.175, 1.75)], [], CD), o, -15));
    return out;
}

function D2(k0) // 15 deg tilted slot
{
    const k1 = k0 + 4;
    return cat(tiltSlot("D2", k0, k1, false), [endP("D2 End A", k0, T, [], CD), endP("D2 End B", k1, T, [], CD)]);
}

function D3(k0) // Tilted slot + charging-cable pass-through (BEST)
{
    const k1 = k0 + 4;
    return cat(tiltSlot("D3", k0, k1, true), [endP("D3 End A", k0, T, [], CD), endP("D3 End B", k1, T, [], CD)]);
}

function D4(k0) // Wide tablet / book groove (8 units)
{
    const k1 = k0 + 8;
    const f = divX("D4 Groove front", k0, k1, 1.3, T, H, [], CD);
    const b = divX("D4 Groove back", k0, k1, 2.15, T, H, [], CD);
    const fl = shelf("D4 Groove floor", k0, k1, 1.55, 2.15, 2.75, [[1.65, 2.05]], [], CD);
    const tabs = cat(f.tabs, cat(b.tabs, fl.tabs));
    return [f.spec, b.spec, fl.spec, endP("D4 End A", k0, T, tabs, CD), endP("D4 End B", k1, T, tabs, CD)];
}

function D5(k0) // Twin slot - phone + calculator
{
    const k1 = k0 + 4;
    const a = divX("D5 Divider 1", k0, k1, 0.85, T, H, [], CD);
    const b = divX("D5 Divider 2", k0, k1, 1.6, T, H, [], CD);
    const c = divX("D5 Divider 3", k0, k1, 2.35, T, H, [], CD);
    const f1 = shelf("D5 Front slot floor", k0, k1, 1.1, 1.6, 2.75, [[1.2, 1.5]], [], CD);
    const f2 = shelf("D5 Back slot floor", k0, k1, 1.85, 2.35, 2.0, [[1.95, 2.25]], [], CD);
    const tabs = cat(cat(a.tabs, b.tabs), cat(c.tabs, cat(f1.tabs, f2.tabs)));
    return [a.spec, b.spec, c.spec, f1.spec, f2.spec, endP("D5 End A", k0, T, tabs, CD), endP("D5 End B", k1, T, tabs, CD)];
}

// =====================================================================
//  INDEX CARD / NOTEPAD MODS (3 x 5 in. cards)
// =====================================================================
function C1(k0) // Upright card file
{
    const k1 = k0 + 6;
    const f = shelf("C1 Card floor", k0, k1, T, W - T, 2.5, undefined, [], CC);
    return [f.spec, endP("C1 End A", k0, T, f.tabs, CC), endP("C1 End B", k1, T, f.tabs, CC)];
}

function C2(k0) // Tilted card file
{
    const k1 = k0 + 6;
    return [withRot(sp("C2 Tilted floor", [bx(xn(k0) + h, 0.4, 2.3, xn(k1) - h, 3.6, 2.55)], [], CC), [0, 2.0, 2.3], -10),
            endP("C2 End A", k0, T, [], CC), endP("C2 End B", k1, T, [], CC)];
}

function C3(k0) // Flush notepad deck (3x5 pad)
{
    const k1 = k0 + 6;
    const zd = H - 0.5 - T;
    const f = shelf("C3 Notepad deck", k0, k1, T, W - T, zd, [[0.6, 1.2], [2.8, 3.4]], [], CC);
    return [f.spec,
            endP("C3 Hanger A", k0, H - 1.25, cat(f.tabs, scoopX(k0, 2.0, 0.5, zd + T)), CC),
            endP("C3 Hanger B", k1, H - 1.25, cat(f.tabs, scoopX(k1, 2.0, 0.5, zd + T)), CC)];
}

function C4(k0) // Card sorter with removable index dividers (BEST)
{
    const k1 = k0 + 6;
    const xa = xn(k0) + h + 0.05;
    const xb = xn(k1) - h - 0.05;
    var dividers = [];
    var dtabs = [];
    var i = 1;
    for (var yy in [1.4, 2.6])
    {
        const tabs = [bx(xa + 0.8, yy, 2.5, xa + 1.6, yy + T, 2.75), bx(xb - 1.6, yy, 2.5, xb - 0.8, yy + T, 2.75)];
        dividers = append(dividers, sp("C4 Index divider " ~ i, cat([bx(xa, yy, 2.75, xb, yy + T, H - 0.1)], tabs), [], CC));
        dtabs = cat(dtabs, tabs);
        i += 1;
    }
    const f = shelf("C4 Card floor", k0, k1, T, W - T, 2.5, undefined, dtabs, CC);
    return cat(dividers, [f.spec,
            endP("C4 End A", k0, T, cat(f.tabs, scoopX(k0, 2.0, 0.6, 3.75)), CC),
            endP("C4 End B", k1, T, cat(f.tabs, scoopX(k1, 2.0, 0.6, 3.75)), CC)]);
}

function C5(k0) // Card file + pen strip
{
    const k1 = k0 + 6;
    const xa = xn(k0) + h + 0.12;
    const xb = xn(k1) - h - 0.12;
    const dv = divX("C5 Divider", k0, k1, 1.25, T, H - 0.25, [], CC);
    const pd = shelf("C5 Pen strip", k0, k1, T, 1.25, H - 0.5, [[0.45, 1.05]], holeRows(xa, xb, H - 0.5, H - 0.25, [[0.75, 0.5, 7]]), CC);
    const cf = shelf("C5 Card floor", k0, k1, 1.5, W - T, 2.5, [[1.9, 2.5], [3.0, 3.5]], [], CC);
    const tabs = cat(dv.tabs, cat(pd.tabs, cf.tabs));
    return [dv.spec, pd.spec, cf.spec, endP("C5 End A", k0, T, tabs, CC), endP("C5 End B", k1, T, tabs, CC)];
}

// =====================================================================
//  TOOLS & TAPE MODS (ruler, scissors, tape, glue stick)
// =====================================================================
function L1(k0) // Ruler channel
{
    const k1 = k0 + 4;
    const dv = divX("L1 Channel wall", k0, k1, 0.65, T, H - 0.25, [], CL);
    return [dv.spec, endP("L1 End A", k0, T, dv.tabs, CL), endP("L1 End B", k1, T, dv.tabs, CL)];
}

function L2(k0) // Scissor sheath
{
    const k1 = k0 + 4;
    const a = divX("L2 Sheath wall 1", k0, k1, 1.25, T, H - 0.25, [], CL);
    const b = divX("L2 Sheath wall 2", k0, k1, 2.0, T, H - 0.25, [], CL);
    const f = shelf("L2 Sheath floor", k0, k1, 1.5, 2.0, 1.0, [[1.6, 1.9]], [], CL);
    const tabs = cat(a.tabs, cat(b.tabs, f.tabs));
    return [a.spec, b.spec, f.spec, endP("L2 End A", k0, T, tabs, CL), endP("L2 End B", k1, T, tabs, CL)];
}

function L3(k0) // Tape spindle
{
    const k1 = k0 + 4;
    var cr = [];
    for (var k in [k0, k1])
        cr = cat(cr, [cy(xn(k) - 0.2, 2.0, 3.4, xn(k) + 0.2, 2.0, 3.4, 0.45),
                              bx(xn(k) - 0.2, 1.55, 3.4, xn(k) + 0.2, 2.45, H + 0.1)]);
    return [sp("L3 Spindle (3-4 to 1 in dowel)", [cy(xn(k0) - h, 2.0, 3.4, xn(k1) + h, 2.0, 3.4, 0.45)], [], WOOD2),
            endP("L3 Cradle A", k0, 2.25, cr, CL), endP("L3 Cradle B", k1, 2.25, cr, CL)];
}

function L4(k0) // Glue stick cups
{
    const k1 = k0 + 4;
    const xa = xn(k0) + h + 0.15;
    const xb = xn(k1) - h - 0.15;
    const d = shelf("L4 Cup deck", k0, k1, T, W - T, H - 0.5, undefined, holeRows(xa, xb, H - 0.5, H - 0.25, [[1.15, 1.0, 2], [2.85, 1.0, 2]]), CL);
    const f = shelf("L4 Cup floor", k0, k1, T, W - T, 1.5, undefined, [], CL);
    const tabs = cat(d.tabs, f.tabs);
    return [d.spec, f.spec, endP("L4 Hanger A", k0, 1.25, tabs, CL), endP("L4 Hanger B", k1, 1.25, tabs, CL)];
}

function L5(k0) // Tool combo: ruler channel + scissor sheath + open bin (BEST)
{
    const k1 = k0 + 4;
    const r = divX("L5 Ruler wall", k0, k1, 0.65, T, H - 0.25, [], CL);
    const a = divX("L5 Sheath wall 1", k0, k1, 1.25, T, H - 0.25, [], CL);
    const b = divX("L5 Sheath wall 2", k0, k1, 2.0, T, H - 0.25, [], CL);
    const f = shelf("L5 Sheath floor", k0, k1, 1.5, 2.0, 1.0, [[1.6, 1.9]], [], CL);
    const tabs = cat(cat(r.tabs, a.tabs), cat(b.tabs, f.tabs));
    return [r.spec, a.spec, b.spec, f.spec, endP("L5 End A", k0, T, tabs, CL), endP("L5 End B", k1, T, tabs, CL)];
}

// =====================================================================
//  V3 - LIFT-OUT SECTIONS (pens/pencils/markers, ~75% of the box)
//  Sections stand on the floor and key into the floor slots. They have NO
//  ears and stop 1 in. below the rim, so every wall notch stays free for
//  clip-on mods. Each section has its own floor + sides, so it lifts out
//  WITH everything in it and drops back in.
// =====================================================================
const KTOP = H - 1.0;   // top of section walls
const YD = 1.875;       // handle divider position

function secEnd(name, k, cuts, col)
{
    return sp(name, [bx(xn(k) - h, T, T, xn(k) + h, W - T, KTOP), bx(xn(k) - h, 1.0, 0, xn(k) + h, 1.75, T)], cuts, col);
}

function handleHole(xm)
{
    return [bx(xm - 0.5, YD - 0.1, H - 0.65, xm + 0.5, YD + T + 0.1, H - 0.2),
            cy(xm - 0.5, YD - 0.1, H - 0.425, xm - 0.5, YD + T + 0.1, H - 0.425, 0.225),
            cy(xm + 0.5, YD - 0.1, H - 0.425, xm + 0.5, YD + T + 0.1, H - 0.425, 0.225)];
}

// mode: "open", "handle", "grid", "deck", "step"
function section(pre, k0, span, mode, col)
{
    const k1 = k0 + span;
    const xa = xn(k0) + h;
    const xb = xn(k1) - h;
    const xm = (xa + xb) / 2;
    const zm = (2 * T + KTOP) / 2;
    var specs = [];
    var endTabs = [];
    var floorCuts = [];
    const sideTop = mode == "deck" ? KTOP - T : KTOP;
    const s1 = divX(pre ~ " Side front", k0, k1, T, 2 * T, sideTop, [], col);
    const s2 = divX(pre ~ " Side back", k0, k1, W - 2 * T, 2 * T, sideTop, [], col);
    specs = cat(specs, [s1.spec, s2.spec]);
    endTabs = cat(endTabs, cat(s1.tabs, s2.tabs));
    if (mode == "handle" || mode == "grid" || mode == "step")
    {
        var hc = handleHole(xm);
        var crossXs = [];
        if (mode == "grid")
            crossXs = [xa + (xb - xa) / 3, xa + 2 * (xb - xa) / 3];
        for (var xc in crossXs)
        {
            hc = append(hc, bx(xc - h, YD - 0.05, 2 * T - 0.1, xc + h, YD + T + 0.05, zm));
            const cr = crossY(pre ~ " Cross divider", xc, 2 * T, W - 2 * T, 2 * T, KTOP, T, [[0.8, 1.6], [2.4, 3.2]],
                              [bx(xc - h - 0.05, YD, zm, xc + h + 0.05, YD + T, KTOP + 0.1)], col);
            specs = append(specs, cr.spec);
            floorCuts = cat(floorCuts, cr.tabs);
        }
        const hd = divXt(pre ~ " Handle divider", k0, k1, YD, 2 * T, H, [[0.9, 1.9], [2.6, 3.6]], hc, col);
        specs = append(specs, hd.spec);
        endTabs = cat(endTabs, hd.tabs);
    }
    if (mode == "step") // raised floor in front so short markers stand as tall as pencils
    {
        const rf = shelf(pre ~ " Raised marker floor", k0, k1, 2 * T, YD, 2.0, [[0.8, 1.5]], [], col);
        specs = append(specs, rf.spec);
        endTabs = cat(endTabs, rf.tabs);
    }
    if (mode == "deck")
    {
        const dk = shelf(pre ~ " Hole deck", k0, k1, T, W - T, KTOP - T, [[0.6, 1.4], [2.6, 3.4]],
                         holeRows(xa + 0.12, xb - 0.12, KTOP - T, KTOP, [[0.95, 0.7, 4], [1.8, 0.48, 5], [2.5, 0.48, 5], [3.1, 0.6, 4]]), col);
        specs = append(specs, dk.spec);
        endTabs = cat(endTabs, dk.tabs);
    }
    const fl = shelf(pre ~ " Floor", k0, k1, T, W - T, T, [[0.6, 1.4], [2.6, 3.4]], floorCuts, col);
    specs = append(specs, fl.spec);
    endTabs = cat(endTabs, fl.tabs);
    return cat(specs, [secEnd(pre ~ " End A", k0, endTabs, col), secEnd(pre ~ " End B", k1, endTabs, col)]);
}

const CK = [0.30, 0.55, 0.90];
const CK2 = [0.85, 0.40, 0.40];
function K1(k0) { return section("K1", k0, 4, "open", CK); }
function K2(k0) { return section("K2", k0, 3, "handle", CK2); }   // pencil section (pick)
function K3(k0) { return section("K3", k0, 4, "grid", CK); }      // marker section (pick)
function K4(k0) { return section("K4", k0, 4, "deck", CK); }
function K5(k0) { return section("K5", k0, 4, "step", CK); }

// =====================================================================
//  V3 - CLIP-ON MODS: brackets hook through a wall notch (flush with the
//  5.00 in. top) and hang the mod on the OUTSIDE of the box.
//  Built on the front wall; mirror() puts one on the back wall.
// =====================================================================
const CSC = [0.98, 0.80, 0.25];
const CTC = [0.50, 0.78, 0.52];

function clipB(name, k, D, zb, cuts, col)
{
    return sp(name, [bx(xn(k) - h, -D, zb, xn(k) + h, 0, H),
                     bx(xn(k) - h, 0, H - EAR, xn(k) + h, T, H),
                     bx(xn(k) - h, T, H - 0.85, xn(k) + h, 2 * T, H)], cuts, col);
}

function CS1(k0) // flush writing deck hanging outside (pick)
{
    const k1 = k0 + 4;
    const zd = H - 0.85;
    const dk = shelf("CS1 Deck", k0, k1, -3.25, 0, zd, [[-2.7, -2.2], [-1.0, -0.5]], [], CSC);
    const lp = divX("CS1 Front lip", k0, k1, -3.5, zd, H - 0.3, [], CSC);
    const tabs = cat(dk.tabs, lp.tabs);
    return [dk.spec, lp.spec,
            clipB("CS1 Clip A", k0, 3.5, H - 1.25, cat(tabs, scoopX(k0, -1.6, 0.5, H - 0.6)), CSC),
            clipB("CS1 Clip B", k1, 3.5, H - 1.25, cat(tabs, scoopX(k1, -1.6, 0.5, H - 0.6)), CSC)];
}

function CS2(k0) // tilted deck
{
    const k1 = k0 + 4;
    const o = [0, -1.75, H - 1.5];
    return [withRot(sp("CS2 Tilted deck", [bx(xn(k0) + h, -3.25, H - 1.5, xn(k1) - h, -0.25, H - 1.25)], [], CSC), o, 15),
            withRot(sp("CS2 Front lip", [bx(xn(k0) + h, -3.25, H - 1.25, xn(k1) - h, -3.0, H - 0.85)], [], CSC), o, 15),
            clipB("CS2 Clip A", k0, 3.5, 2.8, [], CSC), clipB("CS2 Clip B", k1, 3.5, 2.8, [], CSC)];
}

function CS3(k0) // slim vertical pocket - only 1 in. overhang
{
    const k1 = k0 + 4;
    const fl = shelf("CS3 Pocket floor", k0, k1, -0.75, 0, 1.75, [[-0.6, -0.15]], [], CSC);
    const fw = divX("CS3 Pocket front", k0, k1, -1.0, 1.75, 3.0, [], CSC);
    const tabs = cat(fl.tabs, fw.tabs);
    return [fl.spec, fw.spec, clipB("CS3 Clip A", k0, 1.0, 1.5, tabs, CSC), clipB("CS3 Clip B", k1, 1.0, 1.5, tabs, CSC)];
}

function CS4(k0) // double deck (two pads, 8 units)
{
    const km = k0 + 4;
    const k1 = k0 + 8;
    const zd = H - 0.85;
    const a = shelf("CS4 Deck 1", k0, km, -3.25, 0, zd, [[-2.7, -2.2], [-1.0, -0.5]], [], CSC);
    const b = shelf("CS4 Deck 2", km, k1, -3.25, 0, zd, [[-3.1, -2.8], [-0.4, -0.15]], [], CSC);
    const la = divXt("CS4 Lip 1", k0, km, -3.5, zd, H - 0.3, [[zd + 0.05, zd + 0.25]], [], CSC);
    const lb = divXt("CS4 Lip 2", km, k1, -3.5, zd, H - 0.3, [[zd + 0.3, zd + 0.5]], [], CSC);
    const tabs = cat(cat(a.tabs, b.tabs), cat(la.tabs, lb.tabs));
    return [a.spec, b.spec, la.spec, lb.spec,
            clipB("CS4 Clip A", k0, 3.5, H - 1.25, cat(tabs, scoopX(k0, -1.6, 0.5, H - 0.6)), CSC),
            clipB("CS4 Clip middle", km, 3.5, H - 1.25, tabs, CSC),
            clipB("CS4 Clip B", k1, 3.5, H - 1.25, cat(tabs, scoopX(k1, -1.6, 0.5, H - 0.6)), CSC)];
}

function CS5(k0) // deck + pen ledge in front
{
    const k1 = k0 + 4;
    const zd = H - 0.85;
    const dk = shelf("CS5 Deck", k0, k1, -3.25, 0, zd, [[-2.7, -2.2], [-1.0, -0.5]], [], CSC);
    const lp = divX("CS5 Deck lip", k0, k1, -3.5, zd, H - 0.3, [], CSC);
    const pl = shelf("CS5 Pen ledge", k0, k1, -4.25, -3.5, zd, [[-4.0, -3.75]], [], CSC);
    const pf = divX("CS5 Ledge lip", k0, k1, -4.5, zd, H - 0.4, [], CSC);
    const tabs = cat(cat(dk.tabs, lp.tabs), cat(pl.tabs, pf.tabs));
    return [dk.spec, lp.spec, pl.spec, pf.spec,
            clipB("CS5 Clip A", k0, 4.5, H - 1.25, cat(tabs, scoopX(k0, -1.6, 0.5, H - 0.6)), CSC),
            clipB("CS5 Clip B", k1, 4.5, H - 1.25, cat(tabs, scoopX(k1, -1.6, 0.5, H - 0.6)), CSC)];
}

function clipTray(pre, k0, span, D, depth, ncross)
{
    const k1 = k0 + span;
    const xa = xn(k0) + h;
    const xb = xn(k1) - h;
    const zf = H - 0.25 - depth - T;   // floor bottom
    var crossTabs = [];
    var specs = [];
    for (var i = 1; i <= ncross; i += 1)
    {
        const xc = xa + (xb - xa) * i / (ncross + 1);
        const cr = crossY(pre ~ " Divider " ~ i, xc, -D + T, -T, zf + T, H - 0.25, zf, undefined, [], CTC);
        specs = append(specs, cr.spec);
        crossTabs = cat(crossTabs, cr.tabs);
    }
    const fl = shelf(pre ~ " Floor", k0, k1, -D, 0, zf, undefined, crossTabs, CTC);
    const fw = divX(pre ~ " Front wall", k0, k1, -D, zf + T, H - 0.25, [], CTC);
    const bw = divX(pre ~ " Back wall", k0, k1, -T, zf + T, H - 0.25, [], CTC);
    const tabs = cat(fl.tabs, cat(fw.tabs, bw.tabs));
    specs = cat(specs, [fl.spec, fw.spec, bw.spec]);
    var brackets = [clipB(pre ~ " Clip A", k0, D, zf - T, tabs, CTC), clipB(pre ~ " Clip B", k1, D, zf - T, tabs, CTC)];
    return cat(specs, brackets);
}

function CT1(k0) { return clipTray("CT1", k0, 4, 1.75, 1.0, 0); }
function CT2(k0) { return clipTray("CT2", k0, 4, 2.0, 1.25, 1); }  // pick
function CT3(k0) { return clipTray("CT3", k0, 4, 2.0, 2.5, 0); }
function CT4(k0) { return clipTray("CT4", k0, 8, 1.75, 1.0, 3); }

function CT5(k0) // phone ledge on the outside wall
{
    const k1 = k0 + 4;
    const le = shelf("CT5 Ledge", k0, k1, -1.25, 0, 1.75, [[-1.0, -0.3]], [], CTC);
    const lp = divX("CT5 Ledge lip", k0, k1, -1.5, 1.75, 2.5, [], CTC);
    const tabs = cat(le.tabs, lp.tabs);
    return [le.spec, lp.spec, clipB("CT5 Clip A", k0, 1.5, 1.5, tabs, CTC), clipB("CT5 Clip B", k1, 1.5, 1.5, tabs, CTC)];
}

// =====================================================================
//  V3 - TAPE STUD (right short wall). Needs base B6 (0.25 x 0.9 slot in
//  each short wall, centre 1.6 in. below the top).
//  Fin stud slides through the slot from outside; a shoulder stops it
//  going in, a drop-in pin inside stops it pulling out. A keeper drops
//  into one of 3 notches to fit 1/2, 3/4 or 1 in. tape. Lift the pin
//  and the whole stud comes out.
// =====================================================================
const TZ = H - 1.6;       // slot centre height
const CTP = [0.92, 0.45, 0.62];
const CREF = [0.80, 0.86, 0.92];

function tapeRoll(name, x0, w)
{
    return sp(name, [cy(x0, 2.0, TZ - 0.05, x0 + w, 2.0, TZ - 0.05, 1.5)], [cy(x0 - 0.1, 2.0, TZ - 0.05, x0 + w + 0.1, 2.0, TZ - 0.05, 0.5)], CREF);
}

function keeper(name, p)
{
    return sp(name, [cy(p, 2.0, TZ, p + T, 2.0, TZ, 0.9)], [bx(p - 0.05, 1.875, TZ - 1.0, p + T + 0.05, 2.125, TZ + 0.25)], CTP);
}

function finStud(name, xEnd, detents, pin)
{
    var cuts = [];
    for (var p in detents)
        cuts = append(cuts, bx(p, 1.8, TZ + 0.25, p + T, 2.2, TZ + 0.6));
    if (pin)
        cuts = append(cuts, bx(L - 0.53, 1.8, TZ, L - 0.28, 2.2, TZ + 0.6));
    return sp(name, [bx(pin ? L - 0.55 : L - T, 1.875, TZ - 0.45, xEnd, 2.125, TZ + 0.45),
                     bx(L, 1.875, TZ - 0.7, L + T, 2.125, TZ + 0.7)], cuts, CTP);
}

function TP1() // plain fin peg (friction fit)
{
    return [finStud("TP1 Fin peg", L + 1.35, [], false), tapeRoll("TP1 REF tape roll (not cut)", L + T + 0.02, 0.75)];
}

function TP2() // locked, adjustable fin stud (pick)
{
    const pin = sp("TP2 Lock pin", [bx(L - 0.53, 1.55, TZ - 0.45, L - 0.28, 2.45, TZ + 0.6)],
                   [bx(L - 0.6, 1.875, TZ - 0.5, L - 0.2, 2.125, TZ)], CTP);
    const d = [L + 0.8, L + 1.05, L + 1.3];
    return [finStud("TP2 Fin stud", L + 1.65, d, true), pin, keeper("TP2 Keeper", L + 1.05),
            tapeRoll("TP2 REF tape roll (not cut)", L + T + 0.02, 0.75)];
}

function TP3() // twin-roll stud
{
    const pin = sp("TP3 Lock pin", [bx(L - 0.53, 1.55, TZ - 0.45, L - 0.28, 2.45, TZ + 0.6)],
                   [bx(L - 0.6, 1.875, TZ - 0.5, L - 0.2, 2.125, TZ)], CTP);
    return [finStud("TP3 Long fin stud", L + 2.7, [L + 1.05, L + 2.1], true), pin,
            keeper("TP3 Spacer keeper", L + 1.05), keeper("TP3 End keeper", L + 2.1),
            tapeRoll("TP3 REF roll 1", L + T + 0.02, 0.75), tapeRoll("TP3 REF roll 2", L + 1.32, 0.75)];
}


// =====================================================================
//  V4 - SECOND STORY: a drawer unit the box stacks ON TOP of.
//  Same 9.75 x 4 footprint, HS tall. Locator tabs on its top drop into the
//  back half of the box's floor slots (section keys use the front half), and
//  matching slots in its bottom let another drawer story stack underneath.
//  Drawer opens on the front long side; 3 bays (one fits 3x3 sticky pads).
// =====================================================================
const HS = 2.0;
const CDR = [0.62, 0.48, 0.34];
const CDW = [0.93, 0.82, 0.62];

function story(z0)
{
    const zt = z0 + HS;          // top of story (= bottom of the box above)
    var wallTabs = [];
    // short walls: tabs up and down
    for (var xw in [[0, T], [L - T, L]])
        for (var r in [[0.8, 1.6], [2.4, 3.2]])
        {
            wallTabs = append(wallTabs, bx(xw[0], r[0], zt - T, xw[1], r[1], zt));
            wallTabs = append(wallTabs, bx(xw[0], r[0], z0, xw[1], r[1], z0 + T));
        }
    var backTabs = [];
    for (var q in [[1.0, 2.5], [4.1, 5.6], [7.2, 8.7]])
    {
        backTabs = append(backTabs, bx(q[0], W - T, zt - T, q[1], W, zt));
        backTabs = append(backTabs, bx(q[0], W - T, z0, q[1], W, z0 + T));
    }
    const allTabs = cat(wallTabs, backTabs);
    // Locator tabs are separate small wood pieces glued through slots in the
    // story top (so every part can be cut flat from 1/4 in. board).
    var locTabParts = [];
    var topSlots = [];
    var locSlots = [];
    var ti = 1;
    for (var k in [1, 3, 6, 8])
    {
        locTabParts = append(locTabParts, sp("Locator tab " ~ ti, [bx(xn(k) - h, 2.25, zt - T, xn(k) + h, 3.0, zt + 0.2)], [], CDR));
        topSlots = append(topSlots, bx(xn(k) - h, 2.25, zt - T - 0.1, xn(k) + h, 3.0, zt + 0.1));
        locSlots = append(locSlots, bx(xn(k) - h, 2.25, z0 - 0.1, xn(k) + h, 3.0, z0 + T + 0.1));
        ti += 1;
    }
    var wl = [];
    var wr = [];
    for (var t in wallTabs) { if (t.b[0] < 1) wl = append(wl, t); else wr = append(wr, t); }
    const pull = cy(L / 2, -0.1, zt - T - 0.03, L / 2, T + 0.1, zt - T - 0.03, 0.55);
    const zf = z0 + T + 0.03;     // drawer bottom
    const zs = zt - T - 0.12;     // drawer side tops
    return cat(locTabParts, [sp("Story top (locator tabs)", [bx(0, 0, zt - T, L, W, zt)], cat(allTabs, topSlots), WOOD),
            sp("Story bottom", [bx(0, 0, z0, L, W, z0 + T)], cat(allTabs, locSlots), WOOD),
            sp("Story side left", cat([bx(0, 0, z0 + T, T, W, zt - T)], wl), [], WOOD2),
            sp("Story side right", cat([bx(L - T, 0, z0 + T, L, W, zt - T)], wr), [], WOOD2),
            sp("Story back", cat([bx(T, W - T, z0 + T, L - T, W, zt - T)], backTabs), [], WOOD),
            sp("Drawer front (finger pull)", [bx(T + 0.03, 0, zf, L - T - 0.03, T, zt - T - 0.03)], [pull], CDR),
            sp("Drawer floor", [bx(T + 0.03, T, zf, L - T - 0.03, W - T - 0.03, zf + T)], [], CDW),
            sp("Drawer side left", [bx(T + 0.03, T, zf + T, 2 * T + 0.03, W - 2 * T - 0.03, zs)], [], CDW),
            sp("Drawer side right", [bx(L - 2 * T - 0.03, T, zf + T, L - T - 0.03, W - 2 * T - 0.03, zs)], [], CDW),
            sp("Drawer back", [bx(T + 0.03, W - 2 * T - 0.03, zf + T, L - T - 0.03, W - T - 0.03, zs)], [], CDW),
            sp("Drawer divider 1 (3.25 in. sticky bay)", [bx(3.78, T, zf + T, 4.03, W - 2 * T - 0.03, zs - 0.25)], [], CDW),
            sp("Drawer divider 2", [bx(6.5, T, zf + T, 6.75, W - 2 * T - 0.03, zs - 0.25)], [], CDW)]);
}

function K2W(k0) { return section("K2", k0, 4, "handle", CK2); }   // pens/pencils, 4 units


// =====================================================================
//  V4.1 OPEN PEN SECTIONS - maximum room for lots of pens/pencils.
//  No cross dividers. Two sections split the inside exactly in half with
//  no gap (x 0.25-4.875 and 4.875-9.5). The handle is a bar along the top
//  only (bottom edge 3.0 in. up), so pens fill the space under it.
//  Keys under each section's floor drop into the box's floor slots.
// =====================================================================
function openSection(pre, x0, x1, keyKs, col)
{
    var plateTabs = [];
    var adds = [];
    // floor
    var fl = [bx(x0 + T, T, T, x1 - T, W - T, 2 * T)];
    for (var xe in [x0, x1 - T])
        for (var r in [[0.6, 1.4], [2.6, 3.4]])
        {
            const t = bx(xe, r[0], T, xe + T, r[1], 2 * T);
            fl = append(fl, t);
            plateTabs = append(plateTabs, t);
        }
    // Floor keys are separate small wood pieces glued through slots in the floor.
    var keyParts = [];
    var keySlots = [];
    var ki = 1;
    for (var k in keyKs)
    {
        keyParts = append(keyParts, sp(pre ~ " Floor key " ~ ki, [bx(xn(k) - h, 1.0, 0, xn(k) + h, 1.75, 2 * T)], [], col));
        keySlots = append(keySlots, bx(xn(k) - h, 1.0, T - 0.1, xn(k) + h, 1.75, 2 * T + 0.1));
        ki += 1;
    }
    // sides
    var sides = [];
    for (var ys in [T, W - 2 * T])
    {
        var sd = [bx(x0 + T, ys, 2 * T, x1 - T, ys + T, KTOP)];
        for (var xe in [x0, x1 - T])
            for (var r in [[1.0, 1.9], [2.6, 3.5]])
            {
                const t = bx(xe, ys, r[0], xe + T, ys + T, r[1]);
                sd = append(sd, t);
                plateTabs = append(plateTabs, t);
            }
        sides = append(sides, sd);
    }
    // handle bar along the top
    const xm = (x0 + x1) / 2;
    var bar = [bx(x0 + T, YD, 3.0, x1 - T, YD + T, H)];
    for (var xe in [x0, x1 - T])
    {
        const t = bx(xe, YD, 3.1, xe + T, YD + T, 3.9);
        bar = append(bar, t);
        plateTabs = append(plateTabs, t);
    }
    return cat(keyParts, [sp(pre ~ " Floor", fl, keySlots, col),
            sp(pre ~ " Side front", sides[0], [], col),
            sp(pre ~ " Side back", sides[1], [], col),
            sp(pre ~ " Handle bar", bar, handleHole(xm), col),
            sp(pre ~ " End A", [bx(x0, T, T, x0 + T, W - T, KTOP)], plateTabs, col),
            sp(pre ~ " End B", [bx(x1 - T, T, T, x1, W - T, KTOP)], plateTabs, col)]);
}

function MK(x0) { return openSection("Marker section", T, L / 2, [1, 3], CK); }
function PN(x0) { return openSection("Pen-pencil section", L / 2, L - T, [6, 8], CK2); }

function mirAll(specs)
{
    var out = [];
    for (var s in specs)
    {
        var t = s;
        t.mir = true;
        out = append(out, t);
    }
    return out;
}

// =====================================================================
//  DISPATCH
// =====================================================================
function modSpecs(code, k0)
{
    if (code == "S1") return S1(k0);
    if (code == "S2") return S2(k0);
    if (code == "S3") return S3(k0);
    if (code == "S4") return S4(k0);
    if (code == "S5") return S5(k0);
    if (code == "P1") return P1(k0);
    if (code == "P2") return P2(k0);
    if (code == "P3") return P3(k0);
    if (code == "P4") return P4(k0);
    if (code == "P5") return P5(k0);
    if (code == "T1") return T1(k0);
    if (code == "T2") return T2(k0);
    if (code == "T3") return T3(k0);
    if (code == "T4") return T4(k0);
    if (code == "T5") return T5(k0);
    if (code == "D1") return D1(k0);
    if (code == "D2") return D2(k0);
    if (code == "D3") return D3(k0);
    if (code == "D4") return D4(k0);
    if (code == "D5") return D5(k0);
    if (code == "C1") return C1(k0);
    if (code == "C2") return C2(k0);
    if (code == "C3") return C3(k0);
    if (code == "C4") return C4(k0);
    if (code == "C5") return C5(k0);
    if (code == "L1") return L1(k0);
    if (code == "L2") return L2(k0);
    if (code == "L3") return L3(k0);
    if (code == "L4") return L4(k0);
    if (code == "L5") return L5(k0);
    if (code == "K1") return K1(k0);
    if (code == "K2") return K2(k0);
    if (code == "K3") return K3(k0);
    if (code == "K4") return K4(k0);
    if (code == "K5") return K5(k0);
    if (code == "CS1") return CS1(k0);
    if (code == "CS2") return CS2(k0);
    if (code == "CS3") return CS3(k0);
    if (code == "CS4") return CS4(k0);
    if (code == "CS5") return CS5(k0);
    if (code == "CT1") return CT1(k0);
    if (code == "CT2") return CT2(k0);
    if (code == "CT3") return CT3(k0);
    if (code == "CT4") return CT4(k0);
    if (code == "CT5") return CT5(k0);
    if (code == "TP1") return TP1();
    if (code == "TP2") return TP2();
    if (code == "TP3") return TP3();
    throw regenError("Unknown design code: " ~ code);
}

function specsFor(code)
{
    if (code == "B1") return baseSpecs(1);
    if (code == "B2") return baseSpecs(2);
    if (code == "B3") return baseSpecs(3);
    if (code == "B4") return baseSpecs(4);
    if (code == "B5") return baseSpecs(5);
    if (code == "B6") return baseSpecs(6);
    if (code == "STORY") return story(-HS);
    // V4: drawer story underneath + box B4 + markers K3 + pens/pencils K2 (4 units) + clip-on sticky deck and tray
    if (code == "OPEN_SECTIONS") return cat(MK(0), PN(0));
    if (code == "FINAL_V4") return cat(cat(story(-HS), baseSpecs(4)), cat(cat(MK(0), PN(0)), cat(CS1(0), CT2(5))));
    // V3: markers K3 (4 units) + pencils K2 (3 units) inside = ~75%; clip-ons outside; tape on the right end
    if (code == "FINAL_V3") return cat(cat(baseSpecs(6), cat(K3(0), K2(5))), cat(cat(CS1(0), CT2(5)), TP2()));
    if (code == "FINAL_V3B") return cat(cat(baseSpecs(6), cat(K3(0), K5(5))), cat(cat(CS3(0), mirAll(CT2(5))), TP2()));
    if (code == "LAYOUT_A") return cat(baseSpecs(4), cat(S2(0), P5(5)));   // Everyday desk
    if (code == "LAYOUT_B") return cat(baseSpecs(4), cat(T3(0), D3(5)));   // Phone + supplies
    if (code == "LAYOUT_C") return cat(baseSpecs(4), cat(L5(0), P5(5)));   // Art & craft
    if (code == "LAYOUT_D") return cat(baseSpecs(4), C4(0));                       // Study cards
    return modSpecs(code, 0);
}

const GALLERIES = {
    "GAL_B" : ["B1", "B2", "B3", "B4", "B5"],
    "GAL_S" : ["S1", "S2", "S3", "S4", "S5"],
    "GAL_P" : ["P1", "P2", "P3", "P4", "P5"],
    "GAL_T" : ["T1", "T2", "T3", "T4", "T5"],
    "GAL_D" : ["D1", "D2", "D3", "D4", "D5"],
    "GAL_C" : ["C1", "C2", "C3", "C4", "C5"],
    "GAL_L" : ["L1", "L2", "L3", "L4", "L5"],
    "GAL_K" : ["K1", "K2", "K3", "K4", "K5"],
    "GAL_CS" : ["CS1", "CS2", "CS3", "CS4", "CS5"],
    "GAL_CT" : ["CT1", "CT2", "CT3", "CT4", "CT5"],
    "GAL_TP" : ["TP1", "TP2", "TP3"]
};

// =====================================================================
//  GEOMETRY BUILDER
// =====================================================================
function mk(context is Context, id is Id, it is map)
{
    if (it.b != undefined)
    {
        const v = it.b;
        fCuboid(context, id, { "corner1" : vector(v[0], v[1], v[2]) * inch, "corner2" : vector(v[3], v[4], v[5]) * inch });
    }
    else
    {
        const v = it.c;
        fCylinder(context, id, { "bottomCenter" : vector(v[0], v[1], v[2]) * inch,
                                 "topCenter" : vector(v[3], v[4], v[5]) * inch,
                                 "radius" : v[6] * inch });
    }
}

function build(context is Context, id is Id, specs is array, off is array)
{
    var n = 0;
    for (var s in specs)
    {
        const pid = id + ("p" ~ n);
        const cid = id + ("c" ~ n);
        var boxes = [];
        var j = 0;
        for (var a in s.adds)
        {
            mk(context, pid + ("a" ~ j), a);
            boxes = append(boxes, itemBox(a));
            j += 1;
        }
        const body = qCreatedBy(pid, EntityType.BODY);
        if (size(s.adds) > 1)
            opBoolean(context, id + ("u" ~ n), { "tools" : body, "operationType" : BooleanOperationType.UNION });
        var m = 0;
        for (var c in s.cuts)
        {
            if (hits(itemBox(c), boxes))
            {
                mk(context, cid + ("k" ~ m), c);
                m += 1;
            }
        }
        if (m > 0)
            opBoolean(context, id + ("s" ~ n), { "tools" : qCreatedBy(cid, EntityType.BODY), "targets" : body,
                                                 "operationType" : BooleanOperationType.SUBTRACTION });
        if (s.rot != undefined)
            opTransform(context, id + ("r" ~ n), { "bodies" : body,
                        "transform" : rotationAround(line(vector(s.rot.o) * inch, vector(1, 0, 0)), s.rot.deg * degree) });
        if (s.mir == true)
            opTransform(context, id + ("m" ~ n), { "bodies" : body,
                        "transform" : mirrorAcross(plane(vector(0, W / 2, 0) * inch, vector(0, 1, 0))) });
        if (off[0] != 0 || off[1] != 0 || off[2] != 0)
            opTransform(context, id + ("t" ~ n), { "bodies" : body, "transform" : transform(vector(off) * inch) });
        setProperty(context, { "entities" : body, "propertyType" : PropertyType.NAME, "value" : s.name });
        setProperty(context, { "entities" : body, "propertyType" : PropertyType.APPEARANCE,
                               "value" : color(s.color[0], s.color[1], s.color[2]) });
        n += 1;
    }
}

annotation { "Feature Type Name" : "Organizer V2" }
export const organizerV2 = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Design code (e.g. B4, S2, LAYOUT_A, GAL_S)" }
        definition.design is string;
    }
    {
        const code = definition.design;
        const gal = GALLERIES[code];
        if (gal != undefined)
        {
            var i = 0;
            for (var c in gal)
            {
                build(context, id + ("g" ~ i), specsFor(c), [0, (code == "GAL_CS" || code == "GAL_CT" ? 10 : 6) * i, 0]);
                i += 1;
            }
        }
        else
            build(context, id + "x", specsFor(code), [0, 0, 0]);
    });
