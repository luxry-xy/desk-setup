// Desk Extension — live, customizable 3D model.
// Units are inches. Axes: +X points toward the person sitting at the desk (desk front edge at x = 0),
// Y runs side to side, Z is up and the desk's underside is z = 0.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { STLExporter } from 'three/addons/exporters/STLExporter.js';
import { STLLoader } from 'three/addons/loaders/STLLoader.js';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import Module from 'https://cdn.jsdelivr.net/npm/manifold-3d@3.5.5/manifold.js';

const $ = id => document.getElementById(id);
const DEFAULTS = { W: 15, D: 13, H: 2, T: 9.25, HW: 7, B: 0.25, Y: 0, DW: 28.75, DD: 17.5, DT: 0.25, G: 0, GC: 8, GR: 7 };
const STUD_R = 0.1875;   // handle studs: 3/8 in across. Sockets are 0.01 in bigger.
const GF = { pitch: 42, clear: 0.5, unitH: 7, plateH: 4.65 };   // Gridfinity sizes in mm
const KEYS = Object.keys(DEFAULTS);

// ---------- read / write the inputs ----------
function readParams() {
  const p = {};
  for (const k of KEYS) {
    const el = $(k);
    if (el.type === 'checkbox') { p[k] = el.checked ? 1 : 0; continue; }
    let v = parseFloat(el.value);
    if (!Number.isFinite(v)) v = DEFAULTS[k];
    p[k] = Math.min(+el.max, Math.max(+el.min, v));
  }
  p.GC = Math.round(p.GC); p.GR = Math.round(p.GR);
  if (p.G) {
    // Tray inside = whole grid squares + 0.5 mm clearance; walls are 0.25 in each side.
    p.W = +((p.GC * GF.pitch + GF.clear) / 25.4 + 0.5).toFixed(3);
    p.D = +((p.GR * GF.pitch + GF.clear) / 25.4 + 0.5).toFixed(3);
  }
  $('W').disabled = $('D').disabled = !!p.G;
  $('gfOpts').hidden = !p.G;
  p.Tmax = +(p.D - 3.75).toFixed(2);
  p.T = Math.min(p.T, p.Tmax);
  if (p.HW > 0 && p.HW < 3) p.HW = 3;
  p.HW = Math.min(p.HW, Math.floor((p.W + 2.425) * 4) / 4);   // keep the handle's feet on the front panel
  $('T').max = p.Tmax;
  for (const k of KEYS) if ($(k).type !== 'checkbox' && document.activeElement !== $(k) && +$(k).value !== p[k]) $(k).value = p[k];
  return p;
}
function writeParams(p) { for (const k of KEYS) if (k in p) { if ($(k).type === 'checkbox') $(k).checked = !!p[k]; else $(k).value = p[k]; } }
function paramsFromHash() {
  const q = new URLSearchParams(location.hash.slice(1)), p = {};
  for (const k of KEYS) if (q.has(k) && Number.isFinite(+q.get(k))) p[k] = +q.get(k);
  return p;
}

// ---------- geometry (Manifold: robust booleans, watertight meshes for printing) ----------
const wasm = await Module({ locateFile: () => 'https://cdn.jsdelivr.net/npm/manifold-3d@3.5.5/manifold.wasm' });
wasm.setup();
const { Manifold } = wasm;
let trash = [];
const keep = m => (trash.push(m), m);
function emptyTrash() { for (const m of trash) { try { m.delete(); } catch {} } trash = []; }

// Box with every edge rounded: the hull of eight spheres.
function rbox(x1, x2, y1, y2, z1, z2, r) {
  const [ax, bx] = [Math.min(x1, x2), Math.max(x1, x2)], [ay, by] = [Math.min(y1, y2), Math.max(y1, y2)], [az, bz] = [Math.min(z1, z2), Math.max(z1, z2)];
  const rad = Math.max(0.005, Math.min(r, (bx - ax) / 2 - 0.001, (by - ay) / 2 - 0.001, (bz - az) / 2 - 0.001));
  const spheres = [];
  for (const x of [ax + rad, bx - rad]) for (const y of [ay + rad, by - rad]) for (const z of [az + rad, bz - rad])
    spheres.push(keep(keep(Manifold.sphere(rad, 16)).translate([x, y, z])));
  return keep(Manifold.hull(spheres));
}
function sbox(x1, x2, y1, y2, z1, z2) {
  return keep(keep(Manifold.cube([Math.abs(x2 - x1), Math.abs(y2 - y1), Math.abs(z2 - z1)])).translate([Math.min(x1, x2), Math.min(y1, y2), Math.min(z1, z2)]));
}
// Round rod between two points that differ along one axis; ends rounded by e (0 = flat).
function rod(a, b, r, e = 0, seg = 40) {
  const ax = [0, 1, 2].find(i => Math.abs(a[i] - b[i]) > 1e-9), len = Math.abs(a[ax] - b[ax]);
  let m;
  if (e > 0) {
    const pts = [];
    for (let i = 0; i < seg; i++) {
      const t = (i / seg) * Math.PI * 2;
      for (let j = 0; j <= 4; j++) {
        const u = (j / 4) * Math.PI / 2, rr = r - e + e * Math.cos(u);
        pts.push([rr * Math.cos(t), rr * Math.sin(t), e - e * Math.sin(u)], [rr * Math.cos(t), rr * Math.sin(t), len - e + e * Math.sin(u)]);
      }
    }
    m = keep(Manifold.hull(pts));
  } else {
    m = keep(Manifold.cylinder(len, r, r, seg));
  }
  if (ax === 0) m = keep(m.rotate([0, 90, 0]));
  if (ax === 1) m = keep(m.rotate([-90, 0, 0]));
  const start = a.map((v, i) => (i === ax ? Math.min(a[i], b[i]) : v));
  return keep(m.translate(start));
}
// Cone (or straight rod) along +X from x0 to x1, radius r0 at x0 and r1 at x1.
function coneX(x0, x1, y, z, r0, r1, seg = 40) {
  return keep(keep(keep(Manifold.cylinder(x1 - x0, r0, r1, seg)).rotate([0, 90, 0])).translate([x0, y, z]));
}
// Extrude a convex outline: hull of the same points at two depths. pts are [u, v]; place(u, v, w) gives [x, y, z].
const prism = (pts, w0, w1, place) => keep(Manifold.hull(pts.flatMap(([u, v]) => [place(u, v, w0), place(u, v, w1)])));
const union = list => keep(Manifold.union(list));
const minus = (base, tools) => keep(base.subtract(union(tools)));
function toGeometry(m) {
  const mesh = m.getMesh();
  const g = new THREE.BufferGeometry();
  const pos = new Float32Array(mesh.numVert * 3);
  for (let i = 0; i < mesh.numVert; i++) for (let k = 0; k < 3; k++) pos[i * 3 + k] = mesh.vertProperties[i * mesh.numProp + k];
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setIndex(new THREE.BufferAttribute(new Uint32Array(mesh.triVerts), 1));
  const out = toCreasedNormals(g, Math.PI / 5);
  out.computeBoundingBox();
  return out;
}

// ---------- Gridfinity ----------
// Points around a rounded rectangle (centred on cx, cy) at height z.
function rrect(cx, cy, w, h, r, z, seg = 6) {
  const pts = [];
  for (const [sx, sy, a0] of [[1, 1, 0], [-1, 1, 90], [-1, -1, 180], [1, -1, 270]])
    for (let i = 0; i <= seg; i++) {
      const a = (a0 + (i / seg) * 90) * Math.PI / 180;
      pts.push([cx + sx * (w / 2 - r) + r * Math.cos(a), cy + sy * (h / 2 - r) + r * Math.sin(a), z]);
    }
  return pts;
}
// Standard baseplate (mm, origin at the plate's lower-left corner, z = 0 at its bottom).
// Each pocket: 0.7 mm 45° chamfer, 1.8 mm straight, 2.15 mm 45° chamfer.
function gridfinityPlate(cols, rows) {
  const P = GF.pitch;
  const plate = keep(Manifold.hull([...rrect(cols * P / 2, rows * P / 2, cols * P, rows * P, 4, 0, 8), ...rrect(cols * P / 2, rows * P / 2, cols * P, rows * P, 4, GF.plateH, 8)]));
  const pocket = union([
    keep(Manifold.hull([...rrect(0, 0, 36.1, 36.1, 1.05, -0.1), ...rrect(0, 0, 40.6, 40.6, 3.3, 2.15)])),
    keep(Manifold.hull([...rrect(0, 0, 40.6, 40.6, 3.3, 2.15), ...rrect(0, 0, 40.6, 40.6, 3.3, 3.95)])),
    keep(Manifold.hull([...rrect(0, 0, 40.6, 40.6, 3.3, 3.95), ...rrect(0, 0, 42.2, 42.2, 4.1, GF.plateH + 0.1)])),
  ]);
  const cuts = [];
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) cuts.push(keep(pocket.translate([(i + 0.5) * P, (j + 0.5) * P, 0])));
  return minus(plate, cuts);
}
function gridfinityInfo(p) {
  const room = (p.H - 0.25 - 0.35) * 25.4;   // floor to just under the stop block
  return { maxU: Math.max(0, Math.floor(room / GF.unitH)), room };
}

let extras = {};   // extra downloads (mm), e.g. a separate Gridfinity baseplate
// ---------- the design ----------
function layout(p) {
  const hw = p.W / 2, yc = p.Y;
  const f = -p.B - (p.HW > 0 ? 2.4375 : 0.5);   // front end of the rails (and back face of the front panel when closed)
  const zc = -(p.H + 0.125) / 2;                // handle height
  const railLen = p.D + 1;
  const stopRear = f - p.D + 0.25 + p.T;
  return { hw, yc, f, zc, railLen, stopRear };
}

function buildParts(p) {
  const { hw, yc, f, zc, railLen, stopRear } = layout(p);
  const D = p.D, H = p.H, ribBot = Math.max(-1.3, -H + 0.2);
  try {
    // Tray: hollow rounded box, then every piece joined into one solid.
    const shell = minus(rbox(f - D, f, yc - hw, yc + hw, -H, -0.5, 0.12),
                        [rbox(f - D + 0.25, f - 0.25, yc - hw + 0.25, yc + hw - 0.25, -H + 0.25, 0.5, 0.12)]);
    const pieces = [shell,
      rbox(f - D, f, yc + hw - 0.1, yc + hw + 0.4375, -0.75, -0.5, 0.06),
      rbox(f - D, f, yc - hw - 0.4375, yc - hw + 0.1, -0.75, -0.5, 0.06),
      rbox(f, f + 0.5, yc - hw - 1.0625, yc + hw + 1.0625, -H, -0.125, 0.12),
      // Stop tab: wider at the base so it flares into the back wall, with a brace behind it.
      prism([[yc - 1.4, -0.55], [yc + 1.4, -0.55], [yc + 1, -0.125], [yc - 1, -0.125]], f - D, f - D + 0.25, (y, z, x) => [x, y, z]),
      prism([[f - D + 0.01, -0.42], [f - D - 0.32, -0.68], [f - D - 0.32, ribBot + 0.3], [f - D + 0.01, ribBot]], yc - 0.7, yc + 0.7, (x, z, y) => [x, y, z])];
    let handle = null;
    if (p.HW > 0) {
      // Two studs on the front panel. The handle is its own part and pushes onto them.
      const py = p.HW / 2 - 0.75, footR = Math.min(0.6, (H - 0.125) / 2);
      const hp = [], socks = [];
      for (const y of [yc + py, yc - py]) {
        pieces.push(rod([f + 0.45, y, zc], [f + 1.1, y, zc], STUD_R, 0.06, 32));
        hp.push(rod([f + 0.5, y, zc], [f + 2, y, zc], 0.375),
                coneX(f + 0.5, f + 0.8, y, zc, footR, 0.375),                          // flared foot on the panel
                keep(Manifold.hull([coneX(f + 1.45, f + 1.5, y, zc, 0.375, 0.375),        // blend where the post meets the bar
                                    rod([f + 2, y - 0.55, zc], [f + 2, y + 0.55, zc], 0.4375)])));
        socks.push(rod([f + 0.49, y, zc], [f + 1.15, y, zc], STUD_R + 0.005, 0, 32),
                   coneX(f + 0.49, f + 0.56, y, zc, STUD_R + 0.075, STUD_R + 0.005, 32));  // lead-in
      }
      hp.push(rod([f + 2, yc - p.HW / 2, zc], [f + 2, yc + p.HW / 2, zc], 0.4375, 0.15));
      handle = minus(union(hp), socks);
    }
    if (p.G) {
      // Rows run front to back (X), columns side to side (Y).
      pieces.push(keep(keep(gridfinityPlate(p.GR, p.GC).scale(1 / 25.4)).translate([
        f - D / 2 - p.GR * GF.pitch / 2 / 25.4, yc - p.GC * GF.pitch / 2 / 25.4, -H + 0.25])));
    }
    const tray = union(pieces);

    // Rails: slotted bar with three screw holes.
    const rails = [1, -1].map(side => {
      const yi = yc + side * (hw + 0.0625);
      const cuts = [sbox(f - railLen - 0.1, f + 0.1, yi - side * 0.1, yi + side * 0.5, -0.75, -0.4375)];
      for (let k = 0; k < 3; k++) {
        const hx = f - 1.5 - k * (railLen - 3) / 2;
        cuts.push(rod([hx, yi + side * 0.75, -1.1], [hx, yi + side * 0.75, 0.1], 0.085, 0, 24));
      }
      return minus(rbox(f - railLen, f, yi, yi + side * 1, -1, 0, 0.04), cuts);
    });

    // Stop block with two screw holes.
    const stop = minus(rbox(stopRear, stopRear + 1, yc - 1.5, yc + 1.5, -0.3, 0, 0.04),
      [rod([stopRear + 0.5, yc + 1, -0.4], [stopRear + 0.5, yc + 1, 0.1], 0.085, 0, 24),
       rod([stopRear + 0.5, yc - 1, -0.4], [stopRear + 0.5, yc - 1, 0.1], 0.085, 0, 24)]);

    extras = p.G ? { 'gridfinity-baseplate': toGeometry(gridfinityPlate(p.GC, p.GR)) } : {};
    return { 'paper-tray': toGeometry(tray), 'handle': handle ? toGeometry(handle) : new THREE.BufferGeometry(), 'left-rail': toGeometry(rails[0]), 'right-rail': toGeometry(rails[1]), 'stop-block': toGeometry(stop) };
  } finally {
    emptyTrash();
  }
}

// ---------- scene ----------
const canvas = $('c'), hint = $('hint'), warn = $('warn');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(35, 1, 0.2, 2000);
camera.up.set(0, 0, 1);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8f99, 1.6));
const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(30, -16, -24); scene.add(sun);
const fill = new THREE.DirectionalLight(0xffffff, 0.8); fill.position.set(-24, 20, 36); scene.add(fill);

const MATS = {
  'paper-tray': new THREE.MeshStandardMaterial({ color: 0xd9b885, roughness: 0.55 }),
  'handle': new THREE.MeshStandardMaterial({ color: 0xc7a373, roughness: 0.5 }),
  'left-rail': new THREE.MeshStandardMaterial({ color: 0x3f3f46, roughness: 0.5, metalness: 0.1 }),
  'right-rail': new THREE.MeshStandardMaterial({ color: 0x3f3f46, roughness: 0.5, metalness: 0.1 }),
  'stop-block': new THREE.MeshStandardMaterial({ color: 0xcc3333, roughness: 0.5 }),
};
const deskMat = new THREE.MeshStandardMaterial({ color: 0xc9cdd3, roughness: 0.8, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false });
const deskLineMat = new THREE.LineBasicMaterial({ color: 0x9aa0a8, transparent: true, opacity: 0.6 });

const parts = {};
const bins = new THREE.Group(); scene.add(bins);
const BIN_COLORS = [0x8fb8de, 0xa8d5a2, 0xf2c179, 0xd7a8e0, 0xf09a8f, 0x9fd6d2];
function placeBins(p) {
  for (const c of [...bins.children]) { c.geometry.dispose(); bins.remove(c); }
  if (!p.G) { $('gfInfo').textContent = ''; return; }
  const { f, yc } = layout(p), info = gridfinityInfo(p);
  const u = Math.min(info.maxU, 3);
  $('gfInfo').textContent = `${p.GC} × ${p.GR} grid · tray ${p.W.toFixed(2)} × ${p.D.toFixed(2)} in · fits bins up to ${info.maxU}u tall (${(info.maxU * GF.unitH)} mm)` +
    (info.maxU < 2 ? ' — make the tray taller for useful bins.' : '');
  if (!$('GB').checked || u < 1) return;
  const P = GF.pitch / 25.4, x0 = f - p.D / 2 - p.GR * P / 2, y0 = yc - p.GC * P / 2, z0 = -p.H + 0.25;
  const used = Array.from({ length: p.GR }, () => Array(p.GC).fill(false));
  const shapes = [[2, 2], [1, 2], [1, 1], [2, 1], [1, 1], [1, 3], [1, 1], [2, 2], [1, 1]];
  let n = 0;
  for (let r = 0; r < p.GR; r++) for (let c = 0; c < p.GC; c++) {
    if (used[r][c] || (r + c) % 3 === 2) continue;           // leave some empty squares
    const [h, w] = shapes[n % shapes.length];
    if (r + h > p.GR || c + w > p.GC) continue;
    let free = true; for (let i = 0; i < h; i++) for (let j = 0; j < w; j++) free = free && !used[r + i][c + j];
    if (!free) continue;
    for (let i = 0; i < h; i++) for (let j = 0; j < w; j++) used[r + i][c + j] = true;
    const g = new RoundedBoxGeometry(h * P - 0.02, w * P - 0.02, u * GF.unitH / 25.4, 3, 0.12);
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: BIN_COLORS[n % BIN_COLORS.length], roughness: 0.6 }));
    m.position.set(x0 + (r + h / 2) * P, y0 + (c + w / 2) * P, z0 + u * GF.unitH / 25.4 / 2 + 0.01);
    bins.add(m); n++;
  }
}
for (const n of Object.keys(MATS)) { parts[n] = new THREE.Mesh(new THREE.BufferGeometry(), MATS[n]); scene.add(parts[n]); }

// Desk: either a simple clear box from the inputs, or the uploaded model shown the same clear way.
const deskRoot = new THREE.Group(); scene.add(deskRoot);
const deskBox = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), deskMat);
const deskEdges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), deskLineMat);
const simpleDesk = new THREE.Group(); simpleDesk.add(deskBox, deskEdges); deskRoot.add(simpleDesk);
const upload = { outer: new THREE.Group(), turn: new THREE.Group(), up: new THREE.Group(), raw: null, turns: 0, name: '' };
upload.outer.add(upload.turn); upload.turn.add(upload.up); deskRoot.add(upload.outer);

function placeDesk(p) {
  if (!upload.raw) {
    simpleDesk.visible = true; upload.outer.visible = false;
    simpleDesk.scale.set(p.DD, p.DW, p.DT);
    simpleDesk.position.set(-p.DD / 2, 0, p.DT / 2);
    return new THREE.Box3(new THREE.Vector3(-p.DD, -p.DW / 2, 0), new THREE.Vector3(0, p.DW / 2, p.DT));
  }
  simpleDesk.visible = false; upload.outer.visible = true;
  upload.up.scale.setScalar(+$('DU').value);
  upload.up.rotation.set($('UP').value === 'y' ? Math.PI / 2 : 0, 0, 0);
  upload.turn.rotation.set(0, 0, upload.turns * Math.PI / 2);
  upload.outer.position.set(0, 0, 0);
  upload.outer.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(upload.outer, true);
  upload.outer.position.set(-b.max.x, -(b.min.y + b.max.y) / 2, p.DT + (+$('DZ').value || 0) - b.max.z);
  upload.outer.updateMatrixWorld(true);
  return new THREE.Box3().setFromObject(upload.outer, true);
}

function checkFit(p, desk) {
  const { hw, yc, f, railLen } = layout(p);
  const msgs = [];
  const back = f - railLen, sideL = yc - hw - 1.0625, sideR = yc + hw + 1.0625;
  if (back < desk.min.x - 0.01) msgs.push(`The rails run ${(desk.min.x - back).toFixed(2)} in past the back of the desk.`);
  if (sideL < desk.min.y - 0.01 || sideR > desk.max.y + 0.01) msgs.push('The tray and rails are wider than the desk.');
  warn.hidden = !msgs.length; warn.textContent = msgs.join(' ');
}

let framed = false;
function frame() {
  const box = new THREE.Box3();
  for (const m of Object.values(parts)) if (m.visible) box.expandByObject(m);
  const c = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3()).length();
  c.x += pull.max / 2;
  controls.target.copy(c);
  const d = size * 1.25 + 8;
  camera.position.set(c.x + d * 0.62, c.y - d * 0.58, c.z - d * 0.4);
  camera.near = 0.1; camera.far = d * 20; camera.updateProjectionMatrix();
}

// ---------- pull-out ----------
const slider = $('s'), sv = $('sv'), btn = $('toggle');
const pull = { pos: 0, goal: null, max: DEFAULTS.T };
function setPos(v) {
  pull.pos = Math.max(0, Math.min(pull.max, v));
  parts['paper-tray'].position.x = parts.handle.position.x = bins.position.x = pull.pos;
  slider.value = pull.pos; sv.textContent = pull.pos.toFixed(2) + ' in';
  btn.textContent = pull.pos > pull.max / 2 ? 'Push in' : 'Pull out';
}
slider.addEventListener('input', () => { pull.goal = null; setPos(+slider.value); });
btn.addEventListener('click', () => { pull.goal = pull.pos > pull.max / 2 ? 0 : pull.max; });
$('showDesk').addEventListener('change', e => { deskRoot.visible = e.target.checked; });

// ---------- rebuild on input ----------
let current = null, timer = 0, needDeskFrame = false;
function rebuild() {
  const p = readParams();
  hint.textContent = 'Building…';
  requestAnimationFrame(() => setTimeout(() => {
    try {
      const geos = buildParts(p);
      for (const [n, g] of Object.entries(geos)) { parts[n].geometry.dispose(); parts[n].geometry = g; parts[n].visible = !!g.attributes.position; }
      pull.max = p.T; slider.max = p.T; setPos(Math.min(pull.pos, p.T));
      placeBins(p);
      const desk = placeDesk(p);
      checkFit(p, desk);
      current = p;
      if (!framed) { frame(); framed = true; }
      if (needDeskFrame) { needDeskFrame = false; frameDesk(); }
      if (lookInside) { lookInside = false; frameAbove(p); }
      hint.textContent = 'Drag to rotate · scroll to zoom · right-drag to pan';
      history.replaceState(null, '', '#' + KEYS.map(k => `${k}=${p[k]}`).join('&'));
    } catch (err) {
      console.error(err);
      hint.textContent = 'Could not build that size. Try slightly different numbers.';
    }
  }, 0));
}
const schedule = () => { clearTimeout(timer); timer = setTimeout(rebuild, 250); };
for (const k of KEYS) $(k).addEventListener('input', schedule);
$('GB').addEventListener('input', () => { if (current) placeBins(current); });
// Turning Gridfinity on: pull the tray out and look down into it so the grid is visible.
let lookInside = false;
$('G').addEventListener('input', () => { if ($('G').checked) lookInside = true; });
function frameAbove(p) {
  const { f, yc } = layout(p);
  const c = new THREE.Vector3(f - p.D / 2 + p.T, yc, -p.H / 2);
  const d = Math.max(p.W, p.D) * 1.9 + 6;
  controls.target.copy(c);
  camera.position.set(c.x + d * 0.75, c.y - d * 0.35, c.z + d * 0.85);
  camera.updateProjectionMatrix();
  pull.goal = p.T;
}
for (const id of ['DU', 'UP', 'DZ']) $(id).addEventListener('input', () => { if (current) { checkFit(current, placeDesk(current)); frameDesk(); } });
$('reset').addEventListener('click', () => { writeParams(DEFAULTS); framed = false; rebuild(); });
$('share').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(location.href); $('share').textContent = 'Link copied'; }
  catch { prompt('Copy this link:', location.href); }
  setTimeout(() => { $('share').textContent = 'Copy link to this size'; }, 2000);
});

// ---------- desk upload ----------
function frameDesk() {
  if (!upload.raw) return;
  const b = new THREE.Box3().setFromObject(upload.outer, true);
  const size = b.getSize(new THREE.Vector3()).length();
  const c = new THREE.Vector3(-6, current ? current.Y : 0, -2);
  controls.target.copy(c);
  const d = Math.max(30, size * 1.1);
  camera.position.set(c.x + d * 0.62, c.y - d * 0.58, c.z - d * 0.35);
  camera.far = d * 20; camera.updateProjectionMatrix();
}
$('deskFile').addEventListener('change', async e => {
  const file = e.target.files[0]; if (!file) return;
  const ext = file.name.split('.').pop().toLowerCase();
  hint.textContent = 'Loading your desk…';
  try {
    let obj;
    if (ext === 'stl') obj = new THREE.Mesh(new STLLoader().parse(await file.arrayBuffer()));
    else if (ext === 'obj') obj = new OBJLoader().parse(await file.text());
    else obj = (await new GLTFLoader().parseAsync(ext === 'gltf' ? await file.text() : await file.arrayBuffer(), '')).scene;
    let tris = 0;
    obj.traverse(o => {
      if (o.isMesh) {
        o.material = deskMat;
        tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
      }
    });
    if (!tris) throw new Error('no meshes');
    if (upload.raw) upload.up.remove(upload.raw);
    upload.raw = obj; upload.up.add(obj); upload.turns = 0; upload.name = file.name;
    $('UP').value = ext === 'stl' ? 'z' : 'y';
    $('DZ').value = 0;
    $('deskName').textContent = `${file.name} · ${Math.round(tris).toLocaleString()} triangles`;
    $('deskFileOpts').hidden = false; $('deskBoxInputs').hidden = true;
    needDeskFrame = true; rebuild();
  } catch (err) {
    console.error(err);
    hint.textContent = 'Could not read that file. Try STL, OBJ or a single-file GLB.';
  }
});
$('turn').addEventListener('click', () => { upload.turns = (upload.turns + 1) % 4; if (current) { checkFit(current, placeDesk(current)); frameDesk(); } });
$('clearDesk').addEventListener('click', () => {
  if (upload.raw) upload.up.remove(upload.raw);
  upload.raw = null; $('deskFile').value = '';
  $('deskFileOpts').hidden = true; $('deskBoxInputs').hidden = false;
  framed = false; rebuild();
});

// ---------- downloads ----------
const CRC = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
function crc32(u8) { let c = 0xFFFFFFFF; for (let i = 0; i < u8.length; i++) c = CRC[(c ^ u8[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
function makeZip(files) {
  const enc = new TextEncoder(), chunks = [], central = [];
  let offset = 0;
  const d = new Date(), time = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
  const date = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
  for (const [name, data] of files) {
    const n = enc.encode(name), u = data instanceof Uint8Array ? data : enc.encode(data), crc = crc32(u);
    const h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(10, time, true); h.setUint16(12, date, true);
    h.setUint32(14, crc, true); h.setUint32(18, u.length, true); h.setUint32(22, u.length, true); h.setUint16(26, n.length, true);
    chunks.push(h, n, u);
    const c = new DataView(new ArrayBuffer(46));
    c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(12, time, true); c.setUint16(14, date, true);
    c.setUint32(16, crc, true); c.setUint32(20, u.length, true); c.setUint32(24, u.length, true); c.setUint16(28, n.length, true); c.setUint32(42, offset, true);
    central.push(c, n);
    offset += 30 + n.length + u.length;
  }
  const cdSize = central.reduce((a, x) => a + x.byteLength, 0);
  const e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true);
  e.setUint32(12, cdSize, true); e.setUint32(16, offset, true);
  return new Blob([...chunks, ...central, e], { type: 'application/zip' });
}
function stlBytes(geo) {
  const m = new THREE.Mesh(geo.clone().scale(25.4, 25.4, 25.4));
  m.updateMatrixWorld();
  const dv = new STLExporter().parse(m, { binary: true });
  return new Uint8Array(dv.buffer, dv.byteOffset, dv.byteLength);
}
function featureScript(p) {
  return `FeatureScript 3132;
import(path : "onshape/std/common.fs", version : "3132.0");

// Desk Extension, custom size. Made at https://luxry-xy.github.io/Desk-extension/
${p.G ? `// Gridfinity ${p.GC} x ${p.GR}: the tray is sized for the grid, but the baseplate itself is only in the STL files\n// (paper-tray.stl has it built in; gridfinity-baseplate.stl is a separate drop-in plate).\n` : ''}// Tray ${p.W} x ${p.D} in, ${p.H} in tall, pulls out ${p.T} in, handle ${p.HW ? p.HW + ' in' : 'none'}.
// Placement: desk front edge at x = 0 (+x points toward you), desk centre line at y = 0,
// desk underside at z = 0. Move the parts to your desk after inserting the feature.

function mkBox(context is Context, id is Id, x1, x2, y1, y2, z1, z2)
{
fCuboid(context, id, { "corner1" : vector(min(x1, x2), min(y1, y2), min(z1, z2)) * inch, "corner2" : vector(max(x1, x2), max(y1, y2), max(z1, z2)) * inch });
}

function cyl(context is Context, id is Id, a is Vector, b is Vector, r)
{
fCylinder(context, id, { "bottomCenter" : a * inch, "topCenter" : b * inch, "radius" : r * inch });
}

function roundAll(context is Context, id is Id, body is Query, r)
{
opFillet(context, id, { "entities" : qOwnedByBody(body, EntityType.EDGE), "radius" : r * inch });
}

function blend(context is Context, id is Id, body is Query, pts is array, radii is array)
{
var edges = [];
for (var p in pts)
edges = append(edges, qContainsPoint(qOwnedByBody(body, EntityType.EDGE), p * inch));
for (var i = 0; i < size(radii); i += 1)
{
try silent
{
opFillet(context, id + ("r" ~ i), { "entities" : qUnion(edges), "radius" : radii[i] * inch });
return;
}
}
}

function nameIt(context is Context, q is Query, n is string, c is Color)
{
setProperty(context, { "entities" : q, "propertyType" : PropertyType.NAME, "value" : n });
setProperty(context, { "entities" : q, "propertyType" : PropertyType.APPEARANCE, "value" : c });
}

annotation { "Feature Type Name" : "Pull-out paper tray (custom)" }
export const paperTray = defineFeature(function(context is Context, id is Id, definition is map)
precondition
{
annotation { "Name" : "Pull-out distance" }
isLength(definition.travel, { (inch) : [0, 0, ${p.T}] } as LengthBoundSpec);
}
{
const W = ${p.W};
const D = ${p.D};
const H = ${p.H};
const T = ${p.T};
const HW = ${p.HW};
const back = ${p.B};
const yc = ${p.Y};

const hw = W / 2;
const f = -back - (HW > 0 ? 2.4375 : 0.5);
const zc = -(H + 0.125) / 2;
const railLen = D + 1;
const stopRear = f - D + 0.25 + T;
const s = definition.travel / inch;
const tx = f + s;

mkBox(context, id + "trayOuter", tx - D, tx, yc - hw, yc + hw, -H, -0.5);
mkBox(context, id + "trayCut", tx - D + 0.25, tx - 0.25, yc - (hw - 0.25), yc + (hw - 0.25), -H + 0.25, -0.25);
opBoolean(context, id + "hollow", { "tools" : qCreatedBy(id + "trayCut", EntityType.BODY), "targets" : qCreatedBy(id + "trayOuter", EntityType.BODY), "operationType" : BooleanOperationType.SUBTRACTION });
mkBox(context, id + "lipL", tx - D, tx, yc + (hw - 0.1), yc + (hw + 0.4375), -0.75, -0.5);
mkBox(context, id + "lipR", tx - D, tx, yc - (hw + 0.4375), yc - (hw - 0.1), -0.75, -0.5);
mkBox(context, id + "panel", tx, tx + 0.5, yc - (hw + 1.0625), yc + (hw + 1.0625), -H, -0.125);
// Stop tab: wider at the base so it flares into the back wall, with a brace behind it
var tabSk = newSketchOnPlane(context, id + "tabSk", { "sketchPlane" : plane(vector(tx - D, 0, 0) * inch, vector(1, 0, 0), vector(0, 1, 0)) });
skPolyline(tabSk, "tab", { "points" : [vector(yc - 1.4, -0.55) * inch, vector(yc + 1.4, -0.55) * inch, vector(yc + 1, -0.125) * inch, vector(yc - 1, -0.125) * inch, vector(yc - 1.4, -0.55) * inch] });
skSolve(tabSk);
opExtrude(context, id + "tab", { "entities" : qSketchRegion(id + "tabSk"), "direction" : vector(1, 0, 0), "endBound" : BoundingType.BLIND, "endDepth" : 0.25 * inch });
const ribBot = max(-1.3, -H + 0.2);
var ribSk = newSketchOnPlane(context, id + "ribSk", { "sketchPlane" : plane(vector(0, yc + 0.7, 0) * inch, vector(0, -1, 0), vector(1, 0, 0)) });
skPolyline(ribSk, "rib", { "points" : [vector(tx - D + 0.01, -0.42) * inch, vector(tx - D - 0.32, -0.68) * inch, vector(tx - D - 0.32, ribBot + 0.3) * inch, vector(tx - D + 0.01, ribBot) * inch, vector(tx - D + 0.01, -0.42) * inch] });
skSolve(ribSk);
opExtrude(context, id + "rib", { "entities" : qSketchRegion(id + "ribSk"), "direction" : vector(0, -1, 0), "endBound" : BoundingType.BLIND, "endDepth" : 1.4 * inch });
opDeleteBodies(context, id + "skDel", { "entities" : qUnion([qCreatedBy(id + "tabSk", EntityType.BODY), qCreatedBy(id + "ribSk", EntityType.BODY)]) });
opBoolean(context, id + "trayJoin", { "tools" : qUnion([qCreatedBy(id + "trayOuter", EntityType.BODY), qCreatedBy(id + "lipL", EntityType.BODY), qCreatedBy(id + "lipR", EntityType.BODY), qCreatedBy(id + "panel", EntityType.BODY), qCreatedBy(id + "tab", EntityType.BODY), qCreatedBy(id + "rib", EntityType.BODY)]), "operationType" : BooleanOperationType.UNION });
const trayBody = qContainsPoint(qCreatedBy(id, EntityType.BODY), vector(tx - D / 2, yc, -H + 0.1) * inch);
try
{
roundAll(context, id + "rAll", trayBody, 0.12);
}
catch
{
roundAll(context, id + "rAll2", trayBody, 0.06);
}
if (HW > 0)
{
// Studs on the front panel: the separately printed handle pushes onto these
const py = HW / 2 - 0.75;
const studR = 0.1875;
const studEnd = tx + 1.1;
for (var side in [1, -1])
cyl(context, id + ("stud" ~ (side > 0 ? "L" : "R")), vector(tx + 0.45, yc + side * py, zc), vector(studEnd, yc + side * py, zc), studR);
opBoolean(context, id + "studJoin", { "tools" : qUnion([trayBody, qCreatedBy(id + "studL", EntityType.BODY), qCreatedBy(id + "studR", EntityType.BODY)]), "operationType" : BooleanOperationType.UNION });
blend(context, id + "studTip", trayBody, [vector(studEnd, yc + py + studR, zc), vector(studEnd, yc - py + studR, zc)], [0.06, 0.03]);
blend(context, id + "studBase", trayBody, [vector(tx + 0.5, yc + py + studR, zc), vector(tx + 0.5, yc - py + studR, zc)], [0.03]);

// Handle: its own part. Bar on two posts, each post with a flared foot that sits on the panel and a socket for a stud
const hx0 = tx + 0.5;
const footR = min(0.6, (H - 0.125) / 2);
for (var side in [1, -1])
{
const sfx = side > 0 ? "L" : "R";
cyl(context, id + ("post" ~ sfx), vector(hx0, yc + side * py, zc), vector(tx + 2, yc + side * py, zc), 0.375);
fCone(context, id + ("foot" ~ sfx), { "bottomCenter" : vector(hx0, yc + side * py, zc) * inch, "topCenter" : vector(hx0 + 0.3, yc + side * py, zc) * inch, "bottomRadius" : footR * inch, "topRadius" : 0.375 * inch });
}
cyl(context, id + "bar", vector(tx + 2, yc - HW / 2, zc), vector(tx + 2, yc + HW / 2, zc), 0.4375);
opBoolean(context, id + "handleJoin", { "tools" : qUnion([qCreatedBy(id + "postL", EntityType.BODY), qCreatedBy(id + "postR", EntityType.BODY), qCreatedBy(id + "footL", EntityType.BODY), qCreatedBy(id + "footR", EntityType.BODY), qCreatedBy(id + "bar", EntityType.BODY)]), "operationType" : BooleanOperationType.UNION });
const handleBody = qContainsPoint(qCreatedBy(id, EntityType.BODY), vector(tx + 2, yc + py, zc) * inch);
const bx = tx + 2 - sqrt(0.4375 * 0.4375 - 0.375 * 0.375);
blend(context, id + "bBar", handleBody, [vector(bx, yc + py, zc + 0.375), vector(bx, yc - py, zc + 0.375)], [0.15, 0.08]);
const hSharp = qSubtraction(qOwnedByBody(handleBody, EntityType.EDGE), qAdjacent(qCreatedBy(id + "bBar", EntityType.FACE), AdjacencyType.EDGE, EntityType.EDGE));
try
{
opFillet(context, id + "hRound", { "entities" : hSharp, "radius" : 0.08 * inch });
}
catch
{
opFillet(context, id + "hRound2", { "entities" : hSharp, "radius" : 0.04 * inch });
}
// Sockets: 0.01 in looser than the studs, with a lead-in chamfer so the handle finds the studs easily
var socks = [];
for (var side in [1, -1])
{
const sfx = side > 0 ? "L" : "R";
cyl(context, id + ("sock" ~ sfx), vector(hx0 - 0.01, yc + side * py, zc), vector(hx0 + 0.65, yc + side * py, zc), studR + 0.005);
fCone(context, id + ("lead" ~ sfx), { "bottomCenter" : vector(hx0 - 0.01, yc + side * py, zc) * inch, "topCenter" : vector(hx0 + 0.06, yc + side * py, zc) * inch, "bottomRadius" : (studR + 0.075) * inch, "topRadius" : (studR + 0.005) * inch });
socks = concatenateArrays([socks, [qCreatedBy(id + ("sock" ~ sfx), EntityType.BODY), qCreatedBy(id + ("lead" ~ sfx), EntityType.BODY)]]);
}
opBoolean(context, id + "sockCut", { "tools" : qUnion(socks), "targets" : handleBody, "operationType" : BooleanOperationType.SUBTRACTION });
nameIt(context, handleBody, "Handle", color(0.78, 0.64, 0.45));
}
nameIt(context, trayBody, "Paper Tray", color(0.85, 0.72, 0.52));

for (var side in [1, -1])
{
const rid = id + ("rail" ~ (side > 0 ? "L" : "R"));
const yi = yc + side * (hw + 0.0625);
mkBox(context, rid + "body", f - railLen, f, yi, yi + side * 1, -1, 0);
mkBox(context, rid + "slot", f - railLen - 0.1, f + 0.1, yi - side * 0.1, yi + side * 0.5, -0.75, -0.4375);
var holes = [];
for (var k = 0; k < 3; k += 1)
{
const hx = f - 1.5 - k * (railLen - 3) / 2;
cyl(context, rid + ("hole" ~ k), vector(hx, yi + side * 0.75, -1.1), vector(hx, yi + side * 0.75, 0.1), 0.085);
holes = append(holes, qCreatedBy(rid + ("hole" ~ k), EntityType.BODY));
}
opBoolean(context, rid + "cut", { "tools" : qUnion(append(holes, qCreatedBy(rid + "slot", EntityType.BODY))), "targets" : qCreatedBy(rid + "body", EntityType.BODY), "operationType" : BooleanOperationType.SUBTRACTION });
roundAll(context, rid + "round", qCreatedBy(rid + "body", EntityType.BODY), 0.04);
nameIt(context, qContainsPoint(qCreatedBy(id, EntityType.BODY), vector(f - 0.5, yi + side * 0.9, -0.2) * inch), side > 0 ? "Left Rail" : "Right Rail", color(0.25, 0.25, 0.28));
}

mkBox(context, id + "stop", stopRear, stopRear + 1, yc - 1.5, yc + 1.5, -0.3, 0);
cyl(context, id + "sh1", vector(stopRear + 0.5, yc + 1, -0.4), vector(stopRear + 0.5, yc + 1, 0.1), 0.085);
cyl(context, id + "sh2", vector(stopRear + 0.5, yc - 1, -0.4), vector(stopRear + 0.5, yc - 1, 0.1), 0.085);
opBoolean(context, id + "stopCut", { "tools" : qUnion([qCreatedBy(id + "sh1", EntityType.BODY), qCreatedBy(id + "sh2", EntityType.BODY)]), "targets" : qCreatedBy(id + "stop", EntityType.BODY), "operationType" : BooleanOperationType.SUBTRACTION });
roundAll(context, id + "rStop", qCreatedBy(id + "stop", EntityType.BODY), 0.04);
nameIt(context, qContainsPoint(qCreatedBy(id, EntityType.BODY), vector(stopRear + 0.9, yc, -0.15) * inch), "Stop Block", color(0.8, 0.2, 0.2));
});
`;
}
function readme(p) {
  const { f, railLen, stopRear } = layout(p);
  return `Desk Extension - your custom size
Made at https://luxry-xy.github.io/Desk-extension/
Re-open this size: https://luxry-xy.github.io/Desk-extension/#${KEYS.map(k => `${k}=${p[k]}`).join('&')}

Tray: ${p.W} in wide x ${p.D} in deep x ${p.H} in tall
Pull-out: ${p.T} in
Handle: ${p.HW ? p.HW + ' in wide' : 'none'}${p.G ? `\nGridfinity: ${p.GC} x ${p.GR} grid (42 mm squares) built into the tray floor; bins up to ${gridfinityInfo(p).maxU}u tall fit under the desk` : ''}
Desk: ${upload.raw ? 'uploaded model (' + upload.name + ')' : p.DW + ' x ' + p.DD + ' in'}, top ${p.DT} in thick

Files
  paper-tray.stl, ${p.HW ? 'handle.stl, ' : ''}left-rail.stl, right-rail.stl, stop-block.stl
      3D-print meshes in millimetres, placed as they sit under the desk.${p.HW ? `
      The handle prints on its own and pushes onto the two studs on the tray's front panel.
      If it is loose, add a drop of glue; if it is too tight, sand the studs lightly.` : ''}
${p.G ? '  gridfinity-baseplate.stl\n      A separate ' + p.GC + ' x ' + p.GR + ' Gridfinity baseplate (mm). Use it if you build the tray another way\n      (for example from wood) and want to drop a baseplate in. The printed tray already has one.\n' : ''}  paper_tray_custom.fs
      Onshape FeatureScript. Paste it into a Feature Studio, then add
      "Pull-out paper tray (custom)" in a Part Studio for an exact, filleted CAD model.

Installing
  1. Screw each rail under the desk with three #8 wood screws. The rails' front ends sit
     ${Math.abs(f).toFixed(2)} in behind the desk's front edge, ${(p.W + 0.125).toFixed(2)} in apart (inside faces).
     Each rail is ${railLen} in long.
  2. Slide the tray's side lips into the rail slots from the front.
  3. Push the tray all the way in. Screw the stop block on, centred between the rails,
     with its front face ${Math.abs(stopRear + 1).toFixed(2)} in behind the desk's front edge.
`;
}
$('dl').addEventListener('click', async () => {
  if (!current) return;
  const b = $('dl'); b.disabled = true; b.textContent = 'Preparing…';
  await new Promise(r => setTimeout(r, 30));
  try {
    const files = [...Object.entries(parts).filter(([, m]) => m.visible).map(([n, m]) => [n + '.stl', stlBytes(m.geometry)]),
                   ...Object.entries(extras).map(([n, g]) => [n + '.stl', stlBytes(g.clone().scale(1 / 25.4, 1 / 25.4, 1 / 25.4))])];
    files.push(['paper_tray_custom.fs', featureScript(current)], ['README.txt', readme(current)]);
    const url = URL.createObjectURL(makeZip(files));
    const a = Object.assign(document.createElement('a'), { href: url, download: `desk-extension-${current.W}x${current.D}x${current.H}in.zip` });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  } finally { b.disabled = false; b.textContent = 'Download my design (.zip)'; }
});

// ---------- start ----------
function resize() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(canvas); resize();
writeParams({ ...DEFAULTS, ...paramsFromHash() });
rebuild();
renderer.setAnimationLoop(() => {
  if (pull.goal !== null) {
    const d = pull.goal - pull.pos;
    if (Math.abs(d) < 0.01) { setPos(pull.goal); pull.goal = null; } else setPos(pull.pos + d * 0.12);
  }
  controls.update(); renderer.render(scene, camera);
});
// Exposed for testing in the browser console.
window.deskExt = { readParams, buildParts, featureScript, makeZip, stlBytes, parts, get extras() { return extras; } };
