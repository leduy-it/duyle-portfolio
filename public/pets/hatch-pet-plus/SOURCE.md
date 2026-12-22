# Pet artwork source

The original packs came from https://github.com/leduy-it/hatch-pet-plus at 08265025817432bd58fb2ddcd9d2d002ad4c7e23. The refreshed original lineup uses the same source repository at e76d1a95737f2cb343323f2acaebe8c0f24c6f35. Gracie’s laptop loop comes from 79532cb312d50dddfa9d698823673df70606c202. The gallery retains the original pack IDs and now includes Blip’s evolved form, Beacon.

The optional motion packs have their own source manifest in motion-source.json.

Small strips in `bunny/strips/` are cut unchanged from the bunny spritesheet (resized to 96x104 per frame): `thinking` row 8, `writing` row 7, `walk` row 1, `wave` row 3, `idle` row 0.

`bunny/strips/ideas.webp` is Gracie thinking at her laptop: the `writing` frames in twelve steps, with a pixel question mark and then a light bulb drawn into the frames. It is not an upstream clip. `bunny/motion/ideas.webp` is the same clip at full size.

`bunny/strips/make-{pencil,brush,forge,garden}.webp` are four ways Gracie makes the words of a reply, six frames each. They are new drawings made with OpenAI image generation on 2026-12-22 from her own idle frame, not upstream clips.

The Rainwood, Ember Ridge, Tideline, and Saltwind wildlife packs and the corrected Sprig atlas come from hatch-pet-plus at 77a3f05daf7b83200e9b0c59ff9943376e0d1759. Cobble’s repaired jump and Wisp’s rebuilt jump come from 672fd9a31d0ebcd71ca8dd3b257058982f6526cc (the Cobble fix landed in 8fbe095); their pet.json files did not change. Sync the field-guide packs with `node scripts/sync-field-guide-pets.mjs ../hatch-pet-plus`.

Glasswake and Knotling assets come from hatch-pet-plus at a5f002d4be430a5b9a5febdb85380e8b756550a8. The six archived standalone Sprocket packs retain their original IDs.

`bunny/strips/{walk-e,walk-w,rest,sleep,celebrate,carry}.webp` are Gracie's motion clips from `bunny/motion/` (revision in motion-source.json), resized to half (96x104 per frame) with a Lanczos filter; frames and timing are unchanged.

`bunny/motion/doze.webp`, `bunny/motion/sleep.webp` and `bunny/strips/sleep.webp` are not upstream clips (since 2026-12-22). Gracie nods off sitting up with a carrot in her arms, then sleeps on her back. Each is one new drawing made with OpenAI image generation from her own idle frame, bent as a single piece into eight frames. Running `scripts/sync-pet-motion.mjs` would remove them, so restore these files, the `doze` entries in `manifest.json` and `src/data/pets/motion-catalog.json` after a sync.

Fennelark comes from hatch-pet-plus at e99120d5edeba68e9202ef247f30c02149e2298a. Tollwarden and the two-form Wisp manifest come from 2b0309890d63e35cd7a3a81299a5483a0314a97f. Wisp keeps its repaired first atlas.

Galequill comes from 507e9e804376d584832df1714807b7675b42518b. The same Mossback atlas from 2c80f2aa8f38c94c69cd8e10811560dc37237685 is used in its own pack and as Grove stage 2. Nimbus's forecast-gauge work animation comes from f81c0fa2763333699fda9c7225e9973030d71e7d.
Kiln’s redrawn jump comes from 9cab5b779a78eeed6a401e1743b4b96b2b6f5eb6.
The Spindlefin and Loomwake atlases and their shared manifest come from b72b891ca69298812fd7688f4d29f42a1dbc482a.
