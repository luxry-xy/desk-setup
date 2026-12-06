// LightBurn export: packs every piece onto sheets and writes one LightBurn
// project (.lbrn2) and one SVG per sheet. All units are millimetres.
//
// Layers in the LightBurn file:
//   C01 "Inner cuts" (priority 0): slots and holes, cut first so parts don't shift
//   C00 "Outlines"   (priority 1): the outside of each piece
// Power and speed are left for you to set for your machine and wood.

export const SHEETS = {
  '12x24': { label: '12 × 24 in. (305 × 610 mm)', w: 304.8, h: 609.6 },
  '12x20': { label: '12 × 20 in. (305 × 508 mm)', w: 304.8, h: 508 },
  '12x12': { label: '12 × 12 in. (305 × 305 mm)', w: 304.8, h: 304.8 },
  '18x24': { label: '18 × 24 in. (457 × 610 mm)', w: 457.2, h: 609.6 },
  '400x400': { label: '400 × 400 mm', w: 400, h: 400 },
  '600x400': { label: '600 × 400 mm', w: 600, h: 400 },
};

const area = l => { let a = 0; for (let i = 0; i < l.length; i++) { const [x1, y1] = l[i], [x2, y2] = l[(i + 1) % l.length]; a += x1 * y2 - x2 * y1; } return a / 2; };

// items: [{ name, loops: [outer, hole, hole...] }] with points in mm.
// MaxRects packing (best short side fit); pieces may turn 90 degrees.
// Returns { sheets: [[{ name, loops }]], tooBig: [names] } in sheet coordinates.
export function nest(items, sheetW, sheetH, gap = 3, margin = 5) {
  const uw = sheetW - 2 * margin + gap, uh = sheetH - 2 * margin + gap;
  const prepped = items.map(it => {
    const b = bounds(it.loops[0]);
    return { name: it.name, loops: it.loops.map(l => l.map(([x, y]) => [x - b.x0, y - b.y0])), w: b.w, h: b.h };
  });
  const fits = p => (p.w + gap <= uw && p.h + gap <= uh) || (p.h + gap <= uw && p.w + gap <= uh);
  const tooBig = prepped.filter(p => !fits(p)).map(p => p.name);
  const todo = prepped.filter(fits).sort((a, b) => b.w * b.h - a.w * a.h);
  const bins = [];
  const placeIn = (bin, w, h) => {
    let best = null;
    for (const fr of bin.free) for (const [rot, pw, ph] of [[false, w, h], [true, h, w]]) {
      if (pw + gap <= fr.w + 1e-9 && ph + gap <= fr.h + 1e-9) {
        const s1 = Math.min(fr.w - pw, fr.h - ph), s2 = Math.max(fr.w - pw, fr.h - ph);
        if (!best || s1 < best.s1 || (s1 === best.s1 && s2 < best.s2)) best = { s1, s2, x: fr.x, y: fr.y, rot, pw, ph };
      }
    }
    return best;
  };
  const split = (bin, r) => {
    const out = [];
    for (const fr of bin.free) {
      if (r.x >= fr.x + fr.w || r.x + r.w <= fr.x || r.y >= fr.y + fr.h || r.y + r.h <= fr.y) { out.push(fr); continue; }
      if (r.x > fr.x) out.push({ x: fr.x, y: fr.y, w: r.x - fr.x, h: fr.h });
      if (r.x + r.w < fr.x + fr.w) out.push({ x: r.x + r.w, y: fr.y, w: fr.x + fr.w - r.x - r.w, h: fr.h });
      if (r.y > fr.y) out.push({ x: fr.x, y: fr.y, w: fr.w, h: r.y - fr.y });
      if (r.y + r.h < fr.y + fr.h) out.push({ x: fr.x, y: r.y + r.h, w: fr.w, h: fr.y + fr.h - r.y - r.h });
    }
    const inside = (a, c) => a.x >= c.x - 1e-9 && a.y >= c.y - 1e-9 && a.x + a.w <= c.x + c.w + 1e-9 && a.y + a.h <= c.y + c.h + 1e-9;
    const same = (a, c) => a.x === c.x && a.y === c.y && a.w === c.w && a.h === c.h;
    bin.free = out.filter((a, i) => !out.some((c, j) => j !== i && inside(a, c) && (!same(a, c) || j < i)));
  };
  for (const p of todo) {
    let bin = null, spot = null;
    for (const b of bins) { spot = placeIn(b, p.w, p.h); if (spot) { bin = b; break; } }
    if (!spot) { bin = { free: [{ x: 0, y: 0, w: uw, h: uh }], placed: [] }; bins.push(bin); spot = placeIn(bin, p.w, p.h); }
    let loops = p.loops;
    if (spot.rot) loops = loops.map(l => l.map(([x, y]) => [p.h - y, x]));
    bin.placed.push({ name: p.name, loops: loops.map(l => l.map(([x, y]) => [x + spot.x + margin, y + spot.y + margin])) });
    split(bin, { x: spot.x, y: spot.y, w: spot.pw + gap, h: spot.ph + gap });
  }
  return { sheets: bins.map(b => b.placed), tooBig };
}
function bounds(l) {
  const xs = l.map(p => p[0]), ys = l.map(p => p[1]);
  const x0 = Math.min(...xs), y0 = Math.min(...ys);
  return { x0, y0, w: Math.max(...xs) - x0, h: Math.max(...ys) - y0 };
}

const f = v => (Math.round(v * 1e4) / 1e4).toString();
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function pathShape(loop, cutIndex, sheetH) {
  // LightBurn's Y axis points up and the sheet's points down, so flip it.
  // The sheet then sits at 0..W, 0..H on the bed.
  const verts = loop.map(([x, y]) => `V${f(x)} ${f(sheetH - y)}`).join('');
  const prims = loop.map((_, i) => `L${i} ${(i + 1) % loop.length}`).join('');
  return `    <Shape Type="Path" CutIndex="${cutIndex}">\n        <XForm>1 0 0 1 0 0</XForm>\n        <VertList>${verts}</VertList>\n        <PrimList>${prims}</PrimList>\n    </Shape>`;
}

// One LightBurn project for one sheet, laid out from (0, 0) to (sheet width, sheet height).
export function toLbrn2(sheet, sheetW, sheetH) {
  const out = [];
  out.push('<?xml version="1.0" encoding="UTF-8"?>');
  out.push('<LightBurnProject AppVersion="1.7.00" FormatVersion="1" MaterialHeight="0" MirrorX="False" MirrorY="False">');
  out.push('    <CutSetting type="Cut">\n        <index Value="0"/>\n        <name Value="Outlines (cut last)"/>\n        <priority Value="1"/>\n    </CutSetting>');
  out.push('    <CutSetting type="Cut">\n        <index Value="1"/>\n        <name Value="Inner cuts (cut first)"/>\n        <priority Value="0"/>\n    </CutSetting>');
  for (const p of sheet) {
    const [outer, ...holes] = p.loops;
    for (const h of holes) out.push(pathShape(h, 1, sheetH));
    out.push(pathShape(outer, 0, sheetH));
  }
  out.push('</LightBurnProject>');
  return out.join('\n') + '\n';
}

// The same sheet as an SVG in millimetres (LightBurn imports it at true size).
export function toSVG(sheet, sheetW, sheetH, title = '') {
  const d = l => 'M' + l.map(([x, y]) => `${f(x)},${f(y)}`).join('L') + 'Z';
  const parts = sheet.map(p => {
    const [outer, ...holes] = p.loops;
    return `<g><title>${esc(p.name)}</title>${holes.map(h => `<path d="${d(h)}" stroke="#0000FF"/>`).join('')}<path d="${d(outer)}" stroke="#000000"/></g>`;
  }).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${f(sheetW)}mm" height="${f(sheetH)}mm" viewBox="0 0 ${f(sheetW)} ${f(sheetH)}">
<title>${esc(title)}</title>
<rect x="0" y="0" width="${f(sheetW)}" height="${f(sheetH)}" fill="none" stroke="#CCCCCC" stroke-width="0.2" stroke-dasharray="4 4"/>
<g fill="none" stroke-width="0.8">
${parts}
</g>
</svg>
`;
}

export const LIGHTBURN_README = (n, sheetLabel, T) => [
  'HOW TO CUT THIS IN LIGHTBURN',
  '',
  `Sheets: ${n} (${sheetLabel}). Wood: ${T}.`,
  '',
  '1. Open sheet_1.lbrn2 in LightBurn (File > Open, or double-click it).',
  '   Everything is already at true size in millimetres and laid out on the sheet.',
  '2. Set power and speed for your machine and wood on the two layers:',
  '     - "Inner cuts (cut first)": slots and holes',
  '     - "Outlines (cut last)": the outside of each piece',
  '   Both should be full cuts through the wood.',
  '3. Line the sheet up with your bed (Frame first to check), then cut.',
  '4. Repeat for each sheet.',
  '',
  'If you prefer, the svg/ folder has the same sheets as SVG files.',
  'Import them with File > Import: they come in at the right size.',
  '',
  'Before cutting: measure your wood. Slots are drawn at the exact board thickness.',
  'If your board is thinner, the joints will be loose. Glue fixes that.',
].join('\r\n');
