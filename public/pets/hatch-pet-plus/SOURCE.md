# Pet artwork source

The original packs came from https://github.com/leduy-it/hatch-pet-plus at 08265025817432bd58fb2ddcd9d2d002ad4c7e23. The refreshed original lineup uses the same source repository at e76d1a95737f2cb343323f2acaebe8c0f24c6f35. Gracie’s laptop loop comes from 79532cb312d50dddfa9d698823673df70606c202. The gallery retains the original pack IDs and now includes Blip’s evolved form, Beacon.

The optional motion packs have their own source manifest in motion-source.json.

Small strips in `bunny/strips/` are cut unchanged from the bunny spritesheet (resized to 96x104 per frame): `thinking` row 8, `writing` row 7, `walk` row 1, `wave` row 3, `idle` row 0.

The Rainwood, Ember Ridge, Tideline, and Saltwind wildlife packs and the corrected Sprig atlas come from hatch-pet-plus at 77a3f05daf7b83200e9b0c59ff9943376e0d1759. Cobble’s repaired jump and Wisp’s rebuilt jump come from 672fd9a31d0ebcd71ca8dd3b257058982f6526cc (the Cobble fix landed in 8fbe095); their pet.json files did not change. Sync the field-guide packs with `node scripts/sync-field-guide-pets.mjs ../hatch-pet-plus`.

Glasswake and Knotling assets come from hatch-pet-plus at a5f002d4be430a5b9a5febdb85380e8b756550a8. The six archived standalone Sprocket packs retain their original IDs.

`bunny/strips/{walk-e,walk-w,rest,sleep,celebrate,carry}.webp` are Gracie's motion clips from `bunny/motion/` (revision in motion-source.json), resized to half (96x104 per frame) with a Lanczos filter; frames and timing are unchanged.

`bunny/motion/sleep.webp` and `bunny/strips/sleep.webp` are no longer the upstream clip (since 2026-12-22). They are one new drawing of Gracie asleep, made with OpenAI image generation from her own idle frame, then warped slightly into eight breathing frames. Running `scripts/sync-pet-motion.mjs` would bring the old clip back, so restore these two files after a sync.
