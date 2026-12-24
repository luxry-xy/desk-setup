"""
Print-only ("free version") hardware for the laptop arm: threaded pins, threaded knobs, washers,
the clamp screw + its nut block, and the parts whose holes change size (yoke, hinge knuckle, hinge brackets).
Threads are meshed directly (no CAD booleans) so they come out clean and watertight.

    python3 tools/make_free_hardware.py files/free
"""
import math, os, sys
import numpy as np
import trimesh
import cadquery as cq

OUT = sys.argv[1] if len(sys.argv) > 1 else "files/free"
os.makedirs(OUT, exist_ok=True)
IN = 25.4
T = 0.25 * IN          # plywood-equivalent layer thickness (the site's default)
S, G0 = 110.0, 1.0     # arm spacing, side clearance

# ---------- thread system ----------
# coarse, chunky threads that print well in PETG: big = joints, swivel and clamp; small = Design 2 leg hinges
BIG = dict(r=6.0, p=2.5, h=1.1)      # Ø12 x 2.5
SMALL = dict(r=5.0, p=2.0, h=0.9)    # Ø10 x 2
CLR = 0.35                           # radial play between printed pin and printed knob
NA = 96                              # samples around

def g(u):
    """Thread profile across one pitch: 0 = root, 1 = crest (flat crest and root, 30° flanks)."""
    return np.clip((0.86 - np.abs(2 * u - 1)) / 0.55, 0, 1)

TH = np.linspace(0, 2 * math.pi, NA, endpoint=False)

def thread_r(th, z, t, off=0.0):
    u = np.mod(z / t["p"] - th / (2 * math.pi), 1.0)
    return t["r"] - t["h"] + t["h"] * g(u) + off

def ring(rs, z):
    return np.stack([rs * np.cos(TH), rs * np.sin(TH), np.full(NA, z)], axis=1)

def body(rows, solid):
    """rows: list of rings (NA x 3), stacked bottom to top along the profile.
    solid=True: closes both ends with a centre point. solid=False: rows form a closed loop (a ring-shaped body)."""
    V = np.concatenate(rows)
    F = []
    n = len(rows)
    pairs = [(i, i + 1) for i in range(n - 1)] + ([] if solid else [(n - 1, 0)])
    for a, b in pairs:
        for k in range(NA):
            k2 = (k + 1) % NA
            p, q, r_, s = a * NA + k, a * NA + k2, b * NA + k2, b * NA + k
            F += [[p, q, r_], [p, r_, s]]
    if solid:
        c0 = len(V); c1 = c0 + 1
        V = np.concatenate([V, [[0, 0, rows[0][0, 2]], [0, 0, rows[-1][0, 2]]]])
        L = (n - 1) * NA
        for k in range(NA):
            k2 = (k + 1) % NA
            F += [[c0, k2, k], [c1, L + k, L + k2]]
    m = trimesh.Trimesh(V, np.array(F), process=True)
    trimesh.repair.fix_normals(m)
    assert m.is_watertight and m.volume > 0, "mesh not closed"
    return m

def zs(z0, z1, step):
    n = max(2, int(math.ceil((z1 - z0) / step)) + 1)
    return np.linspace(z0, z1, n)

def save(m, name):
    m.export(os.path.join(OUT, name))
    e = m.bounds[1] - m.bounds[0]
    print(f"{name:45s} {e[0]:6.1f} x {e[1]:6.1f} x {e[2]:6.1f}  watertight={m.is_watertight}")

# outlines around the axis (radius as a function of angle)
def scallop_r(R, n=6):
    """knob outline: circle of radius R with n round finger scallops (circle radius R/4 centred at R+1)."""
    rs = np.full(NA, R, dtype=float)
    rc, d = R / 4, R + 1
    for j in range(n):
        a = 2 * math.pi * j / n
        dth = np.angle(np.exp(1j * (TH - a)))
        # distance along the ray where it leaves the scallop circle (when it hits it)
        b = d * np.cos(dth); disc = b * b - (d * d - rc * rc)
        hit = (disc > 0) & (b > 0)
        rs = np.where(hit, np.minimum(rs, b - np.sqrt(np.where(hit, disc, 0))), rs)
    return rs

def ridge_r(R=25.0, n=30, rr=1.6):
    rs = np.full(NA, R, dtype=float); d = R + 0.4
    for j in range(n):
        a = 2 * math.pi * j / n
        dth = np.angle(np.exp(1j * (TH - a)))
        b = d * np.cos(dth); disc = b * b - (d * d - rr * rr)
        hit = (disc > 0) & (b > 0)
        rs = np.where(hit, np.minimum(rs, b - np.sqrt(np.where(hit, disc, 0))), rs)
    return rs

def rect_r(a, b):
    """half-sizes a (x) and b (y): distance to a rectangle's edge along each ray."""
    c, s = np.abs(np.cos(TH)) + 1e-9, np.abs(np.sin(TH)) + 1e-9
    return np.minimum(a / c, b / s)

# ---------- parts ----------
def pin(t, length, head_r, head_h, countersunk=False):
    """Threaded pin, head at the bottom (printed standing on its head). Tip chamfered."""
    rows = []
    if countersunk:  # cone head: wide at the bottom (sits flush in the yoke's countersink)
        for z in zs(0, head_h, 0.5):
            rows.append(ring(np.full(NA, head_r - (head_r - t["r"]) * z / head_h), z))
    else:
        rows.append(ring(np.full(NA, head_r - 0.8), 0))
        rows.append(ring(np.full(NA, head_r), 0.8))
        rows.append(ring(np.full(NA, head_r), head_h))
    z0, z1 = head_h, head_h + length
    for z in zs(z0 + (0.01 if countersunk else 0), z1, t["p"] / 24):
        r = thread_r(TH, z, t)
        r = np.minimum(r, t["r"] - t["h"] + 0.15 + (z1 - z))           # chamfered tip
        r = np.minimum(r, t["r"] - t["h"] + 0.4 + (z - z0) * 2) if not countersunk else r
        rows.append(ring(r, z))
    return body(rows, solid=True)

def knob(t, outline, h):
    """Knob with a threaded hole, as one ring-shaped body. Hole countersunk at both ends."""
    out = [ring(outline - 0.8, 0), ring(outline, 0.8), ring(outline, h - 0.8), ring(outline - 0.8, h)]
    inner = []
    for z in zs(0, h, t["p"] / 24)[::-1]:
        r = thread_r(TH, z, t, CLR)
        cs = t["r"] + CLR + 0.6 - np.minimum(z, h - z)                  # lead-in at both faces
        inner.append(ring(np.maximum(r, cs), z))
    return body(out + inner, solid=False)

def washer(ro, ri, h):
    return body([ring(np.full(NA, ro), 0), ring(np.full(NA, ro), h), ring(np.full(NA, ri), h), ring(np.full(NA, ri), 0)], solid=False)

def clamp_screw(t, length):
    """Ø50 ridged knob with the threaded shaft printed on top: one piece, printed knob-down (thread vertical)."""
    o = ridge_r()
    rows = [ring(o - 0.8, 0), ring(o, 0.8), ring(o, 15.2), ring(o - 0.8, 16), ring(np.full(NA, t["r"] + 2), 16), ring(np.full(NA, t["r"] + 0.2), 17.8)]
    z0, z1 = 18.0, 18.0 + length
    for z in zs(z0, z1, t["p"] / 24):
        r = thread_r(TH, z, t)
        r = np.minimum(r, t["r"] - t["h"] + 0.4 + (z1 - z))           # rounded-off tip pushes the pad
        r = np.minimum(r, t["r"] - t["h"] + 0.4 + (z - z0) * 2)
        rows.append(ring(r, z))
    return body(rows, solid=True)

def screw_block(t, a, b, h):
    """Nut block that slides sideways into the clamp's bottom bar. Threaded hole printed vertical."""
    o = rect_r(a, b)
    return body(
        [ring(o, 0), ring(o, h)] + [ring(np.maximum(thread_r(TH, z, t, CLR), t["r"] + CLR + 0.6 - np.minimum(z, h - z)), z) for z in zs(0, h, t["p"] / 24)[::-1]],
        solid=False)

# rectangle corners are rounded off by sampling; add samples at the corners so the block stays square
def _corner_th(a, b):
    global TH, NA
    base = np.linspace(0, 2 * math.pi, 96, endpoint=False)
    ca = math.atan2(b, a)
    extra = np.array([ca, math.pi - ca, math.pi + ca, 2 * math.pi - ca])
    return np.sort(np.concatenate([base, extra]))

BLOCK = (6 * T / 2 - 0.15, 15 - 0.15, 20 - 0.2)   # fits the 6T x 30 x 20.4 window with a little play

if __name__ == "__main__":
    save(pin(BIG, 40, 11, 5), "Free_PETG_Joint-pin_print-xN.stl")
    save(pin(BIG, 41, 10.5, 4.5, countersunk=True), "Free_PETG_Swivel-pin_print-x1.stl")
    save(knob(BIG, scallop_r(20), 14), "Free_PETG_Knob-12_print-xN.stl")
    save(washer(12, 6.4, 2), "Free_PETG_Washer-12_print-xN.stl")
    save(washer(12, 6.4, 1.2), "Free_TPU_Washer-12_print-xN.stl")
    save(clamp_screw(BIG, 42), "Free_PETG_Clamp-screw_print-x1.stl")
    TH0, NA0 = TH, NA
    TH = _corner_th(*BLOCK[:2]); NA = len(TH)
    save(screw_block(BIG, *BLOCK), "Free_PETG_Clamp-screw-block_print-x1.stl")
    TH, NA = TH0, NA0
    # Design 2 leg hinges
    save(pin(SMALL, 35, 8.5, 3.5), "Free_D2_PETG_Hinge-pin_print-x4.stl")
    save(knob(SMALL, scallop_r(14), 14), "Free_D2_PETG_Knob-10_print-x4.stl")
    save(washer(8, 5.4, 1.2), "Free_D2_TPU_Washer-10_print-x8.stl")
    peg = cq.Workplane("XY").circle(2.0).extrude(6 + T + 1).edges(">Z").chamfer(0.5)
    cq.exporters.export(peg, os.path.join(OUT, "Free_D2_PETG_Bracket-peg_print-x8.stl")); print("Free_D2_PETG_Bracket-peg_print-x8.stl")

    # ----- yoke with Ø12 holes + countersink for the swivel pin -----
    E, BT, ZS, HR = 6.0, 8.0, 48.0, 6.2
    hwy = S / 2 + T + G0 + E
    yoke = (cq.Workplane("XY").sketch().rect(2 * hwy, 36).vertices().fillet(6).finalize().extrude(BT)
            .union(cq.Workplane("XY").circle(25).extrude(BT)))
    for s_ in (-1, 1):
        for x0 in (s_ * S / 2 + T + G0, s_ * S / 2 - T - G0 - E):
            wp = lambda: cq.Workplane("YZ", origin=(x0, 0, 0))
            yoke = yoke.union(wp().center(0, BT + 4).rect(36, 8).extrude(E).union(wp().center(0, 14).circle(15).extrude(E))
                              .union(wp().center(0, (14 + ZS) / 2).rect(30, ZS - 14).extrude(E)).union(wp().center(0, ZS).circle(15).extrude(E)))
    yoke = yoke.cut(cq.Workplane("XY").circle(HR).extrude(BT))
    yoke = yoke.cut(cq.Workplane("XY").add(cq.Solid.makeCone(HR, 10.8, 4.5, pnt=cq.Vector(0, 0, BT - 4.5 + 0.001))))
    yoke = yoke.cut(cq.Workplane("YZ", origin=(-hwy - 5, 0, 0)).center(0, ZS).circle(HR).extrude(2 * hwy + 10))
    cq.exporters.export(yoke, os.path.join(OUT, "Free_PETG_Swivel-yoke-twin_print-x1.stl")); print("Free_PETG_Swivel-yoke-twin_print-x1.stl")

    # ----- Design 2 hinge knuckle (Ø10 pin) and brackets (Ø10 pin, peg holes) -----
    kn = cq.Workplane("XY").circle(9).extrude(16).cut(cq.Workplane("XY").circle(5.2).extrude(16))
    kn = kn.cut(cq.Workplane("XY").center(0, -6.6).rect(T + 0.05, 6.8).extrude(16))    # tight: the leg tab presses in
    cq.exporters.export(kn, os.path.join(OUT, "Free_D2_PETG_Leg-hinge-knuckle_print-x4.stl")); print("knuckle")
    br = cq.Workplane("XY").workplane(offset=-6).center(1, 0).rect(26, 28).extrude(6)
    for y0 in (9, -14):
        prof = (cq.Workplane("XZ", origin=(0, y0 + 5, 0)).center(0, -16).circle(9).extrude(5)
                .union(cq.Workplane("XZ", origin=(0, y0 + 5, 0)).center(0, -11).rect(18, 10).extrude(5))
                .union(cq.Workplane("XZ", origin=(0, y0 + 5, 0)).center((T / 2 + 0.5 + 12) / 2, -23).rect(12 - (T / 2 + 0.5), 34).extrude(5)))
        br = br.union(prof)
    br = br.cut(cq.Workplane("XZ", origin=(0, 20, 0)).center(0, -16).circle(5.2).extrude(40))
    for dx in (-8, 8):
        br = br.cut(cq.Workplane("XY").workplane(offset=-7).center(dx, 0).circle(2.1).extrude(8))
    bb = br.val().BoundingBox()
    cq.exporters.export(br.translate((0, 0, -bb.zmin)), os.path.join(OUT, "Free_D2_PETG_Leg-hinge-bracket_print-x2.stl"))
    cq.exporters.export(br.mirror("YZ").translate((0, 0, -bb.zmin)), os.path.join(OUT, "Free_D2_PETG_Leg-hinge-bracket-MIRRORED_print-x2.stl"))
    print("brackets")
