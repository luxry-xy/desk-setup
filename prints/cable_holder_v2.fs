// Keep the "FeatureScript ####;" and "import(path : "onshape/std/geometry.fs" ...)" lines
// that Onshape puts at the top of a new Feature Studio, and paste everything below under them.

annotation { "Feature Type Name" : "Cable Holder v2" }
export const cableHolderV2 = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Slot height" }
        isLength(definition.slotHeight, { (inch) : [0.1, 0.75, 3] } as LengthBoundSpec);
    }
    {
        // Dimensions taken from Cable Holder-3.stl (inches)
        const L = 2 * inch;          // length
        const D = 0.55 * inch;       // total depth
        const lip = 0.25 * inch;     // bottom lip thickness
        const top = 0.25 * inch;     // top thickness
        const slotDepth = 0.3 * inch;
        const S = definition.slotHeight;
        const H = lip + S + top;     // straight front wall height

        const clipThk = 0.2 * inch;  // clips sit on the back 0.2" strip
        const rOut = 0.095 * inch;
        const rIn = 0.055 * inch;
        const neckW = 0.12 * inch;
        const cz = H + 0.1375 * inch; // clip ring center height
        const trimZ = H + 0.176 * inch; // flat top of clips (makes the snap opening)
        const centers = [0.2, 0.6, 1.0, 1.4, 1.8];

        // 1) Main C-shaped body, sketched on the YZ plane and extruded along X
        const bodySk = newSketchOnPlane(context, id + "bodySk", {
                "sketchPlane" : plane(vector(0, 0, 0) * inch, vector(1, 0, 0), vector(0, 1, 0))
            });
        skPolyline(bodySk, "profile", {
                    "points" : [
                        vector(0 * inch, 0 * inch), vector(D, 0 * inch), vector(D, H), vector(0 * inch, H),
                        vector(0 * inch, lip + S), vector(slotDepth, lip + S), vector(slotDepth, lip),
                        vector(0 * inch, lip), vector(0 * inch, 0 * inch)
                    ]
                });
        skSolve(bodySk);
        opExtrude(context, id + "bodyEx", {
                    "entities" : qSketchRegion(id + "bodySk"),
                    "direction" : vector(1, 0, 0),
                    "endBound" : BoundingType.BLIND,
                    "endDepth" : L
                });

        // 2) Cable clip outlines (ring + neck), sketched on the XZ plane, extruded 0.2" in +Y
        const clipSk = newSketchOnPlane(context, id + "clipSk", {
                "sketchPlane" : plane(vector(0, 0, 0) * inch, vector(0, -1, 0), vector(1, 0, 0))
            });
        for (var i = 0; i < size(centers); i += 1)
        {
            const cx = centers[i] * inch;
            skCircle(clipSk, "ring" ~ i, { "center" : vector(cx, cz), "radius" : rOut });
            skRectangle(clipSk, "neck" ~ i, {
                        "firstCorner" : vector(cx - neckW / 2, H),
                        "secondCorner" : vector(cx + neckW / 2, cz)
                    });
        }
        skSolve(clipSk);
        opExtrude(context, id + "clipEx", {
                    "entities" : qSketchRegion(id + "clipSk"),
                    "direction" : vector(0, 1, 0),
                    "endBound" : BoundingType.BLIND,
                    "endDepth" : clipThk
                });

        opBoolean(context, id + "join", {
                    "tools" : qUnion([qCreatedBy(id + "bodyEx", EntityType.BODY), qCreatedBy(id + "clipEx", EntityType.BODY)]),
                    "operationType" : BooleanOperationType.UNION
                });

        // 3) Cable holes + flat trim on top of the clips
        const cutSk = newSketchOnPlane(context, id + "cutSk", {
                "sketchPlane" : plane(vector(0, -0.05, 0) * inch, vector(0, -1, 0), vector(1, 0, 0))
            });
        for (var i = 0; i < size(centers); i += 1)
        {
            skCircle(cutSk, "hole" ~ i, { "center" : vector(centers[i] * inch, cz), "radius" : rIn });
        }
        skRectangle(cutSk, "trim", {
                    "firstCorner" : vector(-0.1 * inch, trimZ),
                    "secondCorner" : vector(L + 0.1 * inch, H + 0.5 * inch)
                });
        skSolve(cutSk);
        opExtrude(context, id + "cutEx", {
                    "entities" : qSketchRegion(id + "cutSk"),
                    "direction" : vector(0, 1, 0),
                    "endBound" : BoundingType.BLIND,
                    "endDepth" : clipThk + 0.1 * inch
                });

        opBoolean(context, id + "cut", {
                    "tools" : qCreatedBy(id + "cutEx", EntityType.BODY),
                    "targets" : qCreatedBy(id + "bodyEx", EntityType.BODY),
                    "operationType" : BooleanOperationType.SUBTRACTION
                });

        // Clean up the helper sketches
        opDeleteBodies(context, id + "cleanup", {
                    "entities" : qUnion([qCreatedBy(id + "bodySk"), qCreatedBy(id + "clipSk"), qCreatedBy(id + "cutSk")])
                });
    });
