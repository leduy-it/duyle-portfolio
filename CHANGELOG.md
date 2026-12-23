# Changelog

Each entry is a release checkpoint: a tag on the deployed merge commit and a GitHub Release with the same notes. See `AGENTS.md`.

## v2.16.0 · 2026-12-23 · Five posts, rewritten to be used

- All five posts are rewritten in English and Vietnamese. Each says who it is for, opens with three takeaways and ends with something to try tomorrow. They are a quarter to a half shorter than before.
- Four posts now rest on something you can check. Small tests for OCR marks, Text-to-SQL faults, latency and publishing gates are in `benchmarks/`, with scripts, raw results and limits.
- Illustrative charts without a source are gone. The new figures are drawn for a phone, come in both languages and carry a line on how to read them.
- The reading page shows lists, tables, code, links and sources properly, with contents at the top and a smaller, calmer text size.
- Two claims are corrected: what Spider and BIRD measure, and the number of months in the career post title.

## v2.15.0 · 2026-12-23 · Two stories in pixels

- The Growtrics card on the experience page now tells the work in two live pixel scenes, drawn by hand in code.
- Growtrics: Duy photographs an exam page. It is read line by line, a wrong answer is crossed out, five question cards join the syllabus, and a lesson shows the slope and points back to the card it quotes. Gracie follows along in the outfit you picked.
- Talotrace: three testers walk through the same shop on a phone, a tablet and a browser. One finds a total charged twice, the report reaches Gracie, she sends a patch, and the run repeats until all three are green.
- One scene plays at a time, a button pauses both, and with reduced motion they stay finished pictures.

## v2.14.0 · 2026-12-22 · Gracie's full evolution

- The Evolution Studio on the pets page now shows all five of Gracie's forms. Before, it listed only the first one. Preview any of them, then set it as your companion: she wears it on every page.
- Gracie grows through all five forms in Pocket World too. Before, she had three ranks and looked the same in each. Her card shows the whole line and the form that comes next. Pets you already raised keep their rank.

## v2.13.0 · 2026-12-22 · Gracie's wardrobe

PR #43.

- All five of Gracie's outfits are free to wear from the first visit. Open her chat and press "Outfits". Before, four of them stayed locked until she had eaten enough carrots.
- The outfit you pick stays on, also after a reload or a new level. Without a pick, carrots still change her look as she levels up.

## v2.12.0 · 2026-12-22 · Gracie at work

PRs #39 and #42.

- Levels 3, 4 and 5 now have a real drawing for every move: walking both ways, waving, jumping, sulking, waiting, thinking, and turning her head toward the mouse in 16 directions. Before, one drawing was tilted and bounced.
- While she thinks, Gracie works at her laptop in the outfit of her level. A question mark appears, then a light bulb.
- She makes the words of each reply in one of four ways, picked at random and never the same twice in a row: a giant pencil, blue ink, a tiny forge or a vegetable patch.
- Replies offer up to three follow-up questions, and the send button can stop a reply.

## v2.11.0 · 2026-12-22 · River dragons and ridge winds

PR #41.

- Meet Galequill, a wind-bracing stoat from Ember Ridge.
- Discover Spindlefin in Rainwood and preview its level-11 evolution, Loomwake. The long fins and sweeping crest make the two forms easy to tell apart in motion.
- Mossback and Kiln have new five-frame jumps with clear takeoffs and softer landings. Mossback uses the same repaired art in the Grove line.
- Nimbus checks a small forecast gauge when it works.

## v2.10.0 · 2026-12-22 · New companions at Saltwind and Tideline

PR #40.

- Fennelark joins the Saltwind collection, with a quick stride and a seed-tucking work animation.
- Wisp evolves into Tollwarden, a harbor lantern spirit with its own complete atlas. Wisp's first form keeps its repaired jump.
- Shared links can open a particular form in the Evolution Studio. The collection has new field notes in both languages and links to the GitHub guide.

## v2.9.0 · 2026-12-22 · A roomier chat

PRs #37 and #38.

- The chat window gives answers about twice the reading space on phones and a third more on desktop. The notice and "Send to Michael" share one row, and the button no longer repeats under every reply.
- Replies show real bold text, bullets, numbered lists and code. The marks stay hidden while a reply is streaming.
- Gracie stays right beside the newest word as she writes, and no longer covers it.

## v2.8.2 · 2026-12-22 · Gracie knows more

PR #36.

- Gracie answers more about Michael's work in both languages: where a recruiter should start, how he works, his two papers, what he did for each award, the MLOps platform and the 40% latency story.
- She knows her own five levels, his second portfolio at another.duyle.me and whether chats are saved.
- Replies start sooner, because the chat no longer tries a withdrawn model first.

## v2.8.1 · 2026-12-22 · Carrot nap

PR #35.

- Gracie sleeps in a new way at every level: she nods off sitting up with a carrot in her arms, then flops onto her back and keeps hold of it. Her scarf, cape and crown stay on, and the crown slips to one side.

## v2.8.0 · 2026-12-22 · Five Gracies, and the first one stays

PR #34.

- Gracie now has all five levels, each with its own look: the original, a red scarf, a violet cape, a golden crown and a night-sky cape with a crescent moon. Levels come at 3, 8, 15 and 25 carrots.
- The original Gracie is back. The small Gracies along the page are always her, with all of her own moves, and levelling up no longer replaces them.
- Tap "Lv" in Gracie's chat to see all five forms and wear any one already reached, the original included. The choice is remembered.
- Every form has its own sleeping pose.
- Levels 3 to 5 breathe, hop, lean and tilt from one whole drawing. Fully drawn walks and waves will follow.

## v2.7.0 · 2026-12-22 · Gracie's first new form

PR #33.

- Level 2 is a real new Gracie: a red knitted scarf and a flower pin, drawn into all her poses, not placed on top. Three carrots are enough. The companion, the small Gracies in the story and the one that eats carrots all change together.
- She has a new sleeping pose: curled up, two floppy ears, rosy cheeks, breathing softly over eight frames. At level 2 she keeps her scarf on.
- Levels 3 and 4 still show the level 2 form until their art is ready.

## v2.6.1 · 2026-12-22 · Gracie's level without the glitch

PR #32.

- The outfit pieces drawn on top of Gracie are gone: they slipped when she moved. Each level will be a whole new Gracie atlas instead, made with the hatch-pet evolution pipeline; the site already swaps her sheet by level and falls back to today's Gracie until a level's art ships.
- Levels come quicker: 3, 8 and 15 carrots for levels 2, 3 and 4.
- The level is saved in a first-party cookie for a year, so it survives reloads and new tabs. Counts saved by v2.6.0 move over on the next visit.

## v2.6.0 · 2026-12-22 · Big cards again, pre-Gracie, Gracie levels up

PR #31.

- Experience goes back to the big cards; the rows from v2.5.0 felt too packed. Each card now plays its moving pixel scene, with a small official logo beside the company name. Growtrics notes Talotrace in one line. Detail pages show the same scene, logo and note.
- Before Growtrics there was no Gracie yet: older cards show her earlier drafts (pre-Gracie v0.1 to v0.9), same frames, different fur, each labelled under its picture.
- Publications show the JABES logo, the author note and the DOI.
- A rounder carrot pointer with ridges and a leafy top, instead of one that looked like a sword.
- Gracie levels up from the carrots she eats in the click play (5, 15, 30, 60, 100): scarf, flower, cape, crown, then sparkles. A level-up glows and hops, a small "LV n" rises over empty cells, and from level 3 she glitters as she runs. The level is kept in this browser only.

## v2.5.0 · 2026-12-21 · Rows that open, moving pictures, carrot play

PR #30.

- Experience lists every role in rows that open in place when tapped. Each row leads with its pixel picture; a small official logo sits beside the name (no logo for GMO-Z.com RUNSYSTEM, by choice). Growtrics notes Talotrace, a Growtrics product Duy also worked on.
- Publications & Awards: the JABES paper (DOI, second of four authors, original in Vietnamese), the IDT paper (accepted), and the three awards, each opening the same way.
- Seven new animated pixel scenes, one per role and award, loading only when a row opens. With reduced motion the still is shown instead.
- The pointer is a pixel carrot. Every Gracie on the site leans toward it and pops hearts when touched. A click on empty background bursts carrots for a small Gracie to eat, walking only on empty grid cells.

## v2.4.0 · 2026-12-21 · Evolution in months, card pictures

PRs #26, #27, #28.

- The Evolution timeline draws each role as a bar as long as it lasted, on a month axis that ends at now. Awards are single marks in two rows. SoICT moves to Oct 2023, the date on its certificate.
- Cobble's and Wisp's jumps come from hatch-pet-plus 672fd9a: no more clipped frames, and Wisp's jump now matches the rest of its sheet.
- Every experience card has its own pixel picture: Gracie with props drawn from what the card says. Growtrics keeps Duy's own photo.

## v2.3.0 · 2026-12-21 · Pixel type

PR #23.

- Headings and small labels use the VT323 pixel face, sized to match the old text, with Vietnamese support.

## v2.2.0 · 2026-12-21 · Gracie insight, Evolution, responsive pass

PRs #24, #25.

- Each chapter of the story opens with a line from Gracie, counted from the site's own data.
- Experience gains the Evolution timeline, 2023 to now.
- Phones, tablets and wide screens: bigger touch areas, readable line lengths, a root size that grows on wide screens, and a companion that steps aside from controls.

## v2.1.0 · 2026-12-21 · Pixel trail and cursor

PR #22.

- A faint pixel grid lights up where the mouse passes, only on empty background. Pixel arrow and hand cursors.

## v2.0.0 · 2026-12-21 · One-page story

PRs #18, #19, #20, #21.

- The home page becomes the whole site: seven chapters in one scroll, with a chapter timeline and Gracie riding along it.
- A small terminal intro, chapter bridges, Gracie's motion clips at every chapter, and fixes for the phone menu, Back and chat.

## v1.1.0 · 2026-12-21 · Awards and publications

PRs #16, #17.

- Experience shows award photos and references, and a Publications section sits below it. The newest CV is linked.

## v1.0.0 · 2026-12-21 · Baseline

PR #15 and everything before it.

- The site as it stood before the story redesign, including Gracie writing in the chat.
