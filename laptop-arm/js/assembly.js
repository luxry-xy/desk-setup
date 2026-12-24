// Click-through assembly guide. Each step has a 3D picture: new parts in colour, earlier parts ghosted.
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { buildRig, GHOST, mat } from "./rig.js";
import { secNames, CATALOG } from "./geom.js";

const ARM = { sw: 0, sh: -35, el: 35, wr: 0, off: 0, leg: 0 };
function steps(d, n = 2, free = false) {
  const j = n + 1;   // joints per arm: shoulder, elbows, wrist
  const tray = ["tray", "fin", "rails", "bumper"];
  const s = [
    { t: "Test fit", show: ["tray", "fin"], hi: ["fin"], pose: { ...ARM, leg: 1 }, s: "Push one fin tab into the tray slot: snug, not loose.", use: ["1 × Tray plate", "1 × Tray fin layer"],
      x: "Cut one tray fin layer and the tray plate first. Push a fin tab into its tray slot: it should be snug, not loose. If it's loose or won't go in, change the plywood thickness in <b>Change sizes</b> (under the 3D model) to what you measured and download fresh files." },
    { t: "Glue the clamp", show: ["clamp"], hi: ["clamp"], s: "Stack outer, outer, inner, inner, outer, outer. Nut in the pocket. Clamp overnight.", hw: ["1 × M6 nut", "Wood glue"],
      x: "Stack the layers: outer, outer, inner, inner, outer, outer. Drop the M6 nut into its pocket in the inner layers first, and line the inner pieces up with the outer edges. Clamp overnight." },
    { t: "Glue the arms", show: ["arm"], hi: ["arm"], s: "Glue layers in pairs, then the rungs. Let the next section sit in the gap while it dries.", hw: ["Wood glue"],
      x: n === 2 ? "Lower arm layers in pairs. Slide the lower rung through both lower arms and glue. Glue a spacer pair between each pair of upper plates, then glue the upper rung through the two inner plates. Keep a lower arm between each pair of plates while it dries so the gaps come out right."
        : `Your arm has ${n} sections that alternate: the ${secNames(n).filter((_, i) => i % 2 === 0).join(" and ").toLowerCase()} are solid (glue their layers in pairs, then glue the rung through both), and the ${secNames(n).filter((_, i) => i % 2 === 1).join(" and ").toLowerCase()} are plate pairs (glue a spacer pair between each pair of plates, then the rung through the two inner plates). Keep the next section between each pair of plates while it dries so the gaps come out right.` },
    { t: "Build the tray", show: tray, hi: ["fin", "rails", "bumper"], pose: { ...ARM, leg: 1 }, s: "Fins into the tray (open slots down), then the rails and lip. Press on the bumpers.", hw: ["Wood glue"],
      x: (n % 2 ? "Glue the 4 fin plates into the tray one by one (they're not glued in pairs: each pair straddles the last arm section), open slots pointing down." : "Glue the fin layers in pairs, then glue both fins (open slots pointing down) into the tray plate.") + " Then glue in both guardrails, the back rail and the front lip. Press the 4 TPU bumper pieces onto the edge." },
  ];
  if (d === 1) s.push({ t: "Build the desk base", show: ["base", "feet"], hi: ["base", "feet"], baseHome: true, s: "Brace through both sides and glue. Foot caps on the ends. Top tabs stay unglued.", hw: ["Wood glue"],
    x: "Slide the brace's end tabs through the two sides and glue. The brace goes on the back, behind where the fins hang. Push a TPU foot cap onto each end. Don't glue the top tabs: they just drop into the tray." });
  else s.push({ t: "Fit the folding legs", show: [...tray, "legs", "legHw", "feet"], hi: ["legs", "legHw", "feet"], pose: { ...ARM, leg: 1 }, s: "Knuckles on the legs, brackets under the tray, then bolt each hinge with rubber washers.", hw: ["8 × M3 × 12 flat-head bolts + 8 nuts", "4 × M5 × 35 bolts", "8 × M5 steel washers"],
    x: "Glue a knuckle onto each leg top tab and push foot caps onto the bottom ends. Bolt the 4 brackets under the tray with M3 flat-heads (mirrored ones on the left). At each hinge: M5 bolt, washer, bracket ear, rubber washer, knuckle, rubber washer, bracket ear, washer, M5 knob." });
  s.push(
    { t: "Prep the knobs", show: ["clampKnob", "swivelHw", "jointHw", ...(d === 2 ? ["legHw"] : [])], hi: ["clampKnob", "swivelHw", "jointHw", "legHw"], only: true, s: "Press a nut into every knob and the M6 bolt head into the clamp knob. Grip onto the pad.", hw: [`${2 * j + 1} × M8 nuts`, "1 × M6 × 40 bolt", ...(d === 2 ? ["4 × M5 nuts"] : []), "Super glue"],
      x: "Press an M8 nut into every M8 knob (a vise or a bolt and washer works), and the M6 bolt head into the round clamp knob (pocket side). Glue the TPU grip onto the top of the clamp pressure pad. A dab of super glue keeps them put." },
    { t: "Clamp it on", show: ["clamp", "clampKnob"], hi: ["clamp", "clampKnob"], board: true, s: "Pad on the bottom bar, slide onto the shelf, spin the knob tight plus one firm twist.",
      x: "Set the pressure pad on the clamp's bottom bar, walls down around the bar and grip side up. Slide the clamp onto the shelf board, then spin the round knob until the pad presses the shelf, plus one firm twist. The pad can't spin or fall out, so the bolt never digs into your shelf. Make sure the shelf itself is screwed down." },
    { t: "Add the swivel", show: ["clamp", "clampKnob", "yoke", "swivelHw"], hi: ["yoke", "swivelHw"], board: true, s: "Flat-head bolt down through the yoke and the front jaw. Washer and knob underneath.", hw: ["1 × M8 × 45 countersunk bolt", "1 × M8 steel washer"],
      x: "Drop the flat-head M8 bolt down through the yoke and the clamp's front jaw. Add a washer and an M8 knob underneath." },
    { t: "Mount both arms", show: ["clamp", "clampKnob", "yoke", "swivelHw", "arm", "jointHw"], hi: ["arm", "jointHw"], board: true, s: "Each joint: bolt, steel washer, plate, rubber washer, part, rubber washer, plate, steel washer, knob.", hw: [`${2 * j} × M8 × 40 hex bolts`, `${4 * j} × M8 steel washers`],
      x: "At each joint: bolt from the inside, steel washer, plate or yoke ear, 1 mm rubber washer, the part in the middle, 1 mm rubber washer, plate or ear, steel washer, knob on the outside. The wrist bolts stay in the upper arms." },
    { t: "Drop the tray on", show: ["clamp", "clampKnob", "yoke", "swivelHw", "arm", "jointHw", ...tray, "legs", "legHw", "feet"], hi: [...tray, "legs", "legHw", "feet"], board: true, s: "Lower the fin slots onto the wrist bolts, then tighten the wrist knobs.", use: ["The finished tray" + (d === 2 ? " (legs folded)" : "")],
      x: (n % 2 ? "Lower both fin pairs onto the wrist bolts, one fin each side of the last arm section." : "Lower both fin slots onto the wrist bolts, between the arm plates.") + " Tighten the wrist knobs." + (d === 2 ? " Fold the legs flat first and tighten their knobs." : "") },
    { t: "Adjust and load", show: "all", hi: "all", board: true, pose: { sw: 20, sh: -60, el: 60, wr: -5, off: 0, leg: 0 }, s: "Loosen, move, tighten. Snug every knob before the laptop goes on.",
      x: "Loosen a knob, move, tighten. Work both knobs of a joint together. Snug everything before the laptop goes on, and check the <b>Precautions</b> for your sizes." },
    { t: "HDMI cradle (optional)", show: ["cradle"], hi: ["cradle"], cradle: true, only: true, s: "Glue back, spacer, spacer, front. Screw it to the shelf upright.", hw: ["2 × #6 × 1-1/4″ wood screws", "Wood glue"],
      x: "Glue back → spacer → spacer → front. Screw it to the shelf upright, then drop the hub in, USB ports up." },
  );
  if (free) {
    // print-only version: same order, printed pins and press fits instead of bolts and glue
    const nm = secNames(n);
    const armUse = nm.flatMap((x, i) => (i % 2 === 0 ? [`2 × ${x} (printed solid)`, `1 × ${x} rung`] : [`2 × ${x} plate, outer`, `2 × ${x} plate, inner (with spacer)`, `1 × ${x} rung`]));
    const F = {
      "Test fit": { t: "Test print", s: "Print one fin and the tray piece with the fin slots. The tab should press in snugly.", use: ["1 × Tray plate piece", "1 × Tray fin"],
        x: "Print one tray fin and the tray plate piece that has the fin slots first. Push the fin tab into its slot: it should press in snugly. If it's loose or won't go, change the layer thickness in <b>Change sizes</b> (under the 3D model) and download fresh files. Also run one knob onto one pin before printing the rest." },
      "Glue the clamp": { t: "Fit the clamp screw", show: ["clamp", "clampKnob"], hi: ["clamp", "clampKnob"], s: "Slide the screw block into the window in the clamp's bottom bar, then thread the screw up through it.", hw: [], use: ["1 × C-clamp (one piece)", "1 × Clamp screw block", "1 × Clamp screw with knob", "1 × Clamp pressure pad", "1 × Clamp pad grip"],
        x: "The clamp prints as one solid part, so there's nothing to glue. Slide the screw block sideways into the window in the bottom bar, then thread the clamp screw up through the bar and the block from underneath. Set the TPU grip on the pressure pad: the clamp pressure holds it in place." },
      "Glue the arms": { t: "Put the arms together", s: "Press each rung through its pair of arms. The plate sections' spacers are already printed on.", hw: [], use: armUse,
        x: "Solid sections print as one 1/2″ part each. Press each rung through its two arm pieces: it's a snug fit (tap it with a mallet if needed). On the plate sections the spacer is printed onto the inner plate, so the outer plate just sits against it until the pins go in." },
      "Build the tray": { s: "Slide the tray pieces together on their dovetails, press in the fins (open slots down), rails and lip, then the bumpers.", hw: [], use: ["Tray plate pieces", info2(n), "2 × Guardrail", "Back rail piece(s)", "1 × Front lip", "4 × Edge bumper quarter"],
        x: "Lay the tray pieces flat and push the dovetails together from above. Press the fins into the tray (open slots pointing down), then the guardrails, back rail and front lip. The fins lock the tray pieces together. Press the 4 TPU bumper pieces onto the edge. A tab that printed loose can take a drop of any glue." },
      "Build the desk base": { s: "Slide the brace pieces together, press the brace into both sides, foot caps on.", hw: [],
        x: "Join the brace pieces on their dovetails, then press the brace's end tabs into the two sides. Push a TPU foot cap onto each end. The top tabs just drop into the tray." },
      "Fit the folding legs": { s: "Knuckles press onto the leg tabs, brackets peg under the tray, then pin each hinge with TPU washers.", hw: ["8 × Bracket peg"],
        x: "Press a knuckle onto each leg top tab and push foot caps onto the bottom ends. Peg the 4 brackets under the tray (mirrored ones on the left). At each hinge: hinge pin, bracket ear, TPU washer, knuckle, TPU washer, bracket ear, hinge knob." },
      "Prep the knobs": { t: "Check the threads", s: "Run every knob onto a pin once, all the way, so each thread is clean before it carries load.", hw: [],
        x: "Screw every knob all the way onto a pin and back off, and run the clamp screw through its block. If one is tight, clean the thread with a few turns back and forth. Nothing gets glued." },
      "Clamp it on": { s: "Pad on the bottom bar, slide onto the shelf, spin the knob until the pad presses the shelf, then snug.",
        x: "Set the pressure pad on the clamp's bottom bar, walls down around the bar and grip side up. Slide the clamp onto the shelf board and spin the round knob until the pad presses the shelf, then snug it by hand: printed threads don't need force. Make sure the shelf itself is screwed down." },
      "Add the swivel": { s: "Countersunk pin down through the yoke and the front jaw. PETG washer and knob underneath.", hw: [],
        x: "Drop the countersunk pin down through the yoke and the clamp's front jaw. Add a PETG washer and a knob underneath." },
      "Mount both arms": { s: "Each joint: pin, PETG washer, plate, TPU washer, part, TPU washer, plate, PETG washer, knob.", hw: [],
        x: "At each joint: pin from the inside, PETG washer, plate or yoke ear, TPU friction washer, the part in the middle, TPU friction washer, plate or ear, PETG washer, knob on the outside. The wrist pins stay in the upper arms." },
      "Drop the tray on": { s: "Lower the fin slots onto the wrist pins, then snug the wrist knobs." },
      "Adjust and load": { s: "Loosen, move, snug. Check the heaviest laptop in the Precautions, and re-snug every week or two.",
        x: "Loosen a knob, move, tighten. Work both knobs of a joint together. Printed parts relax a little over the first days, so re-snug the knobs now and then, and check the <b>Precautions</b> for the heaviest laptop your sizes hold." },
      "HDMI cradle (optional)": { s: "Back and spacers are one print. Glue on the front and screw it to the shelf upright.", hw: ["2 × #6 × 1-1/4″ wood screws (or strong double-sided tape)", "Glue"] },
    };
    for (const st of s) if (F[st.t]) { const f = F[st.t]; if (f.x === undefined && f.s) f.x = st.x.replace(/bolts?/g, (m) => (m === "bolt" ? "pin" : "pins")); Object.assign(st, f); }
  }
  return s;
}
const info2 = (n) => (n % 2 ? "4 × Tray fin plate" : "2 × Tray fin");

const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const clamp01 = (t) => Math.max(0, Math.min(1, t));
const lerpPose = (a, b, t) => Object.fromEntries(Object.keys({ ...a, ...b }).map((k) => [k, (a[k] || 0) + ((b[k] || 0) - (a[k] || 0)) * t]));

export function createAssembly(root) {
  const box = root.querySelector(".a-canvas"), title = root.querySelector(".a-title"), text = root.querySelector(".a-text");
  const count = root.querySelector(".a-count"), dots = root.querySelector(".a-dots"), need = root.querySelector(".a-need");
  const prev = root.querySelector("[data-prev]"), next = root.querySelector("[data-next]"), playBtn = root.querySelector("[data-asm-play]");
  const ov = box.querySelector(".a-ov"), ovStep = ov.querySelector(".ov-step"), ovTitle = ov.querySelector(".ov-title"), ovLine = ov.querySelector(".ov-line"), ovChips = ov.querySelector(".ov-chips"), ovBar = box.querySelector(".a-bar");
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  box.prepend(renderer.domElement);
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a7f70, 1.7));
  const sun = new THREE.DirectionalLight(0xffffff, 2); sun.position.set(-500, 900, 1500); scene.add(sun);
  const camera = new THREE.PerspectiveCamera(30, 1, 5, 20000); camera.up.set(0, 0, 1);
  const controls = new OrbitControls(camera, renderer.domElement); controls.enableDamping = true;
  let dirty = true; controls.addEventListener("change", () => (dirty = true));
  const board = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0xe9e4da, roughness: 0.9 }));
  scene.add(board);

  let capturing = false;
  let rig = null, info = null, list = [], i = 0, P = null, names = new Map();
  // ---- what each step uses: printed / laser parts counted from the model, plus the bought hardware ----
  const visFor = (s, m) => {
    const tag = m.userData.tag, all = s.show === "all";
    let vis = s.cradle ? tag === "cradle" : all ? tag !== "cradle" : s.show.includes(tag);
    if (m.userData.group === "base") vis = vis && !!s.baseHome;
    return vis;
  };
  const isHi = (s, m) => s.show === "all" || s.hi.includes(m.userData.tag);
  function partsFor(k) {
    const s = list[k], prevHi = new Set();
    // only list what's new in this step
    for (let q = 0; q < k; q++) if (!list[q].only && list[q].show !== "all") for (const m of rig.meshes) if (visFor(list[q], m) && isHi(list[q], m)) prevHi.add(m);
    const c = new Map();
    for (const m of rig.meshes) {
      const t = m.userData.tpl; if (!t || !visFor(s, m) || !isHi(s, m)) continue;
      if (s.show === "all" || (prevHi.has(m) && !s.only)) continue;
      const n = names.get(t) || t; c.set(n, (c.get(n) || 0) + 1);
    }
    return [...[...c].map(([n, q]) => `${q} × ${n}`), ...(s.hw || [])];
  }
  function setModel(inf, p) {
    info = inf; P = p;
    if (rig) { scene.remove(rig.root); rig.dispose(); }
    rig = buildRig(info, { cradle: true });
    rig.setDesk(0, 0);
    scene.add(rig.root);
    for (const m of rig.meshes) m.userData.home = m.position.clone();
    names = new Map(info.parts.filter((x) => x.tpl).map((x) => [x.tpl, x.meta?.name || CATALOG[x.tpl]?.name || x.tpl]));
    list = steps(info.design, info.N, !!info.free);
    list.forEach((s, k) => (s.parts = s.use || partsFor(k)));
    i = Math.min(i, list.length - 1);
    dots.innerHTML = list.map((s, k) => `<button aria-label="Step ${k + 1}: ${s.t}"></button>`).join("");
    [...dots.children].forEach((b, k) => b.addEventListener("click", () => { stop(); go(k); }));
    stop();
    go(i);
  }

  // ---- a step's picture, built so it can be drawn at any time t (seconds into the step) ----
  let anim = null, lastView = null;
  function viewFor(k) {
    const s = list[k];
    rig.baseNode.position.set(0, 0, 0);
    rig.setPose(s.pose || ARM);
    const bb = new THREE.Box3();
    for (const m of rig.meshes) if (visFor(s, m) && (isHi(s, m) || !s.only)) { m.updateWorldMatrix(true, false); bb.expandByObject(m); }
    const c = bb.getCenter(new THREE.Vector3()), r = bb.getSize(new THREE.Vector3()).length() / 2 || 200;
    const dir = new THREE.Vector3(0.85, 1.0, 0.7).normalize();
    const dist = (r / Math.sin((camera.fov * Math.PI) / 360)) * (camera.aspect < 1 ? 1.25 / camera.aspect : 1.05) * (shifted ? 1.12 : 1);
    return { pos: c.clone().addScaledVector(dir, dist), target: c, dist };
  }
  // each part is hidden (0), ghosted (1) or solid (2); changes between them fade instead of popping
  const stateFor = (s, m) => (!visFor(s, m) ? 0 : isHi(s, m) ? 2 : 1);
  const GHOST_COL = GHOST.color.clone(), tmpCol = new THREE.Color();
  function setup(k, from) {
    const s = list[k];
    const view = viewFor(k);
    rig.cradleNode.visible = true;
    // parts that arrive in this step fly in, grouped by kind
    const fresh = [], fades = [];
    for (const m of rig.meshes) {
      m.position.copy(m.userData.home);
      const was = m.userData.st || 0, now = stateFor(s, m);
      if (now === 2 && was !== 2 && s.show !== "all") fresh.push(m);
      else if (now !== was) fades.push({ m, was, now });
      m.userData.st = now;
    }
    const order = [...new Set(fresh.map((m) => m.userData.tpl || m.userData.tag))];
    // busier steps get more time: 1.5 s to 3 s
    const dur = Math.min(3, Math.max(1.5, 1.4 + 0.16 * Math.max(0, order.length - 1) + 0.09 * (s.parts || []).length));
    const flyStart = 0.2, flyT = Math.min(0.75, dur * 0.4);
    const gap = order.length > 1 ? Math.max(0, Math.min(0.16, (dur - 0.45 - flyStart - flyT) / (order.length - 1))) : 0;
    const cen = view.target, up = new THREE.Vector3(0, 0, 1);
    const fly = fresh.map((m) => {
      m.updateWorldMatrix(true, false);
      const wp = new THREE.Box3().setFromObject(m).getCenter(new THREE.Vector3());
      const out = wp.clone().sub(cen).setZ(0);
      const off = up.clone().multiplyScalar(view.dist * 0.16).addScaledVector(out, 0.18);
      const p0 = m.parent.worldToLocal(wp.clone()), p1 = m.parent.worldToLocal(wp.clone().add(off));
      const fm = mat(m.userData.color).clone(); fm.transparent = true; fm.opacity = 0;
      return { m, d: p1.sub(p0), delay: flyStart + order.indexOf(m.userData.tpl || m.userData.tag) * gap, mat: fm };
    });
    for (const f of fades) {
      const key = f.now === 2 || (f.now === 0 && f.was === 2) ? f.m.userData.color : f.m.userData.color;
      f.mat = mat(key).clone(); f.mat.transparent = true;
      f.c0 = f.was === 2 ? mat(f.m.userData.color).color.clone() : GHOST_COL.clone();
      f.c1 = f.now === 2 ? mat(f.m.userData.color).color.clone() : GHOST_COL.clone();
      f.o0 = [0, GHOST.opacity, 1][f.was]; f.o1 = [0, GHOST.opacity, 1][f.now];
      f.m.visible = true;
    }
    const prevPose = anim ? lerpPose(anim.fromPose, anim.s.pose || ARM, 1) : (s.pose || ARM);
    anim = { k, s, view, fly, fades, from: from || view, fromPose: s.cradle || (anim && anim.s.cradle) ? (s.pose || ARM) : prevPose,
      dur, flyT, flyEnd: fly.length ? Math.max(...fly.map((f) => f.delay)) + flyT : 0.6,
      camT: Math.min(0.85, dur * 0.45), board0: board.visible ? board.material.opacity : 0, board1: s.board ? 1 : 0 };
    board.material.transparent = true;
    if (s.board) { board.scale.set(380, 240, P.B); board.position.set(0, -120, -P.B / 2); }
    // settle everything that doesn't change
    for (const m of rig.meshes) {
      if (fly.some((f) => f.m === m) || fades.some((f) => f.m === m)) continue;
      const st = m.userData.st;
      m.visible = st > 0;
      if (st) m.material = st === 2 ? mat(m.userData.color) : GHOST;
    }
    return anim;
  }
  // draw step `anim` at time t; t = Infinity draws the finished step
  const smoother = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * t * (t * (t * 6 - 15) + 10));
  const outQuart = (t) => 1 - Math.pow(1 - clamp01(t), 4);
  function draw(t) {
    const a = anim, s = a.s, ct = smoother(t / a.camT);
    rig.setPose(lerpPose(a.fromPose, s.pose || ARM, ct));
    // a slow drift around the model keeps the hold from feeling frozen
    const drift = (Math.min(t, a.dur + 1) - a.dur / 2) * 0.035;
    const vp = a.view.pos.clone().sub(a.view.target).applyAxisAngle(new THREE.Vector3(0, 0, 1), drift).add(a.view.target);
    camera.position.lerpVectors(a.from.pos, vp, ct);
    controls.target.lerpVectors(a.from.target, a.view.target, ct);
    camera.near = a.view.dist / 50; camera.far = a.view.dist * 20; camera.updateProjectionMatrix();
    camera.lookAt(controls.target);
    lastView = { pos: camera.position.clone(), target: controls.target.clone() };
    if (shifted && camera.aspect >= 1) {
      // slide the camera so the model sits up and to the right, clear of the caption card
      const hh = camera.position.distanceTo(controls.target) * Math.tan((camera.fov * Math.PI) / 360), hw = hh * camera.aspect;
      const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0), up = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
      const mv = right.multiplyScalar(-0.3 * hw).addScaledVector(up, -0.22 * hh);
      camera.position.add(mv); controls.target.add(mv); camera.lookAt(controls.target);
    }
    for (const f of a.fly) {
      const u = clamp01((t - f.delay) / a.flyT), e = outQuart(u);
      f.m.visible = true;
      f.m.position.copy(f.m.userData.home).addScaledVector(f.d, 1 - e);
      f.mat.opacity = smoother(u * 1.8);
      f.mat.depthWrite = f.mat.opacity > 0.95;
      f.m.material = u >= 1 ? mat(f.m.userData.color) : f.mat;
    }
    const fu = smoother(t / 0.45);
    for (const f of a.fades) {
      if (fu >= 1) { f.m.visible = f.now > 0; if (f.now) f.m.material = f.now === 2 ? mat(f.m.userData.color) : GHOST; continue; }
      f.mat.color.lerpColors(f.c0, f.c1, fu);
      f.mat.opacity = f.o0 + (f.o1 - f.o0) * fu;
      f.mat.depthWrite = f.mat.opacity > 0.95;
      f.m.visible = true; f.m.material = f.mat;
    }
    board.material.opacity = a.board0 + (a.board1 - a.board0) * fu;
    board.material.depthWrite = board.material.opacity > 0.95;
    board.visible = board.material.opacity > 0.01;
    dirty = true;
  }

  function text4(k) {
    const s = list[k];
    title.textContent = s.t; text.innerHTML = s.x;
    count.textContent = `Step ${k + 1} of ${list.length}`;
    need.innerHTML = s.parts.length ? `<b>This step uses</b><ul>${s.parts.map((x) => `<li>${x}</li>`).join("")}</ul>` : "";
    prev.disabled = k === 0; next.disabled = k === list.length - 1;
    [...dots.children].forEach((b, k2) => b.setAttribute("aria-current", k2 === k ? "step" : "false"));
    ovStep.textContent = `Step ${k + 1} / ${list.length}`;
    ovTitle.textContent = s.t; ovLine.textContent = s.s || "";
    ovChips.innerHTML = s.parts.map((x) => `<span>${x}</span>`).join("");
  }
  // click-through: jump straight to the finished step (parts still drop in, quickly)
  function go(k) {
    i = Math.max(0, Math.min(list.length - 1, k));
    text4(i);
    setup(i, lastView);
    if (!playing) { quick = performance.now(); }
    draw(playing ? 0 : 0);
  }

  // ---- play the whole build as an animation ----
  let playing = false, t0 = 0, quick = 0;
  let shifted = false;
  function shift(on) {
    shifted = on;
    camera.updateProjectionMatrix();
  }
  function play() {
    if (playing) return stop();
    if (i >= list.length - 1) i = 0;
    playing = true; box.classList.add("playing"); playBtn.textContent = "❚❚ Pause"; shift(true);
    go(i); t0 = performance.now();
  }
  function stop() {
    if (!playing) return;
    playing = false; box.classList.remove("playing"); playBtn.textContent = "▶ Play animation"; shift(false);
    if (anim) { anim.view = viewFor(anim.k); anim.from = anim.view; draw(1e9); }
  }
  function tick(now) {
    if (!anim) return;
    if (playing) {
      const t = (now - t0) / 1000;
      draw(t);
      const total = list.length;
      ovBar.style.setProperty("--p", ((i + Math.min(1, t / anim.dur)) / total).toFixed(4));
      if (t >= anim.dur) {
        if (i >= list.length - 1) { stop(); return; }
        go(i + 1); t0 = now;
      }
    } else if (quick) {
      // click-through uses a faster version of the same motion
      const t = (now - quick) / 1000;
      draw(t);
      if (t > Math.max(anim.flyEnd, anim.camT, 0.45) + 0.1) { quick = 0; }
    }
  }

  prev.addEventListener("click", () => { stop(); go(i - 1); });
  next.addEventListener("click", () => { stop(); go(i + 1); });
  playBtn.addEventListener("click", play);
  controls.addEventListener("start", () => { if (quick) { draw(1e9); quick = 0; } if (playing) stop(); });
  root.addEventListener("keydown", (e) => { if (e.key === "ArrowRight") { stop(); go(i + 1); } if (e.key === "ArrowLeft") { stop(); go(i - 1); } if (e.key === " " && e.target === root) { e.preventDefault(); play(); } });
  function resize() {
    if (capturing) return;
    const w = box.clientWidth, h = box.clientHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h; shift(shifted);
    if (anim) { anim.view = viewFor(anim.k); if (!playing && !quick) { anim.from = anim.view; draw(1e9); } }
    dirty = true;
  }
  new ResizeObserver(resize).observe(box);
  let visible = false;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; dirty = true; if (!visible) stop(); }).observe(box);
  renderer.setAnimationLoop((now) => {
    if (!visible || capturing) return;
    tick(now);
    if (!playing && !quick) controls.update();
    if (dirty) { renderer.render(scene, camera); dirty = false; }
  });
  resize();

  // ---- video capture: draws any frame of the whole build to a 1280×720 picture with captions ----
  const cap = {
    begin(w = 1280, h = 720) {
      capturing = true; stop();
      renderer.setPixelRatio(1); renderer.setSize(w, h, false); camera.aspect = w / h; shift(true);
      this.w = w; this.h = h;
      this.c2 = Object.assign(document.createElement("canvas"), { width: w, height: h });
      return list.map((s) => ({ t: s.t }));
    },
    // set up step k; returns its length in seconds
    step(k) { i = k; text4(k); setup(k, k > 0 ? (this.endView || null) : null); return anim.dur + (k === list.length - 1 ? 1.2 : 0); },
    frame(t, q = 0.92) {
      draw(t);
      renderer.render(scene, camera);
      this.endView = { ...lastView };
      const g = this.c2.getContext("2d"), W = this.w, H = this.h, s = list[i];
      const bgr = g.createLinearGradient(0, 0, 0, H); bgr.addColorStop(0, "#f6f4ef"); bgr.addColorStop(1, "#ebe7de");
      g.fillStyle = bgr; g.fillRect(0, 0, W, H);
      g.drawImage(renderer.domElement, 0, 0, W, H);
      const font = '"Inter", "Helvetica Neue", Arial, sans-serif';
      // progress bar
      const prog = (i + Math.min(1, t / anim.dur)) / list.length;
      g.fillStyle = "rgba(0,0,0,.08)"; g.fillRect(0, 0, W, 5);
      g.fillStyle = "#cc1f24"; g.fillRect(0, 0, W * prog, 5);
      // caption card, fades in with the step
      const last = i === list.length - 1;
      const al = Math.min(smoother(t / 0.25), last ? 1 : smoother((anim.dur - t) / 0.2 + 0.0001));
      g.globalAlpha = al;
      g.font = `600 30px ${font}`;
      const tw = g.measureText(s.t).width;
      g.font = `400 19px ${font}`;
      const lines = wrap(g, s.s || "", 560);
      g.font = `500 16px ${font}`;
      const chips = s.parts.map((x) => ({ x, w: g.measureText(x).width + 22 }));
      const rows = []; let row = [], rw = 0;
      for (const c of chips) { if (rw + c.w > 560 && row.length) { rows.push(row); row = []; rw = 0; } row.push(c); rw += c.w + 8; }
      if (row.length) rows.push(row);
      const cw = Math.max(tw, 560) + 48, chh = 30 + 26 + 40 + lines.length * 27 + (rows.length ? 14 + rows.length * 38 : 0) + 22;
      const x0 = 36, y0 = H - 36 - chh;
      g.fillStyle = "rgba(255,255,255,.93)"; rr(g, x0, y0, cw, chh, 16); g.fill();
      g.fillStyle = "#cc1f24"; g.font = `700 14px ${font}`; g.fillText(`STEP ${i + 1} OF ${list.length}`, x0 + 24, y0 + 36);
      g.fillStyle = "#161616"; g.font = `650 30px ${font}`; g.fillText(s.t, x0 + 24, y0 + 74);
      g.fillStyle = "#444"; g.font = `400 19px ${font}`;
      lines.forEach((l, n) => g.fillText(l, x0 + 24, y0 + 108 + n * 27));
      let y = y0 + 108 + lines.length * 27 + 4;
      g.font = `500 16px ${font}`;
      for (const r of rows) {
        let x = x0 + 24;
        for (const c of r) { g.fillStyle = "#f1eee8"; rr(g, x, y, c.w, 30, 15); g.fill(); g.fillStyle = "#222"; g.fillText(c.x, x + 11, y + 20); x += c.w + 8; }
        y += 38;
      }
      g.globalAlpha = 1;
      g.fillStyle = "rgba(0,0,0,.45)"; g.font = `600 15px ${font}`; g.textAlign = "right";
      g.fillText("Laptop Arm + Mini Desk", W - 30, H - 30); g.textAlign = "left";
      return this.c2.toDataURL("image/jpeg", q);
    },
  };
  return { setModel, go, play, stop, cap };
}
function wrap(g, txt, w) {
  const out = []; let line = "";
  for (const word of txt.split(" ")) { const t = line ? line + " " + word : word; if (g.measureText(t).width > w && line) { out.push(line); line = word; } else line = t; }
  if (line) out.push(line);
  return out;
}
function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
