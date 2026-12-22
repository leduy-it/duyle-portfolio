# Gracie's five forms

Level 1 is the original Gracie in `../hatch-pet-plus/bunny`. She is never replaced: the small Gracies along the page are always her, and a visitor can wear her again at any level.

Each folder here is one later form: a whole 8x11 atlas in the hatch-pet format (192x208 cells), never pieces drawn over her. `src/components/motion/gracie-level.ts` picks the folder. All art was made on 2026-12-22 with OpenAI image generation, each form starting from the one before it.

| Folder | Form | Atlas |
| --- | --- | --- |
| `lv2` | Red knitted scarf, pink flower pin | Every pose drawn by the hatch-pet evolution pipeline, laptop row redrawn |
| `lv3` | Violet cape with gold stars | Every pose drawn |
| `lv4` | Gold crown, gold ear tips | Every pose drawn |
| `lv5` | Night-sky cape with a crescent moon | Every pose drawn |

Levels 3 to 5 come from six pose sheets per level, twelve drawings each: level 2 gives the pose, the level's own portrait gives the character. A few standing frames are reused where level 1 repeats them too, so nothing jumps between moves.

- `motion/doze.webp` and `motion/sleep.webp`: that form nodding off with a carrot, then asleep on her back. One drawing each, in eight frames.
- `forms.webp`: the first idle frame of all five forms, for the picker.
- `motion/ideas.webp`: thinking at her laptop, twelve frames made from that level's laptop row, with a question mark and then a light bulb drawn into them.
