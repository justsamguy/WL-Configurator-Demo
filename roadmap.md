# WL Configurator — Roadmap



## v1.2
- Edge customizations in the viewer — complete for supported individual profiles. Squoval and the angled-corners + chamfered-edges combination intentionally remain unmodeled and display a viewer notice.
- Review active vs legacy 3D model assets for this version: identify which app GLBs are still needed, which source Blender files own them, and which files should be removed or re-exported before model-contract edge work continues.
- Dining/conference chair previews implemented: photo-reference model, dynamic estimated seating, separate checkbox, and first-enable-only loading.
- Tabletop/base pricing separated; no-leg configurations disable height, omit its surcharge, and omit overall height from Summary/PDF. Desk prices retain their lower baseline with matching Slab/Encasement premiums; other pricing rules and separately quoted options remain unchanged.
- Unhide Keystone option for conference tables and add dimension handling.
- Dedicated Slab model added: untrimmed wood-only outline, native 36 × 89.80 × 2 inches, fitted to selected dimensions.
- add dedicated models for all designs that currently don't have one
- add color picker wheel to custom resin color so people can see what the table looks like in the viewer.
- think of ways to make it clear how people provide custom instructions (custom river, color, logo, etc.)
- add "half shelf" option to the bottom shelf customization (a smaller bottom shelf)
- add solid wood top as a design
- add different room decor/texture depending on the model
- add different chairs for conference table model
- Review shipping estimate assumptions: sit/stand base weight is not defined, and tabletop-only crate height still uses the remembered overall height. Do not invent weights or packing rules without review.

### Completed QoL — 2026-12-30
- Visible minimum/maximum/empty dimension errors; invalid edits stay visible without altering the last valid configuration.
- Clear Sit-Stand black-only tooltip wording.
- Customization-header expand/collapse chevrons instead of checkbox-style indicators; group prices retained.
- Custom River Design first in customization groups.
- Bold card info buttons.
- Stages open at the top, except immediate returns to the most recently left stage restore its scroll position (desktop and mobile).
- Explicit Shipping mode alongside the other choices; non-standard modes hide address fields without clearing the ZIP.
- Summary table/crate weight and reference crate dimensions using the existing PDF estimation rules.
- Tooltip text and sizing enlarged by 10%, constrained to the viewport.

## v2.0
- Rebuild app in React.js to allow for updates to be pushed to branches and immediately reflect in-browser. (Confirm if this will happen on the internet because of browser caching.)
- Update all variable/object names in code to be recognizable to humans without significantly increasing character count/codebase size.

## v2.x
 - Ability to upload and move logos within the viewer.
 - Screensaver (prompt after 5min inactivity w/ 15sec countdown), then start a full-view slideshow of slowly panned imagery that goes away when the mouse is moved. Images are to be zoomed in to allow the pan to happen.
 - "Build" Button in viewer controls that allows the viewer to play an animation of all the 3D models in a way that builds and assembles the table, revealing all features and parts.
- add an indicator for a popular choice (don't use the little text in a rounded pill-shape in the top corner, that's too common)
