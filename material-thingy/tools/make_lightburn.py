"""Make LightBurn files for the V4.1 download from the exact Onshape outlines.

Reads cad/part_outlines_mm.json (one entry per piece, 47 pieces) and writes
download/lightburn/: one LightBurn project (.lbrn2) and one SVG per sheet,
plus HOW_TO_CUT.txt. The packing and file format match builder/lightburn.js.

Run from the repo folder:  python3 tools/make_lightburn.py [sheet]
sheet is one of 12x24 (default), 12x20, 12x12, 18x24, 400x400, 600x400.
"""
import json, math, os, sys, shutil, zipfile

SHEETS = {
    '12x24': ('12 x 24 in. (305 x 610 mm)', 304.8, 609.6),
    '12x20': ('12 x 20 in. (305 x 508 mm)', 304.8, 508.0),
    '12x12': ('12 x 12 in. (305 x 305 mm)', 304.8, 304.8),
    '18x24': ('18 x 24 in. (457 x 610 mm)', 457.2, 609.6),
    '400x400': ('400 x 400 mm', 400.0, 400.0),
    '600x400': ('600 x 400 mm', 600.0, 400.0),
}
GAP, MARGIN = 3.0, 5.0
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def edge_points(e):
    """Points along one edge, start to end. Arcs become short straight steps."""
    p0, pm, p1 = e['p']
    if not e['c']:
        return [p0, p1]
    c, r = e['ctr'], e['r']
    a = lambda p: math.atan2(p[1] - c[1], p[0] - c[0])
    a0, am, a1 = a(p0), a(pm), a(p1)
    full = math.dist(p0, p1) < 1e-6
    if full:
        span = 2 * math.pi
        # direction from the midpoint
        span = span if ((am - a0) % (2 * math.pi)) < math.pi * 1.5 else -span
    else:
        ccw = (a1 - a0) % (2 * math.pi)
        span = ccw if (am - a0) % (2 * math.pi) <= ccw else ccw - 2 * math.pi
    n = max(8, int(abs(span) * r / 0.5))  # about 0.5 mm steps
    return [[c[0] + r * math.cos(a0 + span * i / n), c[1] + r * math.sin(a0 + span * i / n)] for i in range(n + 1)]


def chain(edges, tol=1e-3):
    """Join loose edges into closed loops."""
    segs = [edge_points(e) for e in edges]
    loops = []
    while segs:
        loop = segs.pop(0)
        while math.dist(loop[0], loop[-1]) > tol:
            for i, s in enumerate(segs):
                if math.dist(loop[-1], s[0]) < tol:
                    loop += s[1:]; segs.pop(i); break
                if math.dist(loop[-1], s[-1]) < tol:
                    loop += s[::-1][1:]; segs.pop(i); break
            else:
                raise ValueError('open outline')
        loops.append(loop[:-1])
    return loops


def area(l):
    return sum(l[i][0] * l[(i + 1) % len(l)][1] - l[(i + 1) % len(l)][0] * l[i][1] for i in range(len(l))) / 2


def bounds(l):
    xs = [p[0] for p in l]; ys = [p[1] for p in l]
    return min(xs), min(ys), max(xs) - min(xs), max(ys) - min(ys)


def nest(items, sw, sh):
    """MaxRects packing (best short side fit), pieces may turn 90 degrees."""
    prepped = []
    for name, loops in items:
        x0, y0, w, h = bounds(loops[0])
        prepped.append([name, [[[x - x0, y - y0] for x, y in l] for l in loops], w, h])
    uw, uh = sw - 2 * MARGIN + GAP, sh - 2 * MARGIN + GAP   # every piece carries its gap on the right/bottom
    too_big = [p[0] for p in prepped if not ((p[2] + GAP <= uw and p[3] + GAP <= uh) or (p[3] + GAP <= uw and p[2] + GAP <= uh))]
    fit = [p for p in prepped if not ((p[2] + GAP > uw or p[3] + GAP > uh) and (p[3] + GAP > uw or p[2] + GAP > uh))]
    fit.sort(key=lambda p: -(p[2] * p[3]))
    bins = []   # each: {'free': [...], 'placed': [...]}

    def place_in(b, w, h):
        best = None
        for fr in b['free']:
            for rot, (pw, ph) in ((False, (w, h)), (True, (h, w))):
                if pw + GAP <= fr[2] + 1e-9 and ph + GAP <= fr[3] + 1e-9:
                    score = (min(fr[2] - pw, fr[3] - ph), max(fr[2] - pw, fr[3] - ph))
                    if best is None or score < best[0]:
                        best = (score, fr[0], fr[1], rot, pw, ph)
        return best

    def split(b, r):
        out = []
        for fr in b['free']:
            if r[0] >= fr[0] + fr[2] or r[0] + r[2] <= fr[0] or r[1] >= fr[1] + fr[3] or r[1] + r[3] <= fr[1]:
                out.append(fr); continue
            if r[0] > fr[0]: out.append((fr[0], fr[1], r[0] - fr[0], fr[3]))
            if r[0] + r[2] < fr[0] + fr[2]: out.append((r[0] + r[2], fr[1], fr[0] + fr[2] - r[0] - r[2], fr[3]))
            if r[1] > fr[1]: out.append((fr[0], fr[1], fr[2], r[1] - fr[1]))
            if r[1] + r[3] < fr[1] + fr[3]: out.append((fr[0], r[1] + r[3], fr[2], fr[1] + fr[3] - r[1] - r[3]))
        keep = []
        for i, a in enumerate(out):
            if any(j != i and a[0] >= c[0] - 1e-9 and a[1] >= c[1] - 1e-9 and a[0] + a[2] <= c[0] + c[2] + 1e-9 and a[1] + a[3] <= c[1] + c[3] + 1e-9 and (a != c or j < i) for j, c in enumerate(out)):
                continue
            keep.append(a)
        b['free'] = keep

    for name, loops, w, h in fit:
        spot = None
        for b in bins:
            spot = place_in(b, w, h)
            if spot: break
        if not spot:
            b = {'free': [(0.0, 0.0, uw, uh)], 'placed': []}; bins.append(b)
            spot = place_in(b, w, h)
        _, x, y, rot, pw, ph = spot
        if rot:
            loops = [[[h - py, px] for px, py in l] for l in loops]
        b['placed'].append((name, [[[px + x + MARGIN, py + y + MARGIN] for px, py in l] for l in loops]))
        split(b, (x, y, pw + GAP, ph + GAP))
    return [b['placed'] for b in bins], too_big


def f(v):
    t = ('%.4f' % v).rstrip('0').rstrip('.')
    return '0' if t in ('-0', '') else t


def path_shape(loop, idx, sh):
    verts = ''.join(f'V{f(x)} {f(sh - y)}' for x, y in loop)
    prims = ''.join(f'L{i} {(i + 1) % len(loop)}' for i in range(len(loop)))
    return (f'    <Shape Type="Path" CutIndex="{idx}">\n        <XForm>1 0 0 1 0 0</XForm>\n'
            f'        <VertList>{verts}</VertList>\n        <PrimList>{prims}</PrimList>\n    </Shape>')


def to_lbrn2(sheet, sw, sh):
    out = ['<?xml version="1.0" encoding="UTF-8"?>',
           '<LightBurnProject AppVersion="1.7.00" FormatVersion="1" MaterialHeight="0" MirrorX="False" MirrorY="False">',
           '    <CutSetting type="Cut">\n        <index Value="0"/>\n        <name Value="Outlines (cut last)"/>\n        <priority Value="1"/>\n    </CutSetting>',
           '    <CutSetting type="Cut">\n        <index Value="1"/>\n        <name Value="Inner cuts (cut first)"/>\n        <priority Value="0"/>\n    </CutSetting>']
    for name, loops in sheet:
        for h in loops[1:]:
            out.append(path_shape(h, 1, sh))
        out.append(path_shape(loops[0], 0, sh))
    out.append('</LightBurnProject>')
    return '\n'.join(out) + '\n'


def to_svg(sheet, sw, sh, title):
    d = lambda l: 'M' + 'L'.join(f'{f(x)},{f(y)}' for x, y in l) + 'Z'
    parts = '\n'.join(
        f'<g><title>{name}</title>' + ''.join(f'<path d="{d(h)}" stroke="#0000FF"/>' for h in loops[1:])
        + f'<path d="{d(loops[0])}" stroke="#000000"/></g>' for name, loops in sheet)
    return (f'<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="{f(sw)}mm" height="{f(sh)}mm" viewBox="0 0 {f(sw)} {f(sh)}">\n'
            f'<title>{title}</title>\n<rect x="0" y="0" width="{f(sw)}" height="{f(sh)}" fill="none" stroke="#CCCCCC" stroke-width="0.2" stroke-dasharray="4 4"/>\n'
            f'<g fill="none" stroke-width="0.8">\n{parts}\n</g>\n</svg>\n')


def readme(n, label, wood):
    return '\r\n'.join([
        'HOW TO CUT THIS IN LIGHTBURN', '',
        f'Sheets: {n} ({label}). Wood: {wood}.', '',
        '1. Open sheet_1.lbrn2 in LightBurn (File > Open, or double-click it).',
        '   Everything is already at true size in millimetres and laid out on the sheet.',
        '2. Set power and speed for your machine and wood on the two layers:',
        '     - "Inner cuts (cut first)": slots and holes',
        '     - "Outlines (cut last)": the outside of each piece',
        '   Both should be full cuts through the wood.',
        '3. Line the sheet up with your bed (Frame first to check), then cut.',
        '4. Repeat for each sheet.', '',
        'If you prefer, the svg/ folder has the same sheets as SVG files.',
        'Import them with File > Import: they come in at the right size.', '',
        'Before cutting: measure your wood. Slots are drawn at the exact board thickness.',
        'If your board is thinner, the joints will be loose. Glue fixes that.'])


def main():
    key = sys.argv[1] if len(sys.argv) > 1 else '12x24'
    label, sw, sh = SHEETS[key]
    data = json.load(open(os.path.join(ROOT, 'cad', 'part_outlines_mm.json')))
    items = []
    for d in data:
        loops = chain(d['edges'])
        loops.sort(key=lambda l: -abs(area(l)))      # biggest loop is the outside
        items.append((d['name'], loops))
    sheets, too_big = nest(items, sw, sh)
    if too_big:
        sys.exit('Too big for the sheet: ' + ', '.join(too_big))
    out = os.path.join(ROOT, 'download', 'lightburn')
    shutil.rmtree(out, ignore_errors=True)
    os.makedirs(os.path.join(out, 'svg'))
    for i, s in enumerate(sheets, 1):
        open(os.path.join(out, f'sheet_{i}.lbrn2'), 'w').write(to_lbrn2(s, sw, sh))
        open(os.path.join(out, 'svg', f'sheet_{i}.svg'), 'w').write(to_svg(s, sw, sh, f'Material Thingy V4.1 - sheet {i} of {len(sheets)}'))
    open(os.path.join(out, 'HOW_TO_CUT.txt'), 'w').write(readme(len(sheets), label, '1/4 in. (6.35 mm)'))
    z = os.path.join(ROOT, 'download', 'Material_Thingy_V4_LightBurn.zip')
    with zipfile.ZipFile(z, 'w', zipfile.ZIP_DEFLATED) as zf:
        for dp, _, fns in os.walk(out):
            for fn in sorted(fns):
                full = os.path.join(dp, fn)
                zf.write(full, os.path.join('lightburn', os.path.relpath(full, out)))
    print(f'{sum(len(s) for s in sheets)} pieces on {len(sheets)} sheets of {label}')
    for i, s in enumerate(sheets, 1):
        print(f'  sheet {i}: {len(s)} pieces')


if __name__ == '__main__':
    main()
