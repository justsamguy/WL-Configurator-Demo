# Illustrative chair preview

- Available only for Dining and Conference models through the separate **Show chairs** checkbox. Hidden by default; switching to Coffee/Desk turns it off and hides the control.
- `js/viewer.js` dynamically imports `js/chairPreview.js` only after the checkbox is enabled. That module loads `assets/models/chair-walnut-ladderback.glb` on first use, not during ordinary viewer startup, stage preloading, or configuration restoration.
- The approved photo-reference chair is revision 2 (shortened rear seat overhang), with approximate 45.5-inch overall height and 18-inch seat height. It remains a fixed-size dining chair; it is not stretched into a bar stool for taller tables.
- Rectangular preset layouts use the lower advertised seating count, capped by 24-inch spacing capacity along each edge. Custom sizes use that spacing capacity. Round selections use circumference divided by 24 inches, evenly distributed. The preview cannot guarantee seating comfort or account for every leg, waterfall, or custom fabrication obstruction.
- Chairs face inward and sit 8 inches outward from the tabletop perimeter at their center, slightly tucked under the edge. X = table width, Z = table length, Y = height. The GLB is authored in metres and faces +Z.
- Each chair mesh is instanced across the layout, sharing source geometry/materials/texture. Only instance buffers change with dimensions; disabling hides the group without downloading it again. Room geometry and camera bounds do not include the chair group.
- Loading is asynchronous and guarded against late responses: disabling, changing models, or rebuilding the table cannot re-show a stale chair layout. A failed chair download leaves the table preview usable and permits a retry.
- Chairs are viewer-only illustrative furniture. They do not change pricing, selections, share URLs, or the order; the PDF Technical Specifications notes that chairs are not included.
- Model inventory: `data/viewer-model-inventory.json` under `runtimeCodeAssets`. Editable Blend, generator, reference notes, and review renders are retained outside the deployed app in the operator workspace at `projects/chair-reference-draft/`.
