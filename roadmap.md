# WL Configurator — Roadmap



## v1.2
- Edge customizations in the viewer — complete for supported individual profiles. Squoval and the angled-corners + chamfered-edges combination intentionally remain unmodeled and display a viewer notice.
- Review active vs legacy 3D model assets for this version: identify which app GLBs are still needed, which source Blender files own them, and which files should be removed or re-exported before model-contract edge work continues.
- Dining/conference chair previews implemented: photo-reference model, dynamic estimated seating, separate checkbox, and first-enable-only loading.
- Add the option to toggle tabletop legs in the 3D viewer (separate from the implemented Room and Chairs checkboxes):
When un-selected, give the legs 80% transparency instead of fully hiding them.
By default, make legs unchecked until a selection is made in the Legs page (or a design preset has already pre-filled the selection). If activated before leg design is chosen, use Squared.
- Audit configurator pricing so tabletop-only and tabletop-with-legs configurations use the correct cost breakdown.
- Unhide Keystone option for conference tables and add dimension handling.
## v2.0
- Rebuild app in React.js to allow for updates to be pushed to branches and immediately reflect in-browser. (Confirm if this will happen on the internet because of browser caching.)
- Update all variable/object names in code to be recognizable to humans without significantly increasing character count/codebase size.

## v2.x
 - Ability to upload and move logos within the viewer.
 - Screensaver (prompt after 5min inactivity w/ 15sec countdown), then start a full-view slideshow of slowly panned imagery that goes away when the mouse is moved. Images are to be zoomed in to allow the pan to happen.
 - "Build" Button in viewer controls that allows the viewer to play an animation of all the 3D models in a way that builds and assembles the table, revealing all features and parts.
