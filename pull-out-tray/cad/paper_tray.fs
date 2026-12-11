FeatureScript 3132;
import(path : "onshape/std/common.fs", version : "3132.0");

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

annotation { "Feature Type Name" : "Pull-out paper tray" }
export const paperTray = defineFeature(function(context is Context, id is Id, definition is map)
precondition
{
annotation { "Name" : "Pull-out distance" }
isLength(definition.travel, { (inch) : [0, 0, 9.25] } as LengthBoundSpec);
}
{
const xf = 0.16242683248923187 / 0.0254;
const yc = (0.5267173251748087 - 0.20353267482519155) / 2 / 0.0254;
const f = xf - 2.6875;
const s = definition.travel / inch;
const zc = -1.0625;
const tx = f + s;
const hw = 7.5;

mkBox(context, id + "trayOuter", tx - 13, tx, yc - hw, yc + hw, -2, -0.5);
mkBox(context, id + "trayCut", tx - 12.75, tx - 0.25, yc - (hw - 0.25), yc + (hw - 0.25), -1.75, -0.25);
opBoolean(context, id + "hollow", { "tools" : qCreatedBy(id + "trayCut", EntityType.BODY), "targets" : qCreatedBy(id + "trayOuter", EntityType.BODY), "operationType" : BooleanOperationType.SUBTRACTION });
mkBox(context, id + "lipL", tx - 13, tx, yc + (hw - 0.1), yc + (hw + 0.4375), -0.75, -0.5);
mkBox(context, id + "lipR", tx - 13, tx, yc - (hw + 0.4375), yc - (hw - 0.1), -0.75, -0.5);
mkBox(context, id + "panel", tx, tx + 0.5, yc - (hw + 1.0625), yc + (hw + 1.0625), -2, -0.125);
// Stop tab: wider at the base so it flares into the back wall, with a brace behind it
var tabSk = newSketchOnPlane(context, id + "tabSk", { "sketchPlane" : plane(vector(tx - 13, 0, 0) * inch, vector(1, 0, 0), vector(0, 1, 0)) });
skPolyline(tabSk, "tab", { "points" : [vector(yc - 1.4, -0.55) * inch, vector(yc + 1.4, -0.55) * inch, vector(yc + 1, -0.125) * inch, vector(yc - 1, -0.125) * inch, vector(yc - 1.4, -0.55) * inch] });
skSolve(tabSk);
opExtrude(context, id + "tab", { "entities" : qSketchRegion(id + "tabSk"), "direction" : vector(1, 0, 0), "endBound" : BoundingType.BLIND, "endDepth" : 0.25 * inch });
var ribSk = newSketchOnPlane(context, id + "ribSk", { "sketchPlane" : plane(vector(0, yc + 0.7, 0) * inch, vector(0, -1, 0), vector(1, 0, 0)) });
skPolyline(ribSk, "rib", { "points" : [vector(tx - 12.99, -0.42) * inch, vector(tx - 13.32, -0.68) * inch, vector(tx - 13.32, -1.0) * inch, vector(tx - 12.99, -1.3) * inch, vector(tx - 12.99, -0.42) * inch] });
skSolve(ribSk);
opExtrude(context, id + "rib", { "entities" : qSketchRegion(id + "ribSk"), "direction" : vector(0, -1, 0), "endBound" : BoundingType.BLIND, "endDepth" : 1.4 * inch });
opDeleteBodies(context, id + "skDel", { "entities" : qUnion([qCreatedBy(id + "tabSk", EntityType.BODY), qCreatedBy(id + "ribSk", EntityType.BODY)]) });
opBoolean(context, id + "trayJoin", { "tools" : qUnion([qCreatedBy(id + "trayOuter", EntityType.BODY), qCreatedBy(id + "lipL", EntityType.BODY), qCreatedBy(id + "lipR", EntityType.BODY), qCreatedBy(id + "panel", EntityType.BODY), qCreatedBy(id + "tab", EntityType.BODY), qCreatedBy(id + "rib", EntityType.BODY)]), "operationType" : BooleanOperationType.UNION });
const trayBody = qContainsPoint(qCreatedBy(id, EntityType.BODY), vector(tx - 7, yc, -1.9) * inch);
try
{
roundAll(context, id + "rAll", trayBody, 0.12);
}
catch
{
roundAll(context, id + "rAll2", trayBody, 0.06);
}

// Studs on the front panel: the separately printed handle pushes onto these
const studR = 0.1875;
const studEnd = tx + 0.5 + 0.6;
for (var side in [1, -1])
cyl(context, id + ("stud" ~ (side > 0 ? "L" : "R")), vector(tx + 0.45, yc + side * 2.75, zc), vector(studEnd, yc + side * 2.75, zc), studR);
opBoolean(context, id + "studJoin", { "tools" : qUnion([trayBody, qCreatedBy(id + "studL", EntityType.BODY), qCreatedBy(id + "studR", EntityType.BODY)]), "operationType" : BooleanOperationType.UNION });
blend(context, id + "studTip", trayBody, [vector(studEnd, yc + 2.75 + studR, zc), vector(studEnd, yc - 2.75 + studR, zc)], [0.06, 0.03]);
blend(context, id + "studBase", trayBody, [vector(tx + 0.5, yc + 2.75 + studR, zc), vector(tx + 0.5, yc - 2.75 + studR, zc)], [0.03]);
nameIt(context, trayBody, "Paper Tray", color(0.85, 0.72, 0.52));

// Handle: its own part. Bar on two posts, each post with a flared foot that sits on the panel and a socket for a stud
const hx0 = tx + 0.5;
for (var side in [1, -1])
{
const sfx = side > 0 ? "L" : "R";
cyl(context, id + ("post" ~ sfx), vector(hx0, yc + side * 2.75, zc), vector(tx + 2, yc + side * 2.75, zc), 0.375);
fCone(context, id + ("foot" ~ sfx), { "bottomCenter" : vector(hx0, yc + side * 2.75, zc) * inch, "topCenter" : vector(hx0 + 0.3, yc + side * 2.75, zc) * inch, "bottomRadius" : 0.6 * inch, "topRadius" : 0.375 * inch });
}
cyl(context, id + "bar", vector(tx + 2, yc - 3.5, zc), vector(tx + 2, yc + 3.5, zc), 0.4375);
opBoolean(context, id + "handleJoin", { "tools" : qUnion([qCreatedBy(id + "postL", EntityType.BODY), qCreatedBy(id + "postR", EntityType.BODY), qCreatedBy(id + "footL", EntityType.BODY), qCreatedBy(id + "footR", EntityType.BODY), qCreatedBy(id + "bar", EntityType.BODY)]), "operationType" : BooleanOperationType.UNION });
const handleBody = qContainsPoint(qCreatedBy(id, EntityType.BODY), vector(tx + 2, yc, zc) * inch);
const bx = tx + 2 - sqrt(0.4375 * 0.4375 - 0.375 * 0.375);
blend(context, id + "bBar", handleBody, [vector(bx, yc + 2.75, zc + 0.375), vector(bx, yc - 2.75, zc + 0.375)], [0.15, 0.08]);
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
cyl(context, id + ("sock" ~ sfx), vector(hx0 - 0.01, yc + side * 2.75, zc), vector(hx0 + 0.65, yc + side * 2.75, zc), studR + 0.005);
fCone(context, id + ("lead" ~ sfx), { "bottomCenter" : vector(hx0 - 0.01, yc + side * 2.75, zc) * inch, "topCenter" : vector(hx0 + 0.06, yc + side * 2.75, zc) * inch, "bottomRadius" : (studR + 0.075) * inch, "topRadius" : (studR + 0.005) * inch });
socks = concatenateArrays([socks, [qCreatedBy(id + ("sock" ~ sfx), EntityType.BODY), qCreatedBy(id + ("lead" ~ sfx), EntityType.BODY)]]);
}
opBoolean(context, id + "sockCut", { "tools" : qUnion(socks), "targets" : handleBody, "operationType" : BooleanOperationType.SUBTRACTION });
nameIt(context, handleBody, "Handle", color(0.78, 0.64, 0.45));

for (var side in [1, -1])
{
const rid = id + ("rail" ~ (side > 0 ? "L" : "R"));
const yi = yc + side * (hw + 0.0625);
mkBox(context, rid + "body", f - 14, f, yi, yi + side * 1, -1, 0);
mkBox(context, rid + "slot", f - 14.1, f + 0.1, yi - side * 0.1, yi + side * 0.5, -0.75, -0.4375);
var holes = [];
for (var k = 0; k < 3; k += 1)
{
const hx = f - 1.5 - k * 5.5;
cyl(context, rid + ("hole" ~ k), vector(hx, yi + side * 0.75, -1.1), vector(hx, yi + side * 0.75, 0.1), 0.085);
holes = append(holes, qCreatedBy(rid + ("hole" ~ k), EntityType.BODY));
}
opBoolean(context, rid + "cut", { "tools" : qUnion(append(holes, qCreatedBy(rid + "slot", EntityType.BODY))), "targets" : qCreatedBy(rid + "body", EntityType.BODY), "operationType" : BooleanOperationType.SUBTRACTION });
roundAll(context, rid + "round", qCreatedBy(rid + "body", EntityType.BODY), 0.04);
nameIt(context, qContainsPoint(qCreatedBy(id, EntityType.BODY), vector(f - 0.5, yi + side * 0.9, -0.2) * inch), side > 0 ? "Left Rail" : "Right Rail", color(0.25, 0.25, 0.28));
}

mkBox(context, id + "stop", f - 3.5, f - 2.5, yc - 1.5, yc + 1.5, -0.3, 0);
cyl(context, id + "sh1", vector(f - 3, yc + 1, -0.4), vector(f - 3, yc + 1, 0.1), 0.085);
cyl(context, id + "sh2", vector(f - 3, yc - 1, -0.4), vector(f - 3, yc - 1, 0.1), 0.085);
opBoolean(context, id + "stopCut", { "tools" : qUnion([qCreatedBy(id + "sh1", EntityType.BODY), qCreatedBy(id + "sh2", EntityType.BODY)]), "targets" : qCreatedBy(id + "stop", EntityType.BODY), "operationType" : BooleanOperationType.SUBTRACTION });
roundAll(context, id + "rStop", qCreatedBy(id + "stop", EntityType.BODY), 0.04);
nameIt(context, qContainsPoint(qCreatedBy(id, EntityType.BODY), vector(f - 2.6, yc, -0.15) * inch), "Stop Block", color(0.8, 0.2, 0.2));
});
