// Cut and print files made in the browser for the chosen sizes.
import * as THREE from "three";
import { STLExporter } from "three/addons/exporters/STLExporter.js";
import { zipSync, strToU8 } from "fflate";
import { bbox, bumperQuarter } from "./geom.js";
import { extrude } from "./rig.js";

const f3 = (v) => (Math.round(v * 1000) / 1000).toString();

// rotate a part so its long side is horizontal and move it to (0,0)
export function flat(poly) {
  let b = bbox(poly);
  let p = poly;
  if (b.h > b.w) p = p.map((pg) => pg.map((r) => r.map(([x, y]) => [-y, x])));
  b = bbox(p);
  return p.map((pg) => pg.map((r) => r.map(([x, y]) => [x - b.x0, y - b.y0])));
}
const rings = (items) => items.flatMap(({ poly, dx = 0, dy = 0 }) => poly.flatMap((pg) => pg.map((r) => r.map(([x, y]) => [x + dx, y + dy]))));

export function svg(items, w, h, comment = "") {
  const paths = rings(items).map((r) => `<path d="M${r.slice(0, -1).map(([x, y]) => `${f3(x)},${f3(h - y)}`).join(" L")} Z" fill="none" stroke="#000000" stroke-width="0.1"/>`);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${f3(w)}mm" height="${f3(h)}mm" viewBox="0 0 ${f3(w)} ${f3(h)}">\n<!-- ${comment} -->\n${paths.join("\n")}\n</svg>\n`;
}
// minimal R12 DXF (closed polylines, millimetres)
export function dxf(items) {
  const L = ["0", "SECTION", "2", "HEADER", "9", "$ACADVER", "1", "AC1009", "9", "$INSUNITS", "70", "4", "0", "ENDSEC", "0", "SECTION", "2", "ENTITIES"];
  for (const r of rings(items)) {
    L.push("0", "POLYLINE", "8", "CUT", "66", "1", "70", "1");
    for (const [x, y] of r.slice(0, -1)) L.push("0", "VERTEX", "8", "CUT", "10", f3(x), "20", f3(y));
    L.push("0", "SEQEND");
  }
  L.push("0", "ENDSEC", "0", "EOF");
  return L.join("\n") + "\n";
}
export function partFiles(t, P) {
  const p = flat(t.poly), b = bbox(p), m = 2;
  const items = [{ poly: p, dx: m, dy: m }];
  return { svg: svg(items, b.w + 2 * m, b.h + 2 * m, `${t.name}: cut ${t.qty}. 1:1 mm, ${P.T.toFixed(2)} mm plywood.`), dxf: dxf(items), w: b.w, h: b.h };
}

// shelf packing onto sheets the size of the laser bed
export function nest(templates, P, gap = 4, margin = 5) {
  const W = Math.max(P.bedW, P.bedH), H = Math.min(P.bedW, P.bedH);
  const pieces = [];
  for (const t of templates) for (let i = 0; i < t.qty; i++) pieces.push({ t, poly: flat(t.poly) });
  for (const pc of pieces) { const b = bbox(pc.poly); pc.w = b.w; pc.h = b.h; }
  pieces.sort((a, b) => b.h - a.h || b.w - a.w);
  const sheets = [];
  const place = (pc) => {
    for (const sh of sheets) {
      for (const row of sh.rows) if (pc.h <= row.h && row.x + pc.w <= W - margin) { pc.dx = row.x; pc.dy = row.y; row.x += pc.w + gap; sh.items.push(pc); return true; }
      if (sh.y + pc.h <= H - margin && margin + pc.w <= W - margin) { const row = { y: sh.y, h: pc.h, x: margin + pc.w + gap }; sh.rows.push(row); pc.dx = margin; pc.dy = sh.y; sh.y += pc.h + gap; sh.items.push(pc); return true; }
    }
    return false;
  };
  const skipped = [];
  for (const pc of pieces) {
    if (pc.w > W - 2 * margin || pc.h > H - 2 * margin) { skipped.push(pc); continue; }
    if (!place(pc)) { sheets.push({ rows: [], y: margin, items: [] }); place(pc); }
  }
  return { W, H, sheets: sheets.map((s) => s.items), skipped };
}

// STL for the generated bumper quarters
const exporter = new STLExporter();
export function bumperSTL(P, mirrored) { return stlBytes(slabTris(bumperQuarter(P, mirrored))); }

// Watertight STL from stacked slabs: caps from the 2D triangulation, walls straight from each ring,
// so every edge is shared by exactly two triangles (three.js's ExtrudeGeometry can leave gaps around many holes).
// earcut can bridge between holes along a line that passes through other corners (holes whose edges line up).
// Split any triangle that has a vertex sitting on one of its edges, so caps and walls share every edge.
function fixT(faces, pts) {
  // grid of points for quick lookup
  const cell = 20, grid = new Map(), key = (x, y) => `${Math.floor(x / cell)},${Math.floor(y / cell)}`;
  pts.forEach(([x, y], i) => { const k = key(x, y); (grid.get(k) || grid.set(k, []).get(k)).push(i); });
  const onEdge = (a, b) => {
    const [ax, ay] = pts[a], [bx, by] = pts[b], dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy, out = [];
    const x0 = Math.min(ax, bx), x1 = Math.max(ax, bx), y0 = Math.min(ay, by), y1 = Math.max(ay, by);
    for (let gx = Math.floor(x0 / cell); gx <= Math.floor(x1 / cell); gx++) for (let gy = Math.floor(y0 / cell); gy <= Math.floor(y1 / cell); gy++)
      for (const i of grid.get(`${gx},${gy}`) || []) {
        if (i === a || i === b) continue;
        const [px, py] = pts[i], t = ((px - ax) * dx + (py - ay) * dy) / L2;
        if (t <= 1e-9 || t >= 1 - 1e-9) continue;
        const cr = (px - ax) * dy - (py - ay) * dx;
        if (Math.abs(cr) / Math.sqrt(L2) < 1e-6) out.push([t, i]);
      }
    return out.sort((p, q) => p[0] - q[0]).map((p) => p[1]);
  };
  const out = [], todo = faces.map((f) => [...f]);
  while (todo.length) {
    const [a, b, c] = todo.pop();
    let split = false;
    for (const [u, v, w] of [[a, b, c], [b, c, a], [c, a, b]]) {
      const mid = onEdge(u, v);
      if (!mid.length) continue;
      const chain = [u, ...mid, v];
      for (let k = 0; k < chain.length - 1; k++) todo.push([chain[k], chain[k + 1], w]);
      split = true; break;
    }
    if (!split) out.push([a, b, c]);
  }
  return out;
}
function slabTris(slabs) {
  const tris = [];   // flat list of [x,y,z] x 3
  const area2 = (r) => { let a = 0; for (let i = 0; i < r.length; i++) { const [x0, y0] = r[i], [x1, y1] = r[(i + 1) % r.length]; a += x0 * y1 - x1 * y0; } return a; };
  for (const { poly, z0, dz } of slabs) {
    const z1 = z0 + dz;
    for (const pg of poly) {
      const rings = pg.map((r, k) => {
        let q = r.slice(0, -1).filter((p, i, arr) => i === 0 || Math.hypot(p[0] - arr[i - 1][0], p[1] - arr[i - 1][1]) > 1e-9);
        // drop points that sit on a straight edge: the triangulator skips them, which would leave gaps against the walls
        for (let pass = 0; pass < 3; pass++) q = q.filter((p, i, arr) => {
          const a = arr[(i - 1 + arr.length) % arr.length], b = arr[(i + 1) % arr.length];
          const cr = (p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0]);
          return Math.abs(cr) > 1e-7 * (Math.hypot(p[0] - a[0], p[1] - a[1]) + Math.hypot(b[0] - p[0], b[1] - p[1]) + 1e-9) ** 1;
        });
        const ccw = area2(q) > 0;
        if ((k === 0) !== ccw) q = q.reverse();   // outer counter-clockwise, holes clockwise
        return q;
      });
      const V = (r) => r.map(([x, y]) => new THREE.Vector2(x, y));
      const all = rings.flat();
      const faces = fixT(THREE.ShapeUtils.triangulateShape(V(rings[0]), rings.slice(1).map(V)), all);
      for (const [a, b, c] of faces) {
        const A = all[a], B = all[b], C = all[c];
        // make each cap triangle face the right way
        const up = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]) > 0;
        const [P, Q] = up ? [B, C] : [C, B];
        tris.push([A[0], A[1], z1], [P[0], P[1], z1], [Q[0], Q[1], z1]);
        tris.push([A[0], A[1], z0], [Q[0], Q[1], z0], [P[0], P[1], z0]);
      }
      for (const r of rings) for (let i = 0; i < r.length; i++) {
        const [x0, y0] = r[i], [x1, y1] = r[(i + 1) % r.length];
        tris.push([x0, y0, z0], [x1, y1, z0], [x1, y1, z1]);
        tris.push([x0, y0, z0], [x1, y1, z1], [x0, y0, z1]);
      }
    }
  }
  return tris;
}
function stlBytes(tris) {
  // lay flat: long side along x, sitting at the origin
  let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y, z] of tris) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); z0 = Math.min(z0, z); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  const rot = y1 - y0 > x1 - x0;
  const pt = ([x, y, z]) => (rot ? [y - y0, x1 - x, z - z0] : [x - x0, y - y0, z - z0]);
  const n = tris.length / 3, buf = new ArrayBuffer(84 + 50 * n), dv = new DataView(buf);
  dv.setUint32(80, n, true);
  for (let t = 0; t < n; t++) {
    const a = pt(tris[3 * t]), b = pt(tris[3 * t + 1]), c = pt(tris[3 * t + 2]), o = 84 + 50 * t;
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const nn = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], L = Math.hypot(...nn) || 1;
    [...nn.map((x) => x / L), ...a, ...b, ...c].forEach((x, k) => dv.setFloat32(o + 4 * k, x, true));
  }
  return new Uint8Array(buf);
}
// STL from stacked slabs (free-version board parts)
export function slabsSTL(slabs) { return stlBytes(slabTris(slabs)); }

export function slug(t) { return t.replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, ""); }
export function save(name, data, type) {
  const blob = data instanceof Blob ? data : new Blob([data], { type });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
export function zip(files) {   // files: { "name": string | Uint8Array }
  const o = {};
  for (const [k, v] of Object.entries(files)) o[k] = typeof v === "string" ? strToU8(v) : v;
  return new Blob([zipSync(o, { level: 6 })], { type: "application/zip" });
}
