# Gracie's five forms

Level 1 is the original Gracie in `../hatch-pet-plus/bunny`. She is never replaced: the small Gracies along the page are always her, and a visitor can wear her again at any level.

Each folder here is one later form: a whole 8x11 atlas in the hatch-pet format (192x208 cells), never pieces drawn over her. `src/components/motion/gracie-level.ts` picks the folder. All art was made on 2026-12-22 with OpenAI image generation, each form starting from the one before it.

| Folder | Form | Atlas |
| --- | --- | --- |
| `lv2` | Red knitted scarf, pink flower pin | Every pose drawn by the hatch-pet evolution pipeline |
| `lv3` | Violet cape with gold stars | One whole drawing, bent as a single piece into every row |
| `lv4` | Gold crown, gold ear tips | Same as level 3 |
| `lv5` | Night-sky cape with a crescent moon | Same as level 3 |

- `motion/doze.webp` and `motion/sleep.webp`: that form nodding off with a carrot, then asleep on her back. One drawing each, in eight frames.
- `forms.webp`: the first idle frame of all five forms, for the picker.

Levels 3 to 5 breathe, hop, lean and tilt, but do not yet move their arms. Their pipeline atlases can replace `spritesheet.webp` without a code change.
