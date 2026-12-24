// Wires the page together: sizes -> model -> 3D viewer, assembly steps, precautions and downloads.
import { DEFAULTS, LIMITS, CATALOG, build, laserParts, printParts, freeBoardParts, polyArea, bbox, bumperQuarter, secNames, lengths } from "./geom.js";
import { runChecks } from "./checks.js";
import { AMAZON } from "./amazon-items.js";
import { createViewer } from "./viewer.js";
import { createAssembly } from "./assembly.js";
import { partFiles, nest, svg, dxf, bumperSTL, slabsSTL, slug, save, zip } from "./files.js";

const $ = (s, r = document) => r.querySelector(s);
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };

const P = { ...DEFAULTS, ...(store.get("dpSizes") || {}) };
let design = store.get("dpDesign") === 2 ? 2 : 1;
P.mode = store.get("dpMode") === "free" ? "free" : "paid";   // free = print-only build, paid = store-bought bolts, plywood and glue
const FREE = () => P.mode === "free";
let unit = store.get("dpUnit") === "mm" ? "mm" : "in";
let withCradle = store.get("dpCradle") !== false;
let autoFix = store.get("dpAuto") !== false;
// "enter your own size": lets a field go past its slider, up to a sanity cap
const custom = store.get("dpCustom") || {};
const HARD = { W: 3000, D: 3000, H: 1500, L1: 3000, L2: 3000, L3: 3000, L4: 3000, B: 200, T: 25, kg: 50, bedW: 5000, bedH: 5000, printBed: 2000 };
const maxOf = (k) => (custom[k] ? HARD[k] : LIMITS[k][1]);
// sizes saved earlier above a slider's end count as custom
for (const k of Object.keys(HARD)) if (P[k] > LIMITS[k][1] + 1e-6) custom[k] = true;
let lastEdited = null, pendingNotes = [], editedNow = null;
let info = null, checks = null;

// ---------- size editor ----------
const FIELDS = [
  ["Tray & mini desk", [["W", "Tray width", "Side to side."], ["D", "Tray depth", "Front to back."], ["H", "Mini desk height", "Desk surface to the top of the tray, in desk mode."]]],
  ["Arm", [["L1", "Lower arm", "Bolt to bolt."], ["L2", "Upper arm", "Bolt to bolt."], ["L3", "Section 3", "Bolt to bolt."], ["L4", "Section 4", "Bolt to bolt."]]],
  ["Your setup", [["B", "Shelf board thickness", "What the clamp grips."], ["T", "Plywood thickness", "Measure it: “1/4 inch” is often 5.5–6.1 mm."], ["kg", "Laptop weight", "For the load check only."]]],
  ["Your machines", [["bedW", "Laser bed width", ""], ["bedH", "Laser bed height", ""], ["printBed", "3D printer bed", "Square bed size."]]],
];
const isLen = (k) => k !== "kg" && k !== "N";
const armName = (k) => secNames(P.N)[+k[1] - 1];
const toU = (k, v) => (isLen(k) && unit === "in" ? v / 25.4 : v);
const fromU = (k, v) => (isLen(k) && unit === "in" ? v * 25.4 : v);
const uLabel = (k) => (k === "kg" ? "kg" : unit === "in" ? "in" : "mm");
const stepOf = (k) => (k === "kg" ? 0.1 : k === "T" ? (unit === "in" ? 0.005 : 0.05) : unit === "in" ? 0.05 : 1);
const fmtU = (k, v) => { const x = toU(k, v); return k === "kg" ? x.toFixed(1) : unit === "in" ? x.toFixed(k === "T" ? 3 : 2) : x.toFixed(k === "T" ? 2 : 0); };
const mmIn = (v) => (unit === "in" ? `${(v / 25.4).toFixed(2)}″` : `${Math.round(v)} mm`);

const NAMES_BASE = Object.fromEntries(FIELDS.flatMap(([, fs]) => fs.map(([k, l]) => [k, l])));
const NAMES = new Proxy({}, { get: (_, k) => (k === "N" ? "Arm sections" : /^L\d$/.test(k) ? armName(k) : NAMES_BASE[k]) });
const valTxt = (k, v) => (k === "N" ? String(v) : `${fmtU(k, v)}${k === "kg" ? " kg" : unit === "in" ? "″" : " mm"}`);
function renderSizes() {
  document.querySelectorAll(".size-fields").forEach((host) => {
    const compact = host.classList.contains("compact");
    host.innerHTML = `<div class="sizes-head">
        <div class="seg" role="group" aria-label="Units"><button data-unit="in">inches</button><button data-unit="mm">mm</button></div>
        <label class="toggle" title="When a size causes a problem, other sizes change to fix it"><input type="checkbox" data-auto ${autoFix ? "checked" : ""}> Auto-fix problems</label>
        <button class="btn" data-reset-sizes>${compact ? "Reset" : "Back to original sizes"}</button>
      </div>` + FIELDS.map(([g, fs]) => `<fieldset><legend>${g}</legend>${g === "Arm" ? `
      <div class="sz sz-sec"><span class="sz-l" title="More sections reach further with shorter pieces">Arm sections</span>
        <div class="seg" role="group" aria-label="Arm sections">${[2, 3, 4].map((n) => `<button data-n="${n}" aria-pressed="${P.N === n}">${n}</button>`).join("")}</div></div>` : ""}${fs.filter(([k]) => (!/^L[34]$/.test(k) || +k[1] <= P.N) && !(FREE() && /^bed/.test(k))).map(([k, label, hint]) => (FREE() && k === "T" ? [k, "Part thickness", "Flat printed parts. Slots and tabs are sized to match."] : [k, label, hint])).map(([k, label, hint]) => `
      <div class="sz" data-k="${k}"><span class="sz-l" title="${hint}">${/^L\d$/.test(k) ? armName(k) : label}${hint && !compact ? `<small>${hint}</small>` : ""}</span>
        <input type="range" min="${toU(k, LIMITS[k][0])}" max="${toU(k, LIMITS[k][1])}" step="${stepOf(k)}" value="${toU(k, P[k])}">
        <span class="sz-n"><input type="number" inputmode="decimal" min="${toU(k, LIMITS[k][0])}" max="${toU(k, maxOf(k))}" step="${stepOf(k)}" value="${fmtU(k, P[k])}"><i>${uLabel(k)}</i></span>
        <label class="sz-own"><input type="checkbox" ${custom[k] ? "checked" : ""}> Enter your own size (no limit)</label></div>`).join("")}</fieldset>`).join("");
    host.querySelectorAll(".sz[data-k]").forEach((row) => {
      row.classList.toggle("atmax", !!custom[row.dataset.k] || P[row.dataset.k] >= LIMITS[row.dataset.k][1] - 0.01);
      row.classList.toggle("custom", !!custom[row.dataset.k]);
      const k = row.dataset.k, [r, n, own] = row.querySelectorAll("input");
      own.addEventListener("change", () => {
        custom[k] = own.checked; store.set("dpCustom", custom);
        n.max = toU(k, maxOf(k));
        if (own.checked) { n.focus(); n.select(); }
        else setV(Math.min(toU(k, P[k]), toU(k, LIMITS[k][1])));
        syncInputs(k);
      });
      const setV = (v) => {
        if (!isFinite(v)) return;
        P[k] = Math.min(maxOf(k), Math.max(LIMITS[k][0], fromU(k, v)));
        lastEdited = k; editedNow = k; syncInputs(k, row);
        store.set("dpSizes", P); schedule();
      };
      r.addEventListener("input", () => { if (custom[k] && +r.value < +r.max) { custom[k] = false; own.checked = false; store.set("dpCustom", custom); n.max = toU(k, LIMITS[k][1]); } setV(+r.value >= +r.max - stepOf(k) ? toU(k, LIMITS[k][1]) : +r.value); });
      n.addEventListener("change", () => setV(+n.value));
    });
    host.querySelectorAll("[data-unit]").forEach((b) => { b.setAttribute("aria-pressed", String(b.dataset.unit === unit)); b.addEventListener("click", () => { unit = b.dataset.unit; store.set("dpUnit", unit); renderSizes(); renderParts(); renderStats(); viewer.setUnits(mmIn); }); });
    host.querySelectorAll("[data-n]").forEach((b) => b.addEventListener("click", () => {
      const n = +b.dataset.n; if (n === P.N) return;
      // keep the total reach about the same when switching
      const total = lengths(P).reduce((a, c) => a + c, 0);
      P.N = n; for (let i = 1; i <= n; i++) P["L" + i] = Math.max(LIMITS.L1[0], Math.min(maxOf("L" + i), Math.round(total / n / 5) * 5));
      lastEdited = "N"; editedNow = "N"; store.set("dpSizes", P); renderSizes(); schedule();
    }));
    host.querySelector("[data-auto]").addEventListener("change", (e) => { autoFix = e.target.checked; store.set("dpAuto", autoFix); renderSizes(); if (autoFix) { lastEdited = null; update(); } else renderChecks(); });
    host.querySelector("[data-reset-sizes]").addEventListener("click", () => { for (const k in custom) delete custom[k]; store.set("dpCustom", custom); Object.assign(P, DEFAULTS); store.set("dpSizes", P); lastEdited = null; renderSizes(); pendingNotes.push("Back to the original sizes"); schedule(); });
  });
}
// update every copy of a size input (skipping the row being dragged)
function syncInputs(k, except) {
  document.querySelectorAll(`.sz[data-k="${k}"]`).forEach((row) => {
    const [r, n] = row.querySelectorAll("input");
    if (row !== except || document.activeElement !== r) r.value = toU(k, P[k]);
    if (document.activeElement !== n) n.value = fmtU(k, P[k]);
    // show "enter your own size" once the slider is all the way up
    row.classList.toggle("atmax", !!custom[k] || P[k] >= LIMITS[k][1] - 0.01);
    row.classList.toggle("custom", !!custom[k]);
  });
}
// ---------- design toggle (shared by every toggle on the page) ----------
function setDesign(d) {
  design = d; store.set("dpDesign", d);
  document.querySelectorAll("[data-design]").forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.design === d)));
  document.body.classList.toggle("is-d2", d === 2);
  update();
}
document.querySelectorAll("[data-design]").forEach((b) => b.addEventListener("click", () => setDesign(+b.dataset.design)));
function setMode(m) {
  P.mode = m; store.set("dpMode", m);
  document.querySelectorAll("[data-mode]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.mode === m)));
  document.body.classList.toggle("is-free", m === "free");
  renderSizes();
  update();
}
document.querySelectorAll("[data-mode]").forEach((b) => b.addEventListener("click", () => setMode(b.dataset.mode)));
document.querySelectorAll("[data-mode]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.mode === P.mode)));
document.body.classList.toggle("is-free", FREE());

// ---------- precautions ----------
const ICON = { stop: "✕", warn: "!", info: "i", ok: "✓" };
const ORDER = { stop: 0, warn: 1, info: 2, ok: 3 };
function renderChecks() {
  const list = [...checks.list].sort((a, b) => ORDER[a.level] - ORDER[b.level]);
  $("#checks").innerHTML = (lastNotes.length ? `<li class="ck fixed"><b class="ck-i">↺</b><div><b>Auto-fixed</b><span>${lastNotes.join("<br>")}</span></div></li>` : "") +
    list.map((c, i) => `<li class="ck ${c.level}"><b class="ck-i">${ICON[c.level]}</b><div><b>${c.title}</b><span>${c.text}</span>${c.fix && c.level !== "ok" && (!autoFix || c.manual) ? `<button class="btn fixbtn" data-fix="${checks.list.indexOf(c)}">${c.manual || "Fix it for me"}</button>` : ""}</div></li>`).join("");
  $("#checks").querySelectorAll("[data-fix]").forEach((b) => b.addEventListener("click", () => { const n = applyFix(checks.list[+b.dataset.fix]); lastNotes = n; pendingNotes.push(...n); update(true); }));
  const n = { stop: 0, warn: 0 }; for (const c of list) if (n[c.level] !== undefined) n[c.level]++;
  const sum = n.stop ? `${n.stop} problem${n.stop > 1 ? "s" : ""} to fix before cutting` : n.warn ? `${n.warn} thing${n.warn > 1 ? "s" : ""} to watch` : "All checks pass";
  document.querySelectorAll(".ck-summary").forEach((el) => { el.textContent = sum; el.className = "ck-summary " + (n.stop ? "stop" : n.warn ? "warn" : "ok"); });
  viewer.setStatus({ sum, level: n.stop ? "stop" : n.warn ? "warn" : "ok", reach: mmIn(lengths(P).reduce((a, b) => a + b, 0)), desk: mmIn(P.H), tray: `${mmIn(P.W)} × ${mmIn(P.D)}`, sf: checks.sf });
}

// ---------- stats ----------
function renderStats() {
  const reach = lengths(P).reduce((a, b) => a + b, 0);
  const sheets = FREE() ? 0 : nest(laserParts(info).filter((t) => withCradle || !t.optional), P).sheets.length;
  const fil = FREE() ? filament() : null;
  $("#stats").innerHTML = `
    <div class="stat"><b>${mmIn(P.W)} × ${mmIn(P.D)}</b><span>Tray</span></div>
    <div class="stat"><b>${mmIn(reach)}</b><span>Arm reach (joint to wrist)</span></div>
    <div class="stat"><b>${mmIn(P.H)}</b><span>Mini desk height</span></div>
    ${FREE() ? `<div class="stat"><b>≈ ${(fil.petg / 1000).toFixed(1)} kg PETG</b><span>+ ${Math.round(fil.tpu)} g TPU, nothing to buy</span></div>`
      : `<div class="stat"><b>${sheets} sheet${sheets > 1 ? "s" : ""}</b><span>on your ${mmIn(Math.max(P.bedW, P.bedH))} × ${mmIn(Math.min(P.bedW, P.bedH))} laser bed</span></div>`}`;
}

// ---------- parts + downloads ----------
const pre = () => `D${design}_`;
function laserList() { return laserParts(info).filter((t) => withCradle || !t.optional); }
// free version: printed board parts (made to your sizes) + printed hardware (counted from the model)
const FREE_REUSE = ["clampPad", "padGrip", "footCap", "bumper", "bumperM"];
function freeList() {
  const count = {}; for (const p of info.parts) if (p.tpl) count[p.tpl] = (count[p.tpl] || 0) + 1;
  const board = freeBoardParts(info, P).filter((t) => withCradle || !t.optional).map((t) => ({ ...t, gen: "slabs" }));
  const hw = Object.entries(CATALOG).filter(([id, c]) => (c.kind === "fprint" || FREE_REUSE.includes(id)) && (!c.d || c.d === design))
    .map(([id, c]) => ({ id, ...c, qty: c.gen ? c.qty : id === "fPeg" ? 8 : count[id] || 0, reuse: c.kind === "print", ...(id === "padGrip" ? { note: "Sits on top of the pressure pad; the clamp pressure holds it. A scrap of rubber or cork works too." } : {}) }))
    .filter((c) => c.qty > 0);
  return [...board, ...hw];
}
// rough filament use: board parts at ~55% fill (walls + 40% infill), hardware from typical weights
function filament() {
  let petg = 0, tpu = 0;
  for (const t of freeList()) {
    if (t.slabs) petg += t.qty * t.slabs.reduce((a, s) => a + polyArea(s.poly) * s.dz, 0) * 1.27e-3 * 0.55;
    else { const g = { fPin: 7, fSwivelPin: 7, fKnob: 15, fWasher: 1.2, fWasherT: 0.7, fClampScrew: 40, fBlock: 22, fYoke: 60, clampPad: 12, padGrip: 3, footCap: 6, bumper: 25, bumperM: 25, fPinS: 4, fKnobS: 8, fWasherTS: 0.3, fPeg: 0.3, fKnuckle: 4, fBracket: 8, fBracketM: 8 }[t.id] || 5;
      (t.mat === "TPU" ? (tpu += g * t.qty) : (petg += g * t.qty)); }
  }
  return { petg, tpu };
}
function renderParts() {
  const lp = laserList();
  $("#laser-rows").innerHTML = lp.map((t, i) => {
    const b = bbox(t.poly), w = Math.max(b.w, b.h), h = Math.min(b.w, b.h);
    return `<tr><td class="qty">${t.qty}</td><td><b>${t.name}</b>${t.optional ? ' <span class="tag opt">optional</span>' : ""}<div class="pnote">${t.note}</div></td>
      <td class="dim">${mmIn(w)} × ${mmIn(h)}</td><td class="get"><button data-l="${i}" data-f="svg">SVG</button><button data-l="${i}" data-f="dxf">DXF</button></td></tr>`;
  }).join("");
  $("#laser-rows").querySelectorAll("button").forEach((btn) => btn.addEventListener("click", () => {
    const t = lp[+btn.dataset.l], f = partFiles(t, P), name = `${pre()}Laser_${slug(t.name)}_cut-x${t.qty}`;
    btn.dataset.f === "svg" ? save(name + ".svg", f.svg, "image/svg+xml") : save(name + ".dxf", f.dxf, "application/dxf");
  }));
  const ns = nest(lp, P);
  $("#sheet-links").innerHTML = ns.sheets.map((_, i) => `<span class="sheet">Sheet ${i + 1} <button data-s="${i}" data-f="svg">SVG</button><button data-s="${i}" data-f="dxf">DXF</button></span>`).join("") +
    (ns.skipped.length ? ` <span class="ck-inline stop">${ns.skipped.length} part(s) too big for your bed</span>` : "");
  $("#sheet-links").querySelectorAll("button").forEach((btn) => btn.addEventListener("click", () => {
    const k = +btn.dataset.s, it = ns.sheets[k], name = `${pre()}Laser-Sheet-${k + 1}`;
    btn.dataset.f === "svg" ? save(name + ".svg", svg(it, ns.W, ns.H, `Sheet ${k + 1}, ${ns.W} x ${ns.H} mm`), "image/svg+xml") : save(name + ".dxf", dxf(it), "application/dxf");
  }));
  const pp = FREE() ? freeList() : printParts(design, P.N);
  const q = bbox(bumperQuarter(P, false)[0].poly);
  const dimOf = (p) => { if (p.slabs) { const b = bbox(p.slabs.flatMap((s) => s.poly)), th = Math.max(...p.slabs.map((s) => s.z0 + s.dz)); return `${mmIn(Math.max(b.w, b.h))} × ${mmIn(Math.min(b.w, b.h))} × ${mmIn(th)}`; } return p.gen ? `${mmIn(q.w)} × ${mmIn(q.h)}` : p.size; };
  $("#print-rows").innerHTML = pp.map((p, i) => `<tr><td class="qty">${p.qty}</td><td><b>${p.name}</b>${p.optional ? ' <span class="tag opt">optional</span>' : ""}<div class="pnote">${p.note}</div></td>
    <td><span class="tag ${p.mat === "TPU" ? "tpu" : "pla"}">${p.mat}</span></td>
    <td class="dim">${dimOf(p)}</td><td class="get"><button data-p="${i}">STL</button></td></tr>`).join("");
  $("#print-rows").querySelectorAll("button").forEach((btn) => btn.addEventListener("click", async () => {
    const p = pp[+btn.dataset.p];
    const name = printName(p);
    if (p.slabs) save(name, slabsSTL(p.slabs), "model/stl");
    else if (p.gen) save(name, bumperSTL(P, p.gen === "bumperM"), "model/stl");
    else { const a = document.createElement("a"); a.href = printURL(p); a.download = name; document.body.appendChild(a); a.click(); a.remove(); }
  }));
  document.querySelectorAll(".cur-design").forEach((el) => (el.textContent = (design === 1 ? "Design 1 · desk base" : "Design 2 · folding legs") + (FREE() ? " · free version" : "") + (P.N > 2 ? ` · ${P.N} arm sections` : "")));
}
$("#cradle-toggle").checked = withCradle;
$("#cradle-toggle").addEventListener("change", (e) => { withCradle = e.target.checked; store.set("dpCradle", withCradle); renderParts(); renderStats(); renderBuy(); });
$("[data-zip=laser]").addEventListener("click", () => {
  const files = {}, lp = laserList();
  for (const t of lp) { const f = partFiles(t, P), n = `one-part-per-file/${pre()}Laser_${slug(t.name)}_cut-x${t.qty}`; files[n + ".svg"] = f.svg; files[n + ".dxf"] = f.dxf; }
  const ns = nest(lp, P);
  ns.sheets.forEach((it, k) => { files[`full-sheets/${pre()}Laser-Sheet-${k + 1}.svg`] = svg(it, ns.W, ns.H, `Sheet ${k + 1}`); files[`full-sheets/${pre()}Laser-Sheet-${k + 1}.dxf`] = dxf(it); });
  files["sizes.txt"] = sizesTxt();
  save(`Design${design}-laser.zip`, zip(files));
});
$("[data-zip=print]").addEventListener("click", async (e) => {
  const btn = e.currentTarget; btn.disabled = true; const old = btn.textContent; btn.textContent = "Packing…";
  try {
    const files = {};
    for (const p of FREE() ? freeList() : printParts(design, P.N)) {
      files[printName(p)] = p.slabs ? slabsSTL(p.slabs) : p.gen ? bumperSTL(P, p.gen === "bumperM") : new Uint8Array(await (await fetch(printURL(p))).arrayBuffer());
    }
    files["sizes.txt"] = sizesTxt();
    save(`Design${design}${FREE() ? "-free" : ""}-print.zip`, zip(files));
  } finally { btn.disabled = false; btn.textContent = old; }
});
function printName(p) { return `${pre()}${FREE() ? "Free_" : ""}${p.mat}_${slug(p.name)}_print-x${p.qty}.stl`; }
function printURL(p) { return FREE() && !p.reuse ? `files/free/${p.file}` : `files/${pre()}${p.file}`; }
function sizesTxt() {
  return `Laptop Arm + Mini Desk, Design ${design}${FREE() ? " (free, print-only version)" : ""}\n` + Object.entries(P).filter(([k, v]) => typeof v === "number" && (!/^L[34]$/.test(k) || +k[1] <= P.N)).map(([k, v]) => `${k}: ${k === "kg" ? v + " kg" : k === "N" ? v + " arm sections" : v.toFixed(2) + " mm"}`).join("\n") + `\n\nChecks:\n` + checks.list.map((c) => `[${c.level}] ${c.title}: ${c.text}`).join("\n") + "\n";
}

// ---------- auto-fix ----------
let lastNotes = [];
function applyFix(c) {
  const r = c.fix(lastEdited);
  const notes = [];
  for (const [k, v0] of Object.entries(r.changes || {})) {
    const v = Math.min(maxOf(k), Math.max(LIMITS[k][0], v0));
    if (Math.abs(v - P[k]) < 0.01) continue;
    if (k === "N" || !/^L\d$/.test(k) || +k[1] <= (r.changes.N || P.N)) notes.push(`${NAMES[k]} ${valTxt(k, P[k])} → ${valTxt(k, v)} ${r.why}`);
    P[k] = v; syncInputs(k);
  }
  if (r.changes && r.changes.N) renderSizes();
  store.set("dpSizes", P);
  return notes;
}

// ---------- what to buy ----------
// each item: [key, text, Amazon search, { asin, pack, qty }]: items with an ASIN link to that exact listing and go in the one-click cart
const amz = (q) => "https://www.amazon.com/s?k=" + encodeURIComponent(q);
const dp = (asin) => `https://www.amazon.com/dp/${asin}`;
function buyList() {
  if (FREE()) {
    const f = filament(), rolls = Math.ceil(f.petg / 1000);
    return [
      ["Filament (the only thing you need)", [
        ["f1", `PETG filament: about ${(f.petg / 1000).toFixed(1)} kg${rolls > 1 ? ` (${rolls} rolls)` : ""}. Black looks best on the knobs`, "PETG filament 1.75mm"],
        ["f2", `TPU 95A filament: about ${Math.round(f.tpu)} g for the friction washers, pad grip, bumpers and foot caps`, "TPU 95A filament 1.75mm"],
      ]],
      ["Nice to have (you probably have these)", [
        ["f3", "A file or sandpaper to clean up print edges and the dovetails", "needle file set"],
        ["f4", "A drop of any glue for tabs that print loose. Optional", "super glue gel"],
      ]],
    ];
  }
  const N = P.N, j = N + 1, lp = laserParts(info).filter((t) => withCradle || !t.optional);
  const sheets = nest(lp, P).sheets.length;
  return [
    ["Bolts, nuts & washers", [
      ["b2", `${2 * j} × M8 × 40 mm hex bolts (ISO 4017): one each side of every joint`, "M8 x 40mm hex head bolts", { pack: "pack of 10", qty: Math.ceil((2 * j) / 10) }],
      ["b3", "1 × M8 × 45 mm countersunk (flat-head) bolt (ISO 10642): the swivel", "M8 x 45mm countersunk flat head bolt", { pack: "pack of 10", qty: 1 }],
      ["b4", `${2 * j + 1} × M8 nuts (ISO 4032): pressed into the knobs`, "M8 hex nuts", { pack: "pack of 30", qty: 1 }],
      ["b5", `${4 * j + 1} × M8 flat washers, Ø16 (ISO 7089)`, "M8 flat washers 16mm", { pack: "pack of 100", qty: 1 }],
      ["b6", "1 × M6 × 40 mm hex bolt + 1 × M6 nut: the clamp screw", "M6 x 40mm hex bolt with nut", { pack: "5 bolt + nut sets", qty: 1 }],
      ...(design === 2 ? [["b7", "4 × M5 × 35 bolts, 4 × M5 nuts, 8 × M5 washers: leg hinges", "M5 x 35mm bolts nuts washers", { pack: "12 sets", qty: 1 }],
                          ["b7b", "8 × M3 × 12 flat-head bolts + 8 × M3 nuts: hinge brackets", "M3 x 12mm flat head screws with nuts", { pack: "assortment with nuts", qty: 1 }]] : []),
    ]],
    ["Materials", [
      ["b1", `${sheets} sheet${sheets > 1 ? "s" : ""} of 1/4″ Baltic birch plywood, 12 × 20″`, "1/4 inch baltic birch plywood sheets laser", { pack: "box of 6", qty: Math.ceil(sheets / 6) }],
      ["b8", `PETG filament, black (you'll use about ${design === 2 ? 220 : 170} g)`, "PETG filament 1.75mm", { pack: "1 kg", qty: 1 }],
      ["b8b", "TPU 95A filament, red (you'll use about 160 g)", "TPU 95A filament 1.75mm", { pack: "1 kg", qty: 1 }],
      ["b9", "Wood glue", "wood glue", { pack: "Titebond II, 8 oz", qty: 1 }],
      ["b9b", "A few clamps and 220-grit sandpaper", "spring clamps woodworking"],
    ]],
    ["Optional", [
      ["b12", `Rubber or cork washers, only if you don't print the TPU ones: ${4 * j} × Ø20 with an M8 hole${design === 2 ? ", 8 × Ø14 with an M5 hole" : ""}`, "rubber washers M8 20mm"],
      ...(withCradle ? [["b13", "2 × #6 wood screws, about 1-1/4″: HDMI cradle", "#6 x 1-1/4 wood screws"]] : []),
      ["b14", "A tube of super glue: keeps the nuts in the knobs", "super glue gel"],
    ]],
  ];
}
// the exact listing for an item, from js/amazon-items.js (a full Amazon link or just its 10-character ASIN)
const asinOf = (k) => { const v = (AMAZON[k] || "").trim(); return (/\/(?:dp|gp\/product)\/([A-Z0-9]{10})/i.exec(v) || /^([A-Z0-9]{10})$/i.exec(v) || [])[1]?.toUpperCase() || null; };
function withAsins(list) { return list.map(([g, items]) => [g, items.map(([k, t, q, o]) => [k, t, q, o && asinOf(k) ? { ...o, asin: asinOf(k) } : o && { ...o, asin: null }])]); }
// one Amazon link that drops every linked item into the cart (Amazon asks you to confirm first)
function cartURL() {
  const items = withAsins(buyList()).flatMap(([, it]) => it).filter((x) => x[3] && x[3].asin);
  return "https://www.amazon.com/gp/aws/cart/add.html?" + items.map((x, i) => `ASIN.${i + 1}=${x[3].asin}&Quantity.${i + 1}=${x[3].qty}`).join("&");
}
const BUY_KEY = "deskPlatformTwinChecklist";
function renderBuy() {
  const saved = store.get(BUY_KEY) || {};
  $("#checklist").innerHTML = withAsins(buyList()).map(([g, items]) => `<div class="buy-group">${g}</div>` + items.map(([k, t, q, o]) =>
    `<div class="buy-row"><label class="check"><input type="checkbox" data-k="${k}" ${saved[k] ? "checked" : ""}><span class="${saved[k] ? "done" : ""}">${t}${o ? ` <em class="pack">${o.qty > 1 ? o.qty + " × " : ""}${o.pack}</em>` : ""}</span></label>${o && o.asin ? `<a class="amz" href="${dp(o.asin)}" target="_blank" rel="noopener">View item ↗</a>` : `<a class="amz ghost" href="${amz(q)}" target="_blank" rel="noopener">Find on Amazon ↗</a>`}</div>`).join("")).join("");
  const n = withAsins(buyList()).flatMap(([, it]) => it).filter((x) => x[3] && x[3].asin).length;
  $("#cart-btn").href = cartURL();
  $("#cart-count").textContent = `${n} item${n === 1 ? "" : "s"}`;
  document.querySelectorAll(".needs-cart").forEach((el) => (el.style.display = n ? "" : "none"));
  $("#checklist").querySelectorAll("input").forEach((b) => b.addEventListener("change", () => {
    const sv = store.get(BUY_KEY) || {}; sv[b.dataset.k] = b.checked; store.set(BUY_KEY, sv);
    b.nextElementSibling.classList.toggle("done", b.checked);
  }));
}
$("[data-copy-buy]").addEventListener("click", async () => {
  const txt = `Laptop arm + mini desk: shopping list (Design ${design}${FREE() ? ", free version" : ""}, ${P.N} arm sections)\n` + withAsins(buyList()).map(([g, items]) => `\n${g}\n` + items.map(([, t, q, o]) => `- ${t}${o ? ` (${o.qty > 1 ? o.qty + " x " : ""}${o.pack})` : ""}\n  ${o && o.asin ? dp(o.asin) : amz(q)}`).join("\n")).join("\n") + (FREE() || !cartURL().includes("ASIN") ? "\n" : `\nAdd everything to your Amazon cart:\n${cartURL()}\n`);
  try { await navigator.clipboard.writeText(txt); $("#buy-copied").textContent = "Copied"; } catch { $("#buy-copied").textContent = "Couldn't copy: select the list and copy it"; }
  setTimeout(() => ($("#buy-copied").textContent = ""), 2500);
});

// ---------- update loop ----------
const viewer = createViewer($("#viewer"));
viewer.setUnits(mmIn);
const asm = createAssembly($("#assembly-guide"));
let t = 0;
function schedule() { clearTimeout(t); t = setTimeout(update, 120); }
function update(manualFix) {
  info = build(design, P);
  checks = runChecks(info, P);
  const notes = [];
  if (autoFix) {
    for (let pass = 0; pass < 4; pass++) {
      // try each fixable problem in turn; skip ones whose fix has nothing left to change
      let n = [];
      for (const c of checks.list.filter((x) => x.fix && !x.manual && x.level !== "ok" && x.level !== "info")) { n = applyFix(c); if (n.length) break; }
      if (!n.length) break;
      notes.push(...n);
      info = build(design, P); checks = runChecks(info, P);
    }
  }
  if (notes.length) lastNotes = notes;
  else if (!manualFix && lastEdited) lastNotes = [];
  viewer.setModel(info, P, [...pendingNotes, ...notes], editedNow ? { k: editedNow, name: NAMES[editedNow], val: valTxt(editedNow, P[editedNow]) } : null);
  pendingNotes = []; editedNow = null;
  asm.setModel(info, P);
  renderChecks(); renderParts(); renderStats(); renderBuy();
}
renderSizes();
setDesign(design);
if (!matchMedia("(prefers-reduced-motion: reduce)").matches) viewer.play();
window.__app = { P, viewer, asm, setMode, freeList, edit(k, v) { P[k] = v; lastEdited = k; editedNow = k; syncInputs(k); update(); }, get info() { return info; }, get checks() { return checks; }, setDesign, update };
