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
