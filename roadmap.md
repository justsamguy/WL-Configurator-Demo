# WL Configurator — Roadmap



## v1.2
- Edge customizations in the viewer — complete for supported individual profiles. Squoval and the angled-corners + chamfered-edges combination intentionally remain unmodeled and display a viewer notice.
- Review active vs legacy 3D model assets for this version: identify which app GLBs are still needed, which source Blender files own them, and which files should be removed or re-exported before model-contract edge work continues.
- Dining/conference chair previews implemented: photo-reference model, dynamic estimated seating, separate checkbox, and first-enable-only loading.
- Tabletop/base pricing separated; no-leg configurations disable height, omit its surcharge, and omit overall height from Summary/PDF. Desk prices retain their lower baseline with matching Slab/Encasement premiums; other pricing rules and separately quoted options remain unchanged.
- Unhide Keystone option for conference tables and add dimension handling.
- make desk minimum dimensions display an error just like max dimnensions. when an invalid dimension size is input, it should visibly error, not silently revert.
- change "you can have any color as long as its black" tooltip to "Sit-Stand base is only in black. For other colors, choose custom."
- in customization headers, the header's checkbox uses the same visual as the options within, making it confusing. replace the checkbox with up/down chevron changing based on if the header is opened or closed, and just keep the +price total.
- Add dedicated model for slab design layout 
- add dedicated models for all designs that currently don't have one
- Put custom river at the top of customizations.
- add color picker wheel to custom resin color so people can see what the table looks like in the viewer.
- make the card info buttons bold
- always open a stage to the top of it's scroll reach unless it was the last previously opened stage
- think of ways to make it clear how people provide custom instructions (custom river, color, logo, etc.)
- Add "Shipping" button option alongside the other shipping buttons and that show/hides the zip code/region inputs
- add the est. shipping weight + crate to the summary so people see how heavy their table is
- add "half shelf" option to the bottom shelf customization (a smaller bottom shelf)
- make tooltips and their font 10% bigger
- add solid wood top as a design
- add different room decor/texture depending on the model
- add different chairs for conference table model

## v2.0
- Rebuild app in React.js to allow for updates to be pushed to branches and immediately reflect in-browser. (Confirm if this will happen on the internet because of browser caching.)
- Update all variable/object names in code to be recognizable to humans without significantly increasing character count/codebase size.

## v2.x
 - Ability to upload and move logos within the viewer.
 - Screensaver (prompt after 5min inactivity w/ 15sec countdown), then start a full-view slideshow of slowly panned imagery that goes away when the mouse is moved. Images are to be zoomed in to allow the pan to happen.
 - "Build" Button in viewer controls that allows the viewer to play an animation of all the 3D models in a way that builds and assembles the table, revealing all features and parts.
- add an indicator for a popular choice (don't use the little text in a rounded pill-shape in the top corner, that's too common)
