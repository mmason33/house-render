# Backyard pool designer

A to-scale 3D model of the house and yard for planning a pool. It is a plain static page with no build step.

Run it locally: `python3 -m http.server` in this folder, then open http://localhost:8000.

## Files

- `js/site-data.js`: every measurement of the existing house and yard, in feet, with its source. Correct these after a tape measure or survey and the whole model follows.
- `js/scene.js`: draws the ground, house, patio, block wall, trees and sun.
- `js/pool.js`: draws the proposed pool, deck, gazebo, slate path and furniture.
- `js/garden.js`: draws the ground cover, fire pit, hardscape and low-water plants, and holds their clearance distances and ground cover prices.
- `js/app.js`: camera, controls, clearance checks, estimate, saving.
- `vendor/`: three.js r150 (MIT).

## Accuracy

Scaled to the 36 × 30 ft patio. The patio, back wall, windows, block wall and bank came from a camera reconstruction of the walkthrough video (194 frames, 0.7 px average error). In that reconstruction the patio came out about 35.1 × 30.8 ft, so expect video measurements to be within roughly 3 to 5%. The fence and downhill edge (`fence`, `clearing` and `edge` in `js/site-data.js`) come from the angles in photos taken after the yard was graded, good to roughly 5 to 10 ft; where the fence joins the block wall is assumed. The 12 × 20 ft gazebo was added from later photos; its position is `gazebo.fromEdge` in `js/site-data.js`.

House depth and the uphill lot shape were traced from satellite view and can be off by several feet. Roof height, side windows and individual trees are by eye.

This is for choosing a design. The builder must measure on site, and a soils report should settle where the pool can go.

## Publishing

Settings → Pages → Source: "Deploy from a branch" → `main`, `/ (root)`. Every push to `main` then updates the site.
