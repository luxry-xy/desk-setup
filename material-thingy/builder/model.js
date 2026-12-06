// Material Thingy - parametric model.
// Builds every flat wood part from the box size and the chosen mods.
// Units: inches inside, millimetres in the exported files.
// World axes: X = length, Y = depth (front face at y = 0), Z = up.
// Each part is a flat 2D outline (u, v) plus holes, placed on a plane in 3D
// and given the board thickness T. The same outline drives the 3D view and
// the DXF cut file, so what you see is what gets cut.

export const DEFAULTS = {
  L: 9.75, W: 4, H: 5, T: 0.25,
  stories: 1, HS: 2,
  sections: 2,
  sticky: true, tray: true, traySide: 'front',
  notches: true,
};

export const PRESETS = {
  v1:  { name: 'V1 Original box', stories: 0, sections: 0, sticky: false, tray: false, notches: false },
  v2:  { name: 'V2 Notch-rail base', stories: 0, sections: 0, sticky: false, tray: false, notches: true },
  v3:  { name: 'V3 Sections + clip-ons', stories: 0, sections: 2, sticky: true, tray: true, notches: true },
  v4:  { name: 'V4 Drawer story', stories: 1, sections: 0, sticky: false, tray: false, notches: true },
  v41: { name: 'V4.1 Final', stories: 1, sections: 2, sticky: true, tray: true, notches: true },
  max: { name: 'Two drawer stories', stories: 2, sections: 3, sticky: true, tray: true, traySide: 'back', notches: true },
};

const ND = 0.375;        // notch depth
const PITCH = 1.0;       // notch spacing
const C = 0.03;          // drawer clearance

// ---------- 2D helpers ----------
// Rectangle w x h with features on its edges. Each feature is [a, b, d]:
// a..b is the span along the edge in local coordinates (u for bottom/top,
// v for left/right) and d is the depth (+ sticks out, - cuts in).
// arc: true on a feature makes a half-circle cut instead of a square one.
function rectOutline(w, h, e = {}) {
  const pts = [];
  const walk = (start, dir, out, len, feats, flip) => {
    const fs = (feats || []).map(f => flip ? { a: len - f[1], b: len - f[0], d: f[2], arc: f[3] } : { a: f[0], b: f[1], d: f[2], arc: f[3] })
      .sort((p, q) => p.a - q.a);
    pts.push([start[0], start[1]]);
    for (const f of fs) {
      const P = t => [start[0] + dir[0] * t, start[1] + dir[1] * t];
      const A = P(f.a), B = P(f.b);
      if (f.arc) {
        const r = (f.b - f.a) / 2, cx = (A[0] + B[0]) / 2, cy = (A[1] + B[1]) / 2;
        pts.push(A);
        const n = 24;
        for (let i = 1; i < n; i++) {
          const th = Math.PI * i / n;
          // along -dir then into the board (-out)
          pts.push([cx - dir[0] * r * Math.cos(th) - out[0] * r * Math.sin(th), cy - dir[1] * r * Math.cos(th) - out[1] * r * Math.sin(th)]);
        }
        pts.push(B);
      } else {
        pts.push(A, [A[0] + out[0] * f.d, A[1] + out[1] * f.d], [B[0] + out[0] * f.d, B[1] + out[1] * f.d], B);
      }
    }
  };
  walk([0, 0], [1, 0], [0, -1], w, e.bottom, false);
  walk([w, 0], [0, 1], [1, 0], h, e.right, false);
  walk([w, h], [-1, 0], [0, 1], w, e.top, true);
  walk([0, h], [0, -1], [-1, 0], h, e.left, true);
  return dedupe(pts);
}
function dedupe(p) {
  const o = [];
  for (const q of p) { const l = o[o.length - 1]; if (!l || Math.hypot(l[0] - q[0], l[1] - q[1]) > 1e-9) o.push(q); }
  if (o.length > 1 && Math.hypot(o[0][0] - o[o.length - 1][0], o[0][1] - o[o.length - 1][1]) < 1e-9) o.pop();
  return o;
}
const rectHole = (u0, v0, u1, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
function stadium(cu, cv, len, ht) {
  const r = ht / 2, a = len / 2 - r, p = [], n = 12;
  for (let i = 0; i <= n; i++) { const t = -Math.PI / 2 + Math.PI * i / n; p.push([cu + a + r * Math.cos(t), cv + r * Math.sin(t)]); }
  for (let i = 0; i <= n; i++) { const t = Math.PI / 2 + Math.PI * i / n; p.push([cu - a + r * Math.cos(t), cv + r * Math.sin(t)]); }
  return p;
}

// ---------- plane placement ----------
// XY plate: thickness up from z0. XZ plate: occupies y0..y0+T. YZ plate: occupies x0..x0+T.
const XY = (ox, oy, z0) => ({ O: [ox, oy, z0], U: [1, 0, 0], V: [0, 1, 0] });
const XZ = (ox, y0, oz, T) => ({ O: [ox, y0 + T, oz], U: [1, 0, 0], V: [0, 0, 1] });
const YZ = (x0, oy, oz) => ({ O: [x0, oy, oz], U: [0, 1, 0], V: [0, 0, 1] });

function part(list, name, group, outline, holes, place, extra = {}) {
  list.push({ name, group, outline, holes: holes || [], place, ...extra });
}

// ---------- the model ----------
export function notchXs(p) {
  const N = Math.max(2, Math.floor((p.L - 2 * ND) / PITCH) + 1);
  const x0 = (p.L - (N - 1) * PITCH) / 2;
  return Array.from({ length: N }, (_, k) => x0 + k * PITCH);
}

export function validate(p) {
  const w = [];
  if (p.L < 6 || p.L > 16) w.push('Length must be between 6 and 16 in.');
  if (p.W < 3 || p.W > 6) w.push('Width must be between 3 and 6 in.');
  if (p.H < 3.5 || p.H > 7) w.push('Height must be between 3.5 and 7 in.');
  if (p.HS < 1.25 || p.HS > 3) w.push('Drawer height must be between 1.25 and 3 in.');
  return w;
}

export function build(p0) {
  const p = { ...DEFAULTS, ...p0 };
  const { L, W, H, T } = p;
  const parts = [], notes = [];
  const xs = p.notches ? notchXs(p) : [];
  const N = xs.length;
  const hT = T / 2;
  const slotY0 = W * 0.25, slotY1 = W * 0.75;            // floor slots
  const keyY0 = W * 0.25, keyY1 = W * 0.4375;             // section keys (front half)
  const locY0 = W * 0.5625, locY1 = W * 0.75;             // story locator tabs (back half)

  // ===== main box (B4) =====
  const G = 'Main box';
  part(parts, 'Box bottom', G, rectOutline(L, W), xs.map(x => rectHole(x - hT, slotY0, x + hT, slotY1)), XY(0, 0, 0));
  const notchTop = xs.map(x => [x - hT, x + hT, -ND]);
  part(parts, 'Box long side (front)', G, rectOutline(L, H - T, { top: notchTop }), [], XZ(0, 0, T, T));
  part(parts, 'Box long side (back)', G, rectOutline(L, H - T, { top: notchTop }), [], XZ(0, W - T, T, T));
  part(parts, 'Box short side (left)', G, rectOutline(W - 2 * T, H - T), [], YZ(0, T, T));
  part(parts, 'Box short side (right)', G, rectOutline(W - 2 * T, H - T), [], YZ(L - T, T, T));

  // ===== drawer stories (under the box) =====
  if (p.stories > 0 && !p.notches) notes.push('Drawer stories need the notch rail (their tabs use the floor slots), so they were left out.');
  const HS = p.HS;
  for (let s = 0; s < (p.notches ? p.stories : 0); s++) {
    const zt = -s * HS, z0 = zt - HS;
    const SG = p.stories > 1 ? `Drawer story ${s + 1}` : 'Drawer story';
    const sideTabsY = [[0.2 * W, 0.4 * W], [0.6 * W, 0.8 * W]];
    const tw = Math.min(1.5, L * 0.15);
    const backTabsX = [0.18, 0.5, 0.82].map(f => [f * L - tw / 2, f * L + tw / 2]);
    const locKs = [...new Set([1, 3, N - 4, N - 2].filter(k => k >= 0 && k < N))];
    const locHoles = locKs.map(k => rectHole(xs[k] - hT, locY0, xs[k] + hT, locY1));
    // top + bottom plates: edge notches where wall tabs come through
    const plate = rectOutline(L, W, {
      left: sideTabsY.map(r => [r[0], r[1], -T]), right: sideTabsY.map(r => [r[0], r[1], -T]),
      top: backTabsX.map(r => [r[0], r[1], -T]),
    });
    part(parts, 'Story top', SG, plate, locHoles, XY(0, 0, zt - T));
    part(parts, 'Story bottom', SG, plate, locHoles, XY(0, 0, z0));
    const wallH = HS - 2 * T;
    const sideOut = rectOutline(W, wallH, { top: sideTabsY.map(r => [r[0], r[1], T]), bottom: sideTabsY.map(r => [r[0], r[1], T]) });
    part(parts, 'Story side (left)', SG, sideOut, [], YZ(0, 0, z0 + T));
    part(parts, 'Story side (right)', SG, sideOut, [], YZ(L - T, 0, z0 + T));
    const bt = backTabsX.map(r => [r[0] - T, r[1] - T, T]);
    part(parts, 'Story back', SG, rectOutline(L - 2 * T, wallH, { top: bt, bottom: bt }), [], XZ(T, W - T, z0 + T, T));
    // locator tabs: small pieces glued through the story top, sticking up into the box (or story) above
    locKs.forEach((k, i) => part(parts, 'Locator tab', SG, rectOutline(locY1 - locY0, 2 * T - 0.05), [], YZ(xs[k] - hT, locY0, zt - T)));
    // drawer
    const zf = z0 + T + C, zs = zt - T - 0.12, dx0 = T + C, dx1 = L - T - C;
    const fh = (zt - T - C) - zf;
    const pr = Math.min(0.55, fh * 0.45);
    part(parts, 'Drawer front', SG, rectOutline(dx1 - dx0, fh, { top: [[(dx1 - dx0) / 2 - pr, (dx1 - dx0) / 2 + pr, -pr, true]] }), [], XZ(dx0, 0, zf, T));
    part(parts, 'Drawer floor', SG, rectOutline(dx1 - dx0, W - 2 * T - C), [], XY(dx0, T, zf));
    const dsh = zs - (zf + T);
    part(parts, 'Drawer side', SG, rectOutline(W - 3 * T - C, dsh), [], YZ(dx0, T, zf + T));
    part(parts, 'Drawer side', SG, rectOutline(W - 3 * T - C, dsh), [], YZ(dx1 - T, T, zf + T));
    part(parts, 'Drawer back', SG, rectOutline(dx1 - dx0, dsh), [], XZ(dx0, W - 2 * T - C, zf + T, T));
    for (const f of [3.78 / 9.75, 6.5 / 9.75])
      part(parts, 'Drawer divider', SG, rectOutline(W - 3 * T - C, dsh - 0.25), [], YZ(f * L, T, zf + T));
  }

  // ===== lift-out open sections (inside the box) =====
  const KTOP = H - 1.0;
  const nSec = p.notches ? p.sections : 0;
  if (p.sections > 0 && !p.notches) notes.push('Sections need the notch rail for their floor keys, so they were left out.');
  const secNames = nSec === 1 ? ['Pen section'] : nSec === 2 ? ['Marker section', 'Pen-pencil section'] : ['Marker section', 'Pen section', 'Pencil section'];
  const inner = L - 2 * T;
  for (let i = 0; i < nSec; i++) {
    const x0 = T + inner * i / nSec, x1 = T + inner * (i + 1) / nSec;
    const SG = secNames[i];
    const span = x1 - x0;
    if (span < 2) { notes.push(`${SG} is under 2 in. long. Try fewer sections or a longer box.`); }
    const floorTabsY = [[0.15 * W, 0.35 * W], [0.65 * W, 0.85 * W]];
    const keyXs = xs.filter(x => x - hT > x0 + T + 0.2 && x + hT < x1 - T - 0.2).filter((_, j) => j % 2 === 0).slice(0, 2);
    const fw = span - 2 * T;
    // floor (local u from x0+T)
    part(parts, 'Floor', SG, rectOutline(fw, W - 2 * T, {
      left: floorTabsY.map(r => [r[0] - T, r[1] - T, T]), right: floorTabsY.map(r => [r[0] - T, r[1] - T, T]),
    }), keyXs.map(x => rectHole(x - hT - (x0 + T), keyY0 - T, x + hT - (x0 + T), keyY1 - T)), XY(x0 + T, T, T));
    keyXs.forEach(x => part(parts, 'Floor key', SG, rectOutline(keyY1 - keyY0, 2 * T), [], YZ(x - hT, keyY0, 0)));
    // sides
    const sh = KTOP - 2 * T;
    const sideTabZ = [[0.25 * KTOP, 0.475 * KTOP], [0.65 * KTOP, 0.875 * KTOP]].map(r => [r[0] - 2 * T, r[1] - 2 * T, T]);
    const sideOut = rectOutline(fw, sh, { left: sideTabZ, right: sideTabZ });
    part(parts, 'Side', SG, sideOut, [], XZ(x0 + T, T, 2 * T, T));
    part(parts, 'Side', SG, sideOut, [], XZ(x0 + T, W - 2 * T, 2 * T, T));
    // handle bar along the top
    const YD = W / 2 - hT, hz = 0.6 * H;
    const hTab = [hz + 0.1, Math.min(hz + 0.9, KTOP - 0.1)];
    const hasHandleTab = hTab[1] - hTab[0] > 0.2;
    const barTabs = hasHandleTab ? [[hTab[0] - hz, hTab[1] - hz, T]] : [];
    const hl = Math.min(1.6, fw * 0.45), hh = Math.min(0.45, (H - hz) * 0.3);
    part(parts, 'Handle bar', SG, rectOutline(fw, H - hz, { left: barTabs, right: barTabs }), [stadium(fw / 2, (H - hz) - 0.55, hl, hh)], XZ(x0 + T, YD, hz, T));
    // end plates (local u = y - T, v = z - T)
    const endH = KTOP - T, endW = W - 2 * T;
    const endFeat = {
      bottom: floorTabsY.map(r => [r[0] - T, r[1] - T, -T]),
      left: sideTabZ.map(r => [r[0] + T, r[1] + T, -T]),
      right: sideTabZ.map(r => [r[0] + T, r[1] + T, -T]),
    };
    const endHoles = hasHandleTab ? [rectHole(YD - T, hTab[0] - T, YD, hTab[1] - T)] : [];
    part(parts, 'End plate', SG, rectOutline(endW, endH, endFeat), endHoles, YZ(x0, T, T));
    part(parts, 'End plate', SG, rectOutline(endW, endH, endFeat), endHoles, YZ(x1 - T, T, T));
  }

  // ===== clip-on mods (hang outside from the notches) =====
  const wantSticky = p.notches && p.sticky, wantTray = p.notches && p.tray;
  if ((p.sticky || p.tray) && !p.notches) notes.push('Clip-ons hang from the notches, so they were left out.');
  const sameSide = wantSticky && wantTray && p.traySide === 'front';
  let sSpan = Math.min(4, N - 1), tSpan = Math.min(4, N - 1);
  if (sameSide && sSpan + tSpan > N - 1) { sSpan = tSpan = Math.floor((N - 1) / 2); }
  const clip = (name, SG, k, D, depth, slots, mirror) => {
    // hook-shaped plate in the YZ plane, through notch k
    const yb = -D - 0.2, zb = H - depth;
    const poly = [[yb, H], [2 * T, H], [2 * T, H - 0.85], [T, H - 0.85], [T, H - ND], [0, H - ND], [0, zb], [yb, zb]]
      .map(([y, z]) => [y - yb, z - zb]);
    part(parts, name, SG, poly, slots.map(([y0, z0, y1, z1]) => rectHole(y0 - yb, z0 - zb, y1 - yb, z1 - zb)), YZ(xs[k] - hT, yb, zb), { mirror });
  };
  if (wantSticky && sSpan >= 2) {
    const SG = 'Sticky-note clip-on', D = 3.5;
    const kA = 0, kB = kA + sSpan;
    const zd0 = H - 0.85, zd1 = zd0 + T;                     // deck
    const deckTabsY = [[-D + 0.6, -D + 1.3], [-1.3, -0.6]];
    const lipTop = H - 0.35;
    const slots = [...deckTabsY.map(r => [r[0], zd0, r[1], zd1]), [-D, zd1 + 0.08, -D + T, lipTop - 0.08]];
    clip('Clip', SG, kA, D, 1.25, slots, false);
    clip('Clip', SG, kB, D, 1.25, slots, false);
    const xa = xs[kA] + hT, xb = xs[kB] - hT, dw = xb - xa;
    part(parts, 'Deck', SG, rectOutline(dw, D - T, {
      left: deckTabsY.map(r => [r[0] + D - T, r[1] + D - T, T]), right: deckTabsY.map(r => [r[0] + D - T, r[1] + D - T, T]),
    }), [], XY(xa, -D + T, zd0));
    const lt = [[zd1 + 0.08 - zd0, lipTop - 0.08 - zd0, T]];
    part(parts, 'Front lip', SG, rectOutline(dw, lipTop - zd0, { left: lt, right: lt }), [], XZ(xa, -D, zd0, T));
  } else if (wantSticky) notes.push('The box is too short for the sticky-note clip-on.');
  if (wantTray && tSpan >= 2) {
    const SG = 'Tray clip-on', D = 2, depth = 2.25;
    const kB = N - 1, kA = kB - tSpan;
    const zf0 = H - 2, wallTop = H - 0.75;
    const floorTabsY = [[-D + 0.4, -0.4]];
    const slots = [[floorTabsY[0][0], zf0, floorTabsY[0][1], zf0 + T], [-D, zf0 + T + 0.15, -D + T, wallTop - 0.15], [-T, zf0 + T + 0.15, 0, wallTop - 0.15]];
    const mirror = p.traySide === 'back';
    clip('Clip', SG, kA, D, depth, slots, mirror);
    clip('Clip', SG, kB, D, depth, slots, mirror);
    const xa = xs[kA] + hT, xb = xs[kB] - hT, tw = xb - xa;
    const ft = [[floorTabsY[0][0] + D, floorTabsY[0][1] + D, T]];
    part(parts, 'Floor', SG, rectOutline(tw, D, { left: ft, right: ft }), [], XY(xa, -D, zf0), { mirror });
    const wt = [[0.15, wallTop - zf0 - T - 0.15, T]];
    const wall = rectOutline(tw, wallTop - zf0 - T, { left: wt, right: wt });
    part(parts, 'Front wall', SG, wall, [], XZ(xa, -D, zf0 + T, T), { mirror });
    part(parts, 'Back wall', SG, wall, [], XZ(xa, -T, zf0 + T, T), { mirror });
    part(parts, 'Divider', SG, rectOutline(D - 2 * T, wallTop - zf0 - T - 0.25), [], YZ((xa + xb) / 2 - hT, -D + T, zf0 + T), { mirror });
  } else if (wantTray) notes.push('The box is too short for the tray clip-on.');

  return { params: p, parts, notes, notchCount: N };
}

// ---------- cut-file helpers ----------
const area = pts => { let a = 0; for (let i = 0; i < pts.length; i++) { const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % pts.length]; a += x1 * y2 - x2 * y1; } return Math.abs(a / 2); };
const bbox = pts => { const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; };

// Group identical parts so each shape is one file with a quantity.
export function groupParts(parts) {
  const groups = [];
  for (const pt of parts) {
    const b = bbox(pt.outline);
    const dims = [b[2] - b[0], b[3] - b[1]].map(v => +v.toFixed(3)).sort((a, c) => a - c);
    const sig = [pt.group, dims.join('x'), pt.outline.length, pt.holes.length, area(pt.outline).toFixed(3), pt.holes.reduce((s, h) => s + area(h), 0).toFixed(3)].join('|');
    const g = groups.find(x => x.sig === sig);
    if (g) g.qty++;
    else groups.push({ sig, qty: 1, part: pt, name: pt.name.replace(/ \((left|right|front|back)\)$/, ''), w: b[2] - b[0], h: b[3] - b[1] });
  }
  return groups;
}

export function toDXF(pt) {
  const mm = 25.4;
  const b = bbox(pt.outline);
  const loops = [pt.outline, ...pt.holes];
  const L = ['0', 'SECTION', '2', 'HEADER', '9', '$INSUNITS', '70', '4', '0', 'ENDSEC', '0', 'SECTION', '2', 'ENTITIES'];
  for (const lp of loops) for (let i = 0; i < lp.length; i++) {
    const a = lp[i], c = lp[(i + 1) % lp.length];
    L.push('0', 'LINE', '8', 'CUT', '10', ((a[0] - b[0]) * mm).toFixed(4), '20', ((a[1] - b[1]) * mm).toFixed(4), '30', '0',
      '11', ((c[0] - b[0]) * mm).toFixed(4), '21', ((c[1] - b[1]) * mm).toFixed(4), '31', '0');
  }
  L.push('0', 'ENDSEC', '0', 'EOF');
  return L.join('\r\n') + '\r\n';
}
