# Viewer Model Contract

This document defines the first-pass contract between exported GLB assets and the browser viewer. The goal is to make the viewer interpret model files intentionally instead of guessing from arbitrary mesh topology.

## Current Runtime Shape

- `data/viewer-models.json` remains the runtime manifest.
- `data/viewer-model-inventory.json` tracks active, runtime-code, and legacy-candidate assets.
- `scripts/validate-viewer-models.mjs` validates manifest and inventory consistency.
- Rounded, angled, and chamfered edge selections resolve to authored tabletop override GLBs in `assets/models/contract/`. The runtime preserves the authored river tabletop and resin geometry instead of generating replacement tabletop geometry in the browser. Squoval is tracked as a future design/model path.
- Contract tabletop implementation files live in `assets/models/contract/`.
- Original tabletop GLBs are copied to `assets/models/reference-originals/` for comparison.

## Current Asset Audit Notes

- Original `Walnut tabletop.glb` has one node/mesh named `Tabletop`, one material, one embedded image, and one texture.
- Original `live-edge-walnut-river-tabletop.glb` has one node/mesh named `Tabletop`, one material, and no embedded images/textures.
- Original `epoxy-edited-multi-grey.glb` has one node/mesh named `Tabletop`, one material, one embedded image, and one texture.
- The current contract GLBs preserve that geometry/material content but normalize Blender node transforms and rename the mesh/object/materials to stable contract names.
- Because the tabletop and epoxy assets are finished single-mesh visual pieces, the viewer cannot safely infer separate slab pieces, island pieces, resin fill, or editable boundary loops from the GLBs alone.
- The leg assets are more naturally separated into named bars/plates and are less risky for the current scaling/placement model.

## Required Tabletop Contract

Runtime tabletop assets should resolve to these logical parts:

- `tabletop`: wood tabletop source.
- `tabletop-epoxy`: epoxy preview/fill source, optional for wood-only designs.
- `tabletop-glass`: generated viewer part when the glass add-on is selected.
- `tabletop-waterfall`: generated viewer part when waterfall add-ons are selected.

The contract assumes this coordinate basis:

- X axis: tabletop width.
- Y axis: height/thickness.
- Z axis: tabletop length.
- Origin: centered horizontally, bottom aligned after viewer import normalization.
- Units: source dimensions are recorded in inches and converted by `dimensionRules.unitsPerInch`.

## Texture And Layout Rules

### Slab design

`designs.des-slab` replaces the default tabletop parts with the single wood-only
`contract/tabletop-slab-wood-36in.glb`. Its native bounds are **36 × 89.8014 × 2 inches**
(width × length × thickness). No resin mesh is loaded. Other designs keep their
existing tabletop parts and edge overrides.

The reproducible export is `scripts/export-slab-tabletop.py`, using the reviewed
`output/slab-texture-review/untrimmed-slab-walnut-texture-plus15.blend` in the parent
OpenClaw workspace (or an explicit input argument). The GLB embeds a JPEG walnut
texture and preserves the reviewed 15% larger grain scale and irregular outline.
Edge/end-grain mapping remains illustrative, not fabrication-precise.

`fitToSelectedDimensions` fits this asset's actual X/Z bounds to the user's selected
width/length, retaining 2-inch thickness and the existing height/leg positioning.
`textureRotation: 0` preserves its longitudinal UV orientation when a selected wood
texture replaces the embedded map; other assets retain their existing rotation.
Edge-profile options do not replace this slab with river geometry. Existing order
options, compatibility and prices are unchanged. PDF Technical notes identify the
slab preview as illustrative, with no resin fill shown.

Verify with `node scripts/test-slab.cjs` against a local HTTP server, in addition to
the shared manifest and pricing tests.

- Preserve top-surface UVs for wood.
- Preserve top-surface UVs and interior layout for epoxy.
- Do not remap the tabletop top face as part of edge shaping.
- Do not use runtime geometry replacement for the whole tabletop unless the exported source asset is designed for it.
- Future edge operations may affect only the outer tabletop boundary.

## Edge Editing Rules

The current contract is `authored-geometry-only`: edge profile selections must not synthesize a filled tabletop footprint, edit the epoxy river, or add runtime geometry that can cover the open river. Edge profiles should be represented by exported profile-specific tabletop/resin assets or left as non-visual order selections.

TODO: Move Squoval out of runtime edge modifiers and into a dedicated design/model path with its own tabletop source asset or exported footprint metadata. Squoval changes the 2D tabletop silhouette, so it should not be implemented as a small edge treatment on the standard slab.

Before enabling true cut-face/side-wall geometry, the source assets need one of these supported paths:

- Clean separated tabletop regions with known rectangular source bounds and stable UVs.
- A known outer-boundary loop or exported metadata that identifies the editable perimeter.
- Purpose-built edge/side-band geometry that can follow the selected outline without changing the top surface.

The browser should act as a geometry finisher, not as the table designer. The river layout, islands, wood grain basis, material assignment, and source dimensions should come from the model/export data.

## Export Expectations

For future GLB exports:

- Use stable node/material names.
- Keep wood, epoxy, glass, and base/legs logically separate.
- Apply transforms before export unless a viewer rule explicitly needs an unapplied transform.
- Keep tabletop source bounds documented in the manifest.
- Re-run `node scripts/validate-viewer-models.mjs` before committing asset or manifest changes.
