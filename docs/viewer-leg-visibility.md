# Leg visibility preview

The scene checkboxes appear before/above the round viewer camera buttons on desktop and mobile.

- **Show legs** starts unchecked until a real leg or preset leg selection exists. A changed leg selection resets the checkbox to checked; other option changes preserve the user's manual visibility choice.
- Unchecking renders the selected leg meshes at 5% opacity (95% transparency), without opaque shadows/depth writes. Rechecking restores each material's original opacity/transparency/depth behavior and mesh shadows. Chairs, tabletop, hardware, finish, and pricing are not changed.
- Enabling before any leg selection uses the Squared base (3 × 1 default tube) as a viewer-only preview. It never selects, prices, or writes that leg to the order/state/share URL. Unchecking that preview leaves the same ghosted base.
- Explicit **None** disables the checkbox and leaves no leg geometry. Existing unsupported Custom/Signature notices and waterfall leg-replacement rules still apply; the toggle does not invent unsupported bases or restore supports replaced by waterfalls.
- Model changes reset the visibility default and discard the unselected Squared fallback. New leg styles/presets default to checked. Sit/stand frames retain authored materials and structure, with opacity applied to their existing mesh materials only.
