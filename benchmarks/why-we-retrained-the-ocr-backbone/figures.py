"""Draws the two benchmark figures of the post: the chart from results.json, and
one line of a page as the scan and as Vision read it.

  python figures.py path/to/compiled/ocr output/folder
"""
import base64, io, json, random, subprocess, sys, tempfile, unicodedata
from pathlib import Path

from PIL import ImageFont

import run

FONT = "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif"
PANEL, INK, SOFT, GRID, MARK, LETTER = "#0b141d", "#e8eaed", "#c4ccd6", "#2a3a4a", "#ff9933", "#66fcf1"
WORDS = {
    "": dict(
        chart="Share of letters and of marks read wrong as blur, lower resolution and noise get worse. Marks go wrong first in all three.",
        marks="Marks wrong", letters="Letters wrong", blur="Blur", resolution="Lower resolution", noise="Noise",
        axis="clean page → worst scan",
        example="One line at 300, 75 and 50 dpi with the text the OCR returned. At 75 dpi the word mất came back as mắt.",
        read="OCR read"),
    ".vi": dict(
        chart="Tỷ lệ chữ cái sai và dấu sai khi ảnh mờ dần, độ phân giải giảm dần và nhiễu tăng dần. Cả ba trường hợp dấu đều sai trước.",
        marks="Dấu sai", letters="Chữ cái sai", blur="Mờ", resolution="Độ phân giải thấp", noise="Nhiễu",
        axis="trang sạch → scan tệ nhất",
        example="Một dòng chữ ở 300, 75 và 50 dpi và phần chữ OCR trả về. Ở 75 dpi, chữ mất bị đọc thành mắt.",
        read="OCR đọc"),
}


def svg(height, title, body):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 {height}" role="img" aria-labelledby="t" font-family="{FONT}">\n'
            f'  <title id="t">{title}</title>\n  <rect width="720" height="{height}" rx="16" fill="{PANEL}"/>\n{body}\n</svg>\n')


def chart(table, w):
    rows = {(r["damage"], r["step"]): r for r in table if not r["language_correction"]}
    left, right, tall, top_value = 92, 576, 150, 45
    out = [f'<path d="M32 46H76" stroke="{MARK}" stroke-width="6"/><text x="88" y="55" font-size="26" font-weight="700" fill="{MARK}">{w["marks"]}</text>',
           f'<path d="M340 46H384" stroke="{LETTER}" stroke-width="4" stroke-dasharray="9 6"/><text x="396" y="55" font-size="26" font-weight="700" fill="{LETTER}">{w["letters"]}</text>']
    for p, (kind, steps) in enumerate(run.STEPS.items()):
        base = 278 + p * 226
        xy = lambda i, v: (left + i * (right - left) / len(steps), base - v * tall / top_value)
        out.append(f'<text x="32" y="{base - tall - 14}" font-size="26" fill="{INK}">{w[kind]}</text>')
        for v in (0, 20, 40):
            y = xy(0, v)[1]
            out.append(f'<path d="M{left} {y:.0f}H{right}" stroke="{GRID}" stroke-width="2"/>')
            if v != 20:
                out.append(f'<text x="{left - 12}" y="{y + 8:.0f}" font-size="22" text-anchor="end" fill="{SOFT}">{v}%</text>')
        points = [rows["clean", 0]] + [rows[kind, s] for s in steps]
        for key, color, style in (("letter_error", LETTER, 'stroke-width="4" stroke-dasharray="9 6"'), ("mark_error", MARK, 'stroke-width="6"')):
            line = [xy(i, r[key][0]) for i, r in enumerate(points)]
            out.append(f'<polyline points="{" ".join(f"{x:.0f},{y:.1f}" for x, y in line)}" fill="none" stroke="{color}" {style} stroke-linejoin="round"/>')
            x, y = line[-1]
            out.append(f'<circle cx="{x:.0f}" cy="{y:.1f}" r="7" fill="{color}"/><text x="{x + 16:.0f}" y="{y + 9:.0f}" font-size="26" font-weight="700" fill="{color}">{points[-1][key][0]:.1f}%</text>')
    out.append(f'<text x="{(left + right) / 2:.0f}" y="782" font-size="24" text-anchor="middle" fill="{SOFT}">{w["axis"]}</text>')
    return svg(810, w["chart"], "\n".join("  " + o for o in out))


WORDS_SHOWN = 6


def example(ocr):
    """Page 2, Arial, line 6 of the scored text: returns (dpi, crop, text read)."""
    source = run.SCORED.splitlines()
    random.Random(1).shuffle(source)
    lines, row = source[10:20], 5
    page = run.render(lines, "Arial.ttf")
    top = run.MARGIN + row * run.LINE_H
    font = ImageFont.truetype(str(run.FONT_DIR / "Arial.ttf"), run.SIZE)
    wide = round(font.getlength(" ".join(lines[row].split()[:WORDS_SHOWN])))
    out = []
    with tempfile.TemporaryDirectory() as tmp:
        for dpi in (300, 75, 50):
            scan = page if dpi == 300 else run.degrade(page, "resolution", dpi, None)
            scan.save(f"{tmp}/{dpi}.png")
            reply = subprocess.run([ocr], input=f"{tmp}/{dpi}.png", stdout=subprocess.PIPE, text=True, check=True).stdout
            boxes = json.loads(reply.splitlines()[0])["lines"]
            read = min(boxes, key=lambda b: abs(b["y"] * page.height - top - run.SIZE / 2))["text"]
            out.append((dpi, scan.crop((run.MARGIN - 6, top - 6, run.MARGIN + wide + 6, top + 62)), read))
    return lines[row], out


def example_svg(truth, scans, w):
    out = []
    truth = " ".join(truth.split()[:WORDS_SHOWN])
    for i, (dpi, crop, read) in enumerate(scans):
        y, png = 28 + i * 206, io.BytesIO()
        crop.quantize(16).save(png, "PNG", optimize=True)
        read = unicodedata.normalize("NFC", " ".join(read.split()[:WORDS_SHOWN]))
        assert len(read) == len(truth)
        text = "".join(c if c == t else f'<tspan fill="{MARK}" font-weight="700" text-decoration="underline">{c}</tspan>' for c, t in zip(read, truth))
        out += [f'<text x="32" y="{y + 22}" font-size="24" fill="{SOFT}">{dpi} dpi</text>',
                f'<rect x="32" y="{y + 36}" width="656" height="76" rx="8" fill="#fff"/>',
                f'<image x="40" y="{y + 39}" width="{crop.width * 70 / crop.height:.0f}" height="70" href="data:image/png;base64,{base64.b64encode(png.getvalue()).decode()}"/>',
                f'<text x="32" y="{y + 152}" font-size="24" fill="{SOFT}">{w["read"]}</text>',
                f'<text x="164" y="{y + 153}" font-size="34" fill="{INK}">{text}</text>']
    return svg(620, w["example"], "\n".join("  " + o for o in out))


if __name__ == "__main__":
    ocr, folder = sys.argv[1], Path(sys.argv[2])
    table = json.loads((run.HERE / "results.json").read_text())["table"]
    truth, scans = example(ocr)
    for lang, w in WORDS.items():
        (folder / f"marks-vs-letters{lang}.svg").write_text(chart(table, w))
        (folder / f"one-line-three-scans{lang}.svg").write_text(example_svg(truth, scans, w))
    print(truth, *(f"{d}: {r}" for d, _, r in scans), sep="\n")
