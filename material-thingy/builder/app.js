import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { DEFAULTS, PRESETS, build, validate, groupParts, toDXF } from './model.js';
import { SHEETS, nest, toLbrn2, toSVG, LIGHTBURN_README } from './lightburn.js';

const COLORS = {
  'Main box': 0xc9a36a, 'Drawer story': 0xb48a52, 'Drawer story 1': 0xb48a52, 'Drawer story 2': 0xa07a46,
  'Marker section': 0x4a7fd8, 'Pen-pencil section': 0xd86464, 'Pen section': 0xd86464, 'Pencil section': 0x9a6ad0,
  'Sticky-note clip-on': 0xe8c440, 'Tray clip-on': 0x5fae6a,
};
const $ = s => document.querySelector(s);
const state = { ...DEFAULTS, preset: 'v41' };

// ---------- controls ----------
const form = $('#bForm');
function readForm() {
  const f = new FormData(form);
  const n = k => parseFloat(f.get(k));
  Object.assign(state, {
    L: n('L'), W: n('W'), H: n('H'), T: n('T'), HS: n('HS'),
    stories: +f.get('stories'), sections: +f.get('sections'),
    sticky: f.get('sticky') === 'on', tray: f.get('tray') === 'on', traySide: f.get('traySide'),
    notches: f.get('notches') === 'on',
  });
}
function writeForm() {
  for (const k of ['L', 'W', 'H', 'T', 'HS', 'stories', 'sections', 'traySide']) form.elements[k].value = state[k];
  for (const k of ['sticky', 'tray', 'notches']) form.elements[k].checked = !!state[k];
}
function applyPreset(id) {
  if (!PRESETS[id]) return;
  Object.assign(state, DEFAULTS, PRESETS[id]);
  state.preset = id;
  writeForm();
  document.querySelectorAll('.bpreset').forEach(b => b.setAttribute('aria-pressed', b.dataset.p === id));
  update(true);
}

// ---------- 3D view ----------
let renderer, scene, camera, controls, group, started = false;
function init3D() {
  if (started) return;
  started = true;
  const host = $('#bView');
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  host.appendChild(renderer.domElement);
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(35, 1, 0.1, 500);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a7458, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(-8, -14, 18); scene.add(sun);
  const fill = new THREE.DirectionalLight(0xffffff, 0.5); fill.position.set(12, 10, 6); scene.add(fill);
  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  camera.up.set(0, 0, 1);
  const ro = new ResizeObserver(resize); ro.observe(host);
  resize();
  (function loop() { requestAnimationFrame(loop); controls.update(); renderer.render(scene, camera); })();
}
function resize() {
  const host = $('#bView');
  const w = host.clientWidth, h = host.clientHeight;
  if (!w || !h) return;
  renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.updateProjectionMatrix();
}
function meshFor(pt, T, W) {
  const sh = new THREE.Shape(pt.outline.map(([u, v]) => new THREE.Vector2(u, v)));
  for (const h of pt.holes) sh.holes.push(new THREE.Path(h.map(([u, v]) => new THREE.Vector2(u, v))));
  const geo = new THREE.ExtrudeGeometry(sh, { depth: T, bevelEnabled: false, curveSegments: 4 });
  const U = new THREE.Vector3(...pt.place.U), V = new THREE.Vector3(...pt.place.V);
  const Nn = new THREE.Vector3().crossVectors(U, V);
  const m = new THREE.Matrix4().makeBasis(U, V, Nn).setPosition(...pt.place.O);
  if (pt.mirror) m.premultiply(new THREE.Matrix4().makeScale(1, -1, 1).setPosition(0, W, 0));
  geo.applyMatrix4(m);
  geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ color: COLORS[pt.group] ?? 0xc9a36a, roughness: 0.85, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo, mat);
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 30), new THREE.LineBasicMaterial({ color: 0x3a2a16, transparent: true, opacity: 0.55 }));
  mesh.add(edges);
  return mesh;
}
function draw(model, refit) {
  if (!started) return;
  if (group) { scene.remove(group); group.traverse(o => { o.geometry?.dispose(); o.material?.dispose?.(); }); }
  group = new THREE.Group();
  for (const pt of model.parts) group.add(meshFor(pt, model.params.T, model.params.W));
  scene.add(group);
  if (refit) {
    const box = new THREE.Box3().setFromObject(group);
    const c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3()).length();
    controls.target.copy(c);
    camera.position.set(c.x + s * 0.75, c.y - s * 1.15, c.z + s * 0.7);
    camera.near = s / 100; camera.far = s * 20; camera.updateProjectionMatrix();
  }
}

// ---------- parts list ----------
let current;
function update(refit) {
  readForm();
  const warn = validate(state);
  const model = build(state);
  current = model;
  const groups = groupParts(model.parts);
  const byGroup = {};
  for (const g of groups) (byGroup[g.part.group] = byGroup[g.part.group] || []).push(g);
  const total = model.parts.length;
  $('#bTotal').textContent = total;
  $('#bFiles').textContent = groups.length;
  const sh = SHEETS[$('#bSheet').value] || SHEETS['12x24'];
  const packed = nest(laserItems(model), sh.w, sh.h);
  $('#bSheets').textContent = packed.sheets.length;
  $('#bSheetNote').textContent = packed.tooBig.length ? `Too big for a ${sh.label} sheet: ${[...new Set(packed.tooBig)].join(', ')}. Pick a bigger sheet.` : `${packed.sheets.length} sheet${packed.sheets.length === 1 ? '' : 's'} of ${sh.label}`;
  $('#bSize').textContent = `${fmt(state.L)} × ${fmt(state.W)} × ${fmt(state.H)} in.` + (model.parts.some(p => p.group.startsWith('Drawer story')) ? ` + ${fmt(state.HS * Math.max(1, state.stories))} in. of drawers` : '');
  $('#bList').innerHTML = Object.entries(byGroup).map(([g, gs]) => `
    <tr class="bg"><th colspan="3"><span class="sw" style="background:#${(COLORS[g] ?? 0xc9a36a).toString(16).padStart(6, '0')}"></span>${g}<span class="n">${gs.reduce((s, x) => s + x.qty, 0)} pieces</span></th></tr>
    ${gs.map(x => `<tr><td>${x.name}</td><td class="n">× ${x.qty}</td><td class="n">${(x.w * 25.4).toFixed(0)} × ${(x.h * 25.4).toFixed(0)} mm</td></tr>`).join('')}`).join('');
  $('#bNotes').innerHTML = [...warn.map(w => `<li class="bad">${w}</li>`), ...model.notes.map(n => `<li>${n}</li>`)].join('');
  $('#bDownload').disabled = warn.length > 0;
  draw(model, refit);
}
const fmt = v => (+v).toFixed(2).replace(/\.?0+$/, '');

// every piece, in mm, ready for nesting
function laserItems(model) {
  const mm = l => l.map(([u, v]) => [u * 25.4, v * 25.4]);
  return model.parts.map(p => ({ name: `${p.group} - ${p.name}`, loops: [mm(p.outline), ...p.holes.map(mm)] }));
}

// ---------- download ----------
async function download() {
  const btn = $('#bDownload');
  btn.disabled = true; const old = btn.textContent; btn.textContent = 'Packing your files…';
  try {
    const { default: JSZip } = await import('https://cdn.jsdelivr.net/npm/jszip@3.10.1/+esm');
    const zip = new JSZip();
    const groups = groupParts(current.parts);
    const slug = s => s.replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '');
    const rows = [['#', 'Group', 'Part', 'Qty to cut', 'Material', 'Size (mm)', 'DXF file']];
    groups.forEach((g, i) => {
      const fn = `${String(i + 1).padStart(2, '0')}_${slug(g.part.group)}_${slug(g.name)}_x${g.qty}.dxf`;
      zip.file('dxf_mm/' + fn, toDXF(g.part));
      rows.push([i + 1, g.part.group, g.name, g.qty, `Wood, ${fmt(state.T)} in. (${(state.T * 25.4).toFixed(2)} mm)`, `${(g.w * 25.4).toFixed(1)} x ${(g.h * 25.4).toFixed(1)}`, fn]);
    });
    zip.file('parts_list.csv', rows.map(r => r.map(c => /[",]/.test(String(c)) ? `"${String(c).replace(/"/g, '""')}"` : c).join(',')).join('\n'));
    const p = current.params;
    zip.file('README.txt', [
      'Material Thingy - your custom design',
      '',
      `Box: ${fmt(p.L)} x ${fmt(p.W)} x ${fmt(p.H)} in. (${(p.L * 25.4).toFixed(1)} x ${(p.W * 25.4).toFixed(1)} x ${(p.H * 25.4).toFixed(1)} mm)`,
      `Wood thickness: ${fmt(p.T)} in. (${(p.T * 25.4).toFixed(2)} mm)`,
      `Drawer stories: ${p.notches ? p.stories : 0}${p.stories ? ` (${fmt(p.HS)} in. tall each)` : ''}`,
      `Lift-out sections: ${p.notches ? p.sections : 0}`,
      `Sticky-note clip-on: ${p.notches && p.sticky ? 'yes' : 'no'}`,
      `Tray clip-on: ${p.notches && p.tray ? 'yes (' + p.traySide + ')' : 'no'}`,
      '',
      `Pieces to cut: ${current.parts.length} (all wood, nothing is 3D printed)`,
      `Unique files: ${groups.length}. Each DXF name ends with how many to cut, e.g. _x2 = cut 2.`,
      '',
      'LightBurn: open lightburn/sheet_1.lbrn2. Every piece is already laid out on the sheet.',
      'All DXF files are in millimetres, on layer CUT.',
      'Slots are drawn at exactly the board thickness. Measure your wood first: if it is thinner, glue the joints or ask for a kerf offset.',
      'Locator tabs and floor keys are small pieces you glue into their slots.',
      '',
      'Made with the builder at https://luxry-xy.github.io/material-thingy/#build',
    ].join('\r\n'));
    // LightBurn: pieces packed onto sheets, one project per sheet
    const sh = SHEETS[$('#bSheet').value] || SHEETS['12x24'];
    const packed = nest(laserItems(current), sh.w, sh.h);
    if (packed.tooBig.length) alert(`These pieces are too big for a ${sh.label} sheet and were left out of the LightBurn files: ${[...new Set(packed.tooBig)].join(', ')}. The DXF files still have them.`);
    packed.sheets.forEach((sheet, i) => {
      zip.file(`lightburn/sheet_${i + 1}.lbrn2`, toLbrn2(sheet, sh.w, sh.h));
      zip.file(`lightburn/svg/sheet_${i + 1}.svg`, toSVG(sheet, sh.w, sh.h, `Material Thingy - sheet ${i + 1} of ${packed.sheets.length}`));
    });
    zip.file('lightburn/HOW_TO_CUT.txt', LIGHTBURN_README(packed.sheets.length, sh.label, `${fmt(current.params.T)} in. (${(current.params.T * 25.4).toFixed(2)} mm)`));
    const shot = renderer?.domElement.toDataURL('image/png');
    if (shot) zip.file('preview.png', shot.split(',')[1], { base64: true });
    const blob = await zip.generateAsync({ type: 'blob' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `material_thingy_${fmt(p.L)}x${fmt(p.W)}x${fmt(p.H)}in_mm.zip`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  } catch (e) {
    alert('Could not build the zip: ' + e.message);
  } finally { btn.textContent = old; btn.disabled = false; }
}

// ---------- wire up ----------
form.addEventListener('input', () => { state.preset = null; document.querySelectorAll('.bpreset').forEach(b => b.setAttribute('aria-pressed', 'false')); update(false); });
form.addEventListener('submit', e => e.preventDefault());
document.querySelectorAll('.bpreset').forEach(b => b.addEventListener('click', () => applyPreset(b.dataset.p)));
$('#bReset').addEventListener('click', () => { const pr = state.preset || 'v41'; Object.assign(state, DEFAULTS, PRESETS[pr]); writeForm(); update(true); });
$('#bFit').addEventListener('click', () => draw(current, true));
$('#bDownload').addEventListener('click', download);
$('#bSheet').addEventListener('change', () => update(false));

function onShow(preset) {
  init3D();
  if (preset && PRESETS[preset]) applyPreset(preset);
  else { update(true); }
  requestAnimationFrame(resize);
}
window.addEventListener('builder-show', e => onShow(e.detail));
writeForm();
update(false);
if (window.__builderPending !== undefined) onShow(window.__builderPending);
window.__builderReady = true;
