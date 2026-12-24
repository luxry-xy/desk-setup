// Monitor pole arm page: 3D viewer you can move (drag parts or use sliders), a demo animation,
// a step-by-step build animation, and the print + buy lists.
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const BASE = "files/monitor/";
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

// ---------- joints ----------
const LIM = {
  height: { min: 125, max: 330, def: 166, unit: "mm", label: "Height", hint: "collar on the pole" },
  swing: { min: -90, max: 90, def: 0, unit: "°", label: "Swing", hint: "arm around the pole" },
  elbow: { min: -140, max: 140, def: 0, unit: "°", label: "Elbow", hint: "fold the arm" },
  head: { min: -90, max: 90, def: 0, unit: "°", label: "Head", hint: "turn the TV" },
  tilt: { min: -5, max: 10, def: 0, unit: "°", label: "Tilt", hint: "a little up or down" },
  desk: { min: 12, max: 38, def: 19, unit: "mm", label: "Desk", hint: "desk top thickness" },
};
const pose = Object.fromEntries(Object.entries(LIM).map(([k, v]) => [k, v.def]));
const clamp = (k, v) => Math.min(LIM[k].max, Math.max(LIM[k].min, v));

// demo poses (each one checked for collisions in the CAD model)
const DEMO = [
  { height: 166, swing: 0, elbow: 0, head: 0, tilt: 0, cap: "Straight out: the TV sits about 34 cm in front of the pole." },
  { swing: 35, elbow: -80, head: 45, cap: "Pull it to the right. The head turns so the screen still faces you." },
  { swing: -35, elbow: 80, head: -45, cap: "…or to the left." },
  { swing: 0, elbow: 0, head: 0, height: 260, tilt: 8, cap: "Loosen the collar knob and slide it up the pole, then tip the screen back." },
  { height: 166, tilt: 0, swing: 40, elbow: -140, head: 90, cap: "Fold it flat against the pole when you need the desk space." },
  { swing: 0, elbow: 0, head: 0, height: 125, tilt: -5, cap: "Lowest setting: the TV stops just above the desk." },
];

// ---------- build steps ----------
const STEPS = [
  { t: "Build the desk clamp", d: "Press an M8 nut into the hex pocket under the bottom jaw. Thread the M8 × 60 bolt up through it; its head sits in the clamp knob. Stick the red TPU grip onto the pressure pad and set the pad on the tip of the screw.",
    add: ["Desk clamp", "Clamp screw M8 x 60", "Clamp knob", "Clamp pressure pad", "Clamp pad grip"], need: ["Desk clamp", "Clamp knob", "Pressure pad + TPU grip", "M8 × 60 bolt", "M8 nut"], cam: "low" },
  { t: "Clamp it to the back edge of the desk", d: "Pull the desk about 2 cm from the wall. Slide the clamp onto the back edge with the socket facing up, then turn the knob until the pad bites. Hand tight is plenty.",
    add: [], need: ["The clamp"], desk: true, cam: "low" },
  { t: "Glue the pole, then drop it in", d: "The night before: coat the upper pole's spigot with 2-part epoxy, push it fully into the lower pole, and press the cap into the top. Once it's cured, push the pole into the clamp socket and slide the M8 × 70 bolt through both cross holes. The knob goes on the end with a nut inside.",
    add: ["Pole, lower", "Pole, upper", "Pole cap", "Socket cross bolt M8 x 70", "Socket bolt knob"], need: ["Both pole halves + cap", "2-part epoxy", "M8 × 70 bolt", "M8 nut", "M8 washer", "Socket knob"], desk: true },
  { t: "Slide on the red stop collar", d: "Press an M8 nut into the collar's side pocket, slide the collar down the pole to the height you want, and lock it with the M8 × 30 bolt and its knob. This collar holds the height even if the arm knob slips.",
    add: ["Stop collar", "Stop collar screw M8 x 30", "Stop collar knob"], need: ["Stop collar", "M8 × 30 bolt", "M8 nut", "Small knob"], desk: true },
  { t: "Add the arm collar and link 1", d: "Nut in the side pocket, then slide the arm collar down onto the stop collar. The M8 × 30 bolt and its knob set how stiffly the arm swings.",
    add: ["Arm collar + link 1", "Collar screw M8 x 30", "Collar knob"], need: ["Arm collar + link 1", "M8 × 30 bolt", "M8 nut", "Collar knob"], desk: true },
  { t: "Fit link 2 at the elbow", d: "Drop an M8 × 45 bolt up through link 1 so its head sits in the hex pocket underneath. Add the red TPU washer, then link 2 on top, then a washer and the elbow knob (nut inside).",
    add: ["Elbow bolt M8 x 45", "Elbow friction washer", "Link 2", "Elbow knob"], need: ["Link 2", "TPU washer", "M8 × 45 bolt", "M8 nut", "M8 washer", "Elbow knob"], desk: true },
  { t: "Fit the tilt head", d: "Same as the elbow: the M8 × 45 bolt goes up through the head's hex pocket, then the TPU washer, the end of link 2, a washer and the head knob.",
    add: ["Tilt head", "Head bolt M8 x 45", "Head friction washer", "Head knob"], need: ["Tilt head", "TPU washer", "M8 × 45 bolt", "M8 nut", "M8 washer", "Head knob"], desk: true },
  { t: "Screw the VESA plate to the TV", d: "Lay the TV face down on a towel and unscrew the stand. Screw the plate on with 4 M4 screws, counterbores facing you. Snug, not tight: they go into the TV's plastic.",
    add: ["VESA plate", "VESA screw M4 x 12 LB", "VESA screw M4 x 12 LT", "VESA screw M4 x 12 RB", "VESA screw M4 x 12 RT", "Curtis LEDVD152A TV (estimated size)", "Screen"],
    need: ["VESA plate", "4 × M4 screws", "The TV"], desk: true, tvOnly: true },
  { t: "Hang the TV", d: "With a helper holding the TV, slide the plate's tongue between the head's two cheeks with a TPU washer on each side. Push the M8 × 60 bolt through and put the tilt knob (nut inside) on the end.",
    add: ["Tilt friction washer L", "Tilt friction washer R", "Tilt bolt M8 x 60", "Tilt knob"], need: ["TV with plate", "2 TPU washers", "M8 × 60 bolt", "M8 nut", "M8 washer", "Tilt knob"], desk: true },
  { t: "Set the friction", d: "Tighten each knob just until that joint holds still on its own, but you can still move it by hand. Start with the tilt knob: the TV's weight pulls on it the most. Route the cables along the arm with a couple of Velcro ties.",
    add: [], need: ["Velcro cable ties"], desk: true, demo: true },
];

// ---------- buy list ----------
const AMZ = (q) => "https://www.amazon.com/s?k=" + encodeURIComponent(q);
const BUY = [
  { q: 1, n: "M8 × 70 hex bolt", why: "pole cross bolt", s: "M8 x 70mm hex head bolt zinc" },
  { q: 2, n: "M8 × 60 hex bolt", why: "desk clamp screw, tilt hinge", s: "M8 x 60mm hex head bolt zinc" },
  { q: 2, n: "M8 × 45 hex bolt", why: "elbow, head", s: "M8 x 45mm hex head bolt zinc" },
  { q: 2, n: "M8 × 30 hex bolt", why: "two collar thumbscrews", s: "M8 x 30mm hex head bolt zinc" },
  { q: 7, n: "M8 hex nut", why: "pressed into the printed pockets", s: "M8 hex nut zinc" },
  { q: 4, n: "M8 flat washer", why: "under the elbow, head, tilt and socket knobs", s: "M8 flat washer zinc" },
  { q: 4, n: "M4 × 12 screw", why: "VESA plate → TV (try the stand's screws first)", s: "M4 x 12mm machine screw" },
  { q: 1, n: "2-part epoxy", why: "glues the pole halves", s: "2 part epoxy 5 minute" },
  { q: 1, n: "PETG filament, 1 kg", why: "about 0.87 kg for every printed part", s: "PETG filament 1.75mm 1kg" },
  { q: 1, n: "TPU filament (any scrap)", why: "about 5 g: grip pad + 4 friction washers", s: "TPU filament 1.75mm 95A" },
  { q: 1, n: "Velcro cable ties", why: "optional, for the cables", s: "velcro cable ties" },
];

// ---------- 3D ----------
const COL = (c, mat) => {
  const k = c.join(",");
  if (mat === "steel") return new THREE.MeshStandardMaterial({ color: 0xb6b9be, metalness: 0.65, roughness: 0.35 });
  if (k === "0.86,0.86,0.89") return new THREE.MeshStandardMaterial({ color: 0xd3d5da, roughness: 0.75 });
  if (k === "0.8,0.12,0.14") return new THREE.MeshStandardMaterial({ color: 0xcc1f24, roughness: 0.7 });
  if (k === "0.12,0.12,0.13") return new THREE.MeshStandardMaterial({ color: 0x2b2b2e, roughness: 0.6 });
  if (k === "0.16,0.22,0.32") return new THREE.MeshStandardMaterial({ color: 0x1d2a3d, roughness: 0.25, metalness: 0.2 });
  return new THREE.MeshStandardMaterial({ color: 0x18181a, roughness: 0.5 });
};

const view = $("#mviewer");
const canvasBox = $(".v-canvas", view);
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setClearColor(0x000000, 0);
renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
renderer.outputColorSpace = THREE.SRGBColorSpace;
canvasBox.prepend(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(32, 1, 5, 8000);
camera.up.set(0, 0, 1);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.addEventListener("start", () => { camGoal = null; });
controls.target.set(0, 170, 150);
const HOME = new THREE.Vector3(1250, -380, 820);
camera.position.copy(HOME);
scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8070, 1.6));
const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(400, 700, 900); scene.add(sun);
const fill = new THREE.DirectionalLight(0xffffff, 0.6); fill.position.set(-600, -200, 300); scene.add(fill);

let C;                          // model constants
const N = {};                   // pivot nodes
const meshes = {};              // by part name
let desk;

function makeRig(json, bin) {
  C = json.consts;
  const root = new THREE.Group(); scene.add(root);
  const g = (parent, x = 0, y = 0, z = 0) => { const n = new THREE.Group(); n.position.set(x, y, z); parent.add(n); return n; };
  N.fixed = g(root);
  N.low = g(root);
  N.slide = g(root);
  N.swing = g(N.slide, 0, C.PY, 0); const c1 = g(N.swing, 0, -C.PY, 0);
  N.elbow = g(c1, 0, C.EY, 0); const c2 = g(N.elbow, 0, -C.EY, 0);
  N.head = g(c2, 0, C.HY0, 0); const c3 = g(N.head, 0, -C.HY0, 0);
  N.tilt = g(c3, 0, C.HY, C.HZ); const tl = g(N.tilt, 0, -C.HY, -C.HZ);
  const holder = { null: N.fixed, low: N.low, slide: N.slide, c1, c2, c3, tilt: tl };
  for (const m of json.meshes) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(bin, m.v[0], m.v[1]), 3));
    geo.setIndex(new THREE.BufferAttribute(new Uint32Array(bin, m.i[0], m.i[1]), 1));
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, COL(m.color, m.mat));
    mesh.userData = { name: m.name, group: m.group, home: new THREE.Vector3() };
    holder[m.group].add(mesh);
    meshes[m.name] = mesh;
  }
  desk = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0x5a3f2c, roughness: 0.85 }));
  desk.userData = { name: "Desk", group: "desk" };
  scene.add(desk);
}

function applyPose() {
  N.low.position.z = C.B0 - pose.desk;
  N.slide.position.z = pose.height - 166;
  N.swing.rotation.z = THREE.MathUtils.degToRad(pose.swing);
  N.elbow.rotation.z = THREE.MathUtils.degToRad(pose.elbow);
  N.head.rotation.z = THREE.MathUtils.degToRad(pose.head);
  N.tilt.rotation.x = THREE.MathUtils.degToRad(pose.tilt);
  desk.scale.set(620, 460, pose.desk);
  desk.position.set(0, 230, -pose.desk / 2);
  for (const k in LIM) {
    const r = $(`input[data-j="${k}"]`); if (!r) continue;
    r.value = pose[k];
    $(`output[data-j="${k}"]`).textContent = Math.round(pose[k]) + " " + LIM[k].unit;
  }
}

function resize() {
  const w = canvasBox.clientWidth, h = canvasBox.clientHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(canvasBox);

// ---------- dragging parts ----------
const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
const JOINT_OF = { slide: "height", c1: "swing", c2: "elbow", c3: "head", tilt: "head" };
let drag = null;
function pick(e) {
  const r = renderer.domElement.getBoundingClientRect();
  ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ptr, camera);
  return ray;
}
function planeHit(plane) { const p = new THREE.Vector3(); return ray.ray.intersectPlane(plane, p) ? p : null; }
function pivotWorld(node) { return node.getWorldPosition(new THREE.Vector3()); }
renderer.domElement.addEventListener("pointerdown", (e) => {
  if (mode !== "move") return;
  pick(e);
  const vis = Object.values(meshes).filter((m) => m.visible);
  const hit = ray.intersectObjects(vis, false)[0];
  if (!hit) return;
  const grp = hit.object.userData.group;
  let j = JOINT_OF[grp];
  if (!j) return;
  if (grp === "tilt" && e.shiftKey) j = "tilt";
  stopDemo();
  controls.enabled = false;
  renderer.domElement.setPointerCapture(e.pointerId);
  const node = { swing: N.swing, elbow: N.elbow, head: N.head }[j];
  if (node) {
    const c = pivotWorld(node);
    const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -hit.point.z);
    const p = planeHit(plane) || hit.point;
    drag = { j, c, plane, a0: Math.atan2(p.y - c.y, p.x - c.x), v0: pose[j] };
  } else {
    // height or tilt: vertical plane through the hit point, facing the camera
    const n = new THREE.Vector3().subVectors(camera.position, hit.point); n.z = 0; n.normalize();
    const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(n, hit.point);
    drag = { j, plane, z0: hit.point.z, v0: pose[j], y0: e.clientY };
  }
  flash(j);
});
renderer.domElement.addEventListener("pointermove", (e) => {
  if (!drag) { hover(e); return; }
  pick(e);
  const p = planeHit(drag.plane); if (!p) return;
  if (drag.j === "height") pose.height = clamp("height", drag.v0 + (p.z - drag.z0));
  else if (drag.j === "tilt") pose.tilt = clamp("tilt", drag.v0 + (drag.y0 - e.clientY) * 0.15);
  else {
    let d = Math.atan2(p.y - drag.c.y, p.x - drag.c.x) - drag.a0;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    const want = drag.v0 + THREE.MathUtils.radToDeg(d);
    pose[drag.j] = clamp(drag.j, want);
    if (want !== pose[drag.j]) toast(`${LIM[drag.j].label} stops at ${Math.round(pose[drag.j])}° so nothing hits.`);
  }
  applyPose();
});
const endDrag = () => { if (drag) { drag = null; controls.enabled = true; } };
renderer.domElement.addEventListener("pointerup", endDrag);
renderer.domElement.addEventListener("pointercancel", endDrag);
function hover(e) {
  if (mode !== "move") { renderer.domElement.style.cursor = ""; return; }
  pick(e);
  const hit = ray.intersectObjects(Object.values(meshes).filter((m) => m.visible), false)[0];
  const j = hit && JOINT_OF[hit.object.userData.group];
  renderer.domElement.style.cursor = j ? "grab" : "";
  status.textContent = j ? `Drag to move: ${LIM[j].label.toLowerCase()} (${LIM[j].hint})${hit.object.userData.group === "tilt" ? " · hold Shift to tilt" : ""}` : "";
}
const status = $(".v-status", view);
let toastT;
function toast(msg) { const t = $(".v-toasts", view); t.textContent = msg; t.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("on"), 1600); }
function flash(j) { const r = $(`.m-row[data-j="${j}"]`); if (r) { r.classList.add("hot"); setTimeout(() => r.classList.remove("hot"), 700); } }

// ---------- sliders ----------
function sliders() {
  const box = $(".m-sliders", view);
  box.innerHTML = Object.entries(LIM).map(([k, v]) => `
    <label class="m-row" data-j="${k}"><span><b>${v.label}</b> <i>${v.hint}</i></span>
      <input type="range" data-j="${k}" min="${v.min}" max="${v.max}" step="1" value="${v.def}"><output data-j="${k}"></output></label>`).join("");
  $$("input", box).forEach((r) => r.addEventListener("input", () => { stopDemo(); pose[r.dataset.j] = +r.value; applyPose(); }));
}

// ---------- tweening ----------
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
let tween = null;
function tweenTo(target, ms = 1400) {
  return new Promise((res) => {
    const from = { ...pose };
    tween = { from, target, t0: performance.now(), ms, res };
  });
}
function stepTween(now) {
  if (!tween) return;
  const k = Math.min(1, (now - tween.t0) / tween.ms), e = ease(k);
  for (const j in tween.target) if (j in pose) pose[j] = tween.from[j] + (tween.target[j] - tween.from[j]) * e;
  applyPose();
  if (k >= 1) { const r = tween.res; tween = null; r(); }
}
let demoOn = false, demoRun = 0;
const playBtn = $("[data-play]", view);
async function demo() {
  const run = ++demoRun;
  demoOn = true; playBtn.textContent = "Stop"; playBtn.setAttribute("aria-pressed", "true");
  for (let i = 0; demoOn && run === demoRun; i = (i + 1) % DEMO.length) {
    const { cap, ...p } = DEMO[i];
    caption(cap);
    await tweenTo(p, 1500);
    await new Promise((r) => setTimeout(r, 1200));
  }
}
function stopDemo() {
  demoOn = false; demoRun++; tween = null;
  playBtn.textContent = "Play animation"; playBtn.setAttribute("aria-pressed", "false"); caption("");
}
function caption(t) { const c = $(".v-caption", view); c.textContent = t; c.classList.toggle("on", !!t); }
playBtn.addEventListener("click", () => (demoOn ? stopDemo() : (setMode("move"), demo())));
$("[data-reset]", view).addEventListener("click", () => { stopDemo(); Object.keys(LIM).forEach((k) => (pose[k] = LIM[k].def)); applyPose(); camera.position.copy(HOME); controls.target.set(0, 170, 150); });

// ---------- build mode ----------
let mode = "move", step = 0, drops = [], camGoal = null;
const CAM_BUILD = { p: new THREE.Vector3(1250, -380, 820), t: new THREE.Vector3(0, 170, 150) };
const CAM_LOW = { p: new THREE.Vector3(430, -300, 230), t: new THREE.Vector3(0, 25, -10) };
const ALL_ADDED = (i) => new Set(STEPS.slice(0, i + 1).flatMap((s) => s.add));
function showStep(i, animate = true) {
  step = Math.max(0, Math.min(STEPS.length - 1, i));
  const S = STEPS[step];
  const have = ALL_ADDED(step);
  for (const [n, m] of Object.entries(meshes)) {
    m.visible = have.has(n);
    m.position.set(0, 0, 0);
  }
  desk.visible = !!S.desk;
  // step 9 (TV on the plate) shows the TV on its own, lifted off the arm, like it is lying on a table
  const loose = S.tvOnly;
  N.tilt.position.set(0, C.HY, C.HZ + (loose ? 190 : 0));
  drops = animate ? S.add.filter((n) => meshes[n]).map((n) => ({ m: meshes[n], t0: performance.now() + 120 * S.add.indexOf(n) })) : [];
  for (const d of drops) d.m.position.z = 140;
  if (S.demo && animate) { setTimeout(() => mode === "build" && step === STEPS.length - 1 && tweenTo({ swing: 30, elbow: -70, head: 40, tilt: 6 }, 1600).then(() => tweenTo({ swing: 0, elbow: 0, head: 0, tilt: 0 }, 1600)), 400); }
  camGoal = S.cam === "low" ? CAM_LOW : CAM_BUILD;
  const side = $(".b-side", view);
  $(".b-count", side).textContent = `Step ${step + 1} of ${STEPS.length}`;
  $(".b-title", side).textContent = S.t;
  $(".b-text", side).textContent = S.d;
  $(".b-need", side).innerHTML = S.need.map((x) => `<span class="chip">${x}</span>`).join("");
  $$(".b-dots button", side).forEach((b, k) => b.setAttribute("aria-current", k === step ? "step" : "false"));
  $("[data-bprev]", side).disabled = step === 0;
  $("[data-bnext]", side).textContent = step === STEPS.length - 1 ? "Start over ↺" : "Next step →";
}
function setMode(m) {
  mode = m;
  view.classList.toggle("is-build", m === "build");
  $$("[data-vtab]", view).forEach((b) => b.setAttribute("aria-selected", b.dataset.vtab === m));
  $$("[data-vpane]", view).forEach((p) => (p.hidden = p.dataset.vpane !== m));
  if (m === "build") {
    stopDemo(); Object.keys(LIM).forEach((k) => k !== "desk" && (pose[k] = LIM[k].def)); applyPose(); showStep(step);
  } else {
    for (const mm of Object.values(meshes)) { mm.visible = true; mm.position.set(0, 0, 0); }
    desk.visible = true; N.tilt.position.set(0, C.HY, C.HZ); drops = []; camGoal = CAM_BUILD;
  }
  setTimeout(resize, 0);
}
let buildTimer = null;
function buildPlay() {
  const b = $("[data-bplay]", view);
  if (buildTimer) { clearInterval(buildTimer); buildTimer = null; b.textContent = "▶ Play build"; return; }
  b.textContent = "■ Stop"; showStep(0);
  buildTimer = setInterval(() => { if (step >= STEPS.length - 1) { clearInterval(buildTimer); buildTimer = null; b.textContent = "▶ Play build"; return; } showStep(step + 1); }, 4200);
}
function buildUI() {
  const side = $(".b-side", view);
  $(".b-dots", side).innerHTML = STEPS.map((s, i) => `<button aria-label="Step ${i + 1}: ${s.t}"></button>`).join("");
  $$(".b-dots button", side).forEach((b, i) => b.addEventListener("click", () => showStep(i)));
  $("[data-bprev]", side).addEventListener("click", () => showStep(step - 1));
  $("[data-bnext]", side).addEventListener("click", () => showStep(step === STEPS.length - 1 ? 0 : step + 1));
  $("[data-bplay]", view).addEventListener("click", buildPlay);
  $$("[data-vtab]", view).forEach((b) => b.addEventListener("click", () => setMode(b.dataset.vtab)));
  view.addEventListener("keydown", (e) => {
    if (mode !== "build") return;
    if (e.key === "ArrowRight") showStep(step + 1); else if (e.key === "ArrowLeft") showStep(step - 1);
  });
}

function loop(now) {
  stepTween(now);
  for (const d of drops) {
    const k = Math.min(1, Math.max(0, (now - d.t0) / 700));
    d.m.position.z = 140 * (1 - ease(k));
  }
  if (camGoal) {
    camera.position.lerp(camGoal.p, 0.08); controls.target.lerp(camGoal.t, 0.08);
    if (camera.position.distanceTo(camGoal.p) < 2) camGoal = null;
  }
  controls.update();
  renderer.render(scene, camera);
  requestAnimationFrame(loop);
}

// ---------- lists ----------
function lists(printParts) {
  const tb = $("#m-print-rows");
  tb.innerHTML = printParts.map((p) => `<tr>
    <td class="qty">${p.qty}×</td>
    <td><b>${p.name}</b><div class="pnote">${p.note} Supports: ${p.supports.toLowerCase()}.</div></td>
    <td><span class="tag ${p.mat === "TPU" ? "tpu" : "pla"}">${p.mat}</span> <span class="pnote">${p.color.toLowerCase()}</span></td>
    <td class="dim">${p.size.join(" × ")} mm<br>~${p.grams} g</td>
    <td><a href="${BASE + p.file}" download>STL</a></td></tr>`).join("");
  const tot = (m) => printParts.filter((p) => p.mat === m).reduce((a, p) => a + p.grams, 0);
  const petg = tot("PETG"), tpu = tot("TPU");
  const hours = Math.round(petg / 14);
  $("#m-stats").innerHTML = [
    [printParts.reduce((a, p) => a + p.qty, 0), "printed parts"],
    [`~${(petg / 1000).toFixed(2)} kg`, "PETG (+ ~" + tpu + " g TPU)"],
    [`~${hours} h`, "of printing, roughly"],
    [BUY.slice(0, 7).reduce((a, b) => a + b.q, 0), "bolts, nuts, washers & screws"],
  ].map(([b, s]) => `<div class="stat"><b>${b}</b><span>${s}</span></div>`).join("");
  const cl = $("#m-buy");
  const saved = JSON.parse(localStorageGet("ma-buy") || "{}");
  cl.innerHTML = BUY.map((b, i) => `<label class="check"><input type="checkbox" data-i="${i}" ${saved[i] ? "checked" : ""}>
    <span class="${saved[i] ? "done" : ""}"><b>${b.q} × ${b.n}</b> <span class="pnote">· ${b.why}</span> <a href="${AMZ(b.s)}" target="_blank" rel="noopener">find ↗</a></span></label>`).join("");
  $$("input", cl).forEach((c) => c.addEventListener("change", () => {
    saved[c.dataset.i] = c.checked; localStorageSet("ma-buy", JSON.stringify(saved));
    c.nextElementSibling.classList.toggle("done", c.checked);
  }));
  $("[data-copy]").addEventListener("click", async () => {
    const txt = "Monitor arm: shopping list\n" + BUY.map((b) => `- ${b.q} x ${b.n} (${b.why})`).join("\n");
    try { await navigator.clipboard.writeText(txt); $("#m-copied").textContent = "Copied."; } catch { $("#m-copied").textContent = "Couldn't copy. Select the list instead."; }
  });
}
function localStorageGet(k) { try { return localStorage.getItem(k); } catch { return null; } }
function localStorageSet(k, v) { try { localStorage.setItem(k, v); } catch {} }

// ---------- start ----------
(async () => {
  sliders(); buildUI();
  try {
    const [json, bin, printParts] = await Promise.all([
      fetch(BASE + "viewer.json").then((r) => r.json()),
      fetch(BASE + "viewer.bin").then((r) => r.arrayBuffer()),
      fetch(BASE + "parts.json").then((r) => r.json()),
    ]);
    lists(printParts);
    makeRig(json, bin);
    applyPose(); resize();
    $(".v-loading", view).remove();
    requestAnimationFrame(loop);
    window.__ma = { pose, applyPose, showStep, setMode, camera, controls, renderer, scene };
  } catch (err) {
    $(".v-loading", view).textContent = "Couldn't load the 3D model. Open this page from the website (not the file on your computer).";
    console.error(err);
  }
})();
