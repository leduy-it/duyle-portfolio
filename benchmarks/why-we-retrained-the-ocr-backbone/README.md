# Do Vietnamese marks fail before the letters under them?

Benchmark for the post `why-we-retrained-the-ocr-backbone`.

## Question

The post says that when a scan gets worse, OCR loses Vietnamese marks (`ấ` read as `â` or `a`) before it loses the letters. Is that visible with an OCR engine anyone with a Mac can run?

## Method

- 30 sentences written for this test, split into 3 pages of 10 lines that share no sentence. No real names, documents or company data.
- 4 fonts (Arial, Times New Roman, Verdana, Courier New), 11 pt at 300 dpi, black on white. 12 pages per step.
- Three separate kinds of damage, five steps each: Gaussian blur, lower scan resolution (scaled back to 300 dpi) and Gaussian noise.
- Apple Vision, accurate mode, Vietnamese only. Main result: language correction off. It is also run with correction on.
- **Letter error**: Levenshtein distance divided by text length, after removing every mark from both the truth and the output (`ấ` to `a`, `đ` to `d`).
- **Mark error**: among marked letters whose base letter was read correctly, the share with a wrong or missing mark. A letter that was misread never counts against the marks.
- Rates are pooled over 12 pages. The interval is a 95% bootstrap over pages.

The steps were chosen on a pilot page with other sentences (`--pilot`) and then fixed. The rule was also fixed before the scored run: marks fail first if mark error passes 5% at a milder step than letter error does, for all three kinds of damage.

## Run it

```bash
uv run --no-project --python 3.12 --with pillow --with numpy python run.py
```

Needs a Mac with the Xcode command line tools. The first Vision call compiles Apple's model and can fail with an `e5rtError` on a busy machine; run it again.

`figures.py` draws the two figures of the post from `results.json` and one rerun of a single line.

## Result

Run on 2026-12-23: Apple M4, macOS 27.0, Vision text recognition revision 3, Python 3.12, Pillow 13.0.0, numpy 2.5.5. 192 images, 377 s on a busy machine. Percent, with the 95% interval, language correction off:

| Damage | Step | Letters wrong | Marks wrong |
| --- | --- | --- | --- |
| clean |  | 0.1 (0.0 to 0.2) | 0.6 (0.2 to 1.0) |
| blur | 2 | 0.0 (0.0 to 0.0) | 4.0 (2.1 to 5.7) |
| blur | 3 | 0.0 (0.0 to 0.1) | 7.8 (4.1 to 11.9) |
| blur | 4 | 0.2 (0.1 to 0.4) | 14.3 (9.3 to 20.1) |
| blur | 5 | 1.2 (0.6 to 1.9) | 19.6 (14.9 to 25.0) |
| blur | 6 | 20.6 (7.4 to 37.4) | 32.0 (23.4 to 44.3) |
| resolution | 150 | 0.1 (0.0 to 0.1) | 0.7 (0.2 to 1.4) |
| resolution | 100 | 0.0 (0.0 to 0.0) | 2.3 (1.1 to 3.6) |
| resolution | 75 | 0.0 (0.0 to 0.1) | 7.6 (4.7 to 10.4) |
| resolution | 60 | 0.1 (0.0 to 0.2) | 12.6 (7.9 to 18.2) |
| resolution | 50 | 0.9 (0.4 to 1.4) | 17.3 (11.4 to 23.5) |
| noise | 40 | 0.0 (0.0 to 0.1) | 1.0 (0.4 to 1.6) |
| noise | 80 | 0.1 (0.0 to 0.2) | 4.4 (2.6 to 6.2) |
| noise | 120 | 0.5 (0.3 to 0.7) | 13.4 (10.4 to 16.4) |
| noise | 160 | 3.0 (1.7 to 4.3) | 26.0 (19.9 to 32.0) |
| noise | 200 | 12.5 (5.4 to 21.1) | 40.2 (33.0 to 48.7) |

The rule holds for all three. Marks pass 5% at blur 3, 75 dpi and noise 120, where letters are at 0.5% or less. Letters pass 5% only at blur 6 and noise 200, and never on the resolution steps.

Of 2,320 mark errors over all steps, 612 lost the mark completely. The other 1,708 still carried a mark, only not the right one. With language correction on, every rate stays within one point.

All rows, both settings: `results.csv` and `results.json`.

## Limits

- One OCR engine, and not the model the post is about.
- Synthetic black print on white. No folds, shadows, stamps, handwriting or JPEG damage.
- `đ` read as `d` counts as a mark error (114 of the 2,320).
- The 12 pages of a step reuse 3 texts in 4 fonts, so the intervals are probably a little too narrow.
- "Marks wrong" covers only letters whose base was read. On the worst pages many letters are missing from it.
