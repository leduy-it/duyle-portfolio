"""Do Vietnamese marks fail before the letters under them when a scan gets worse?

Renders synthetic Vietnamese pages, degrades them in steps, reads them with
Apple Vision and scores letters and marks separately. See README.md.

  python run.py --pilot   # other sentences, used only to choose the steps
  python run.py           # scored run, writes results.json and results.csv
"""
import argparse, csv, json, platform, random, subprocess, tempfile, time, unicodedata
from collections import Counter, defaultdict
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = Path(__file__).parent
FONT_DIR = Path("/System/Library/Fonts/Supplemental")
FONTS = ["Arial.ttf", "Times New Roman.ttf", "Verdana.ttf", "Courier New.ttf"]
DPI, POINT = 300, 11
SIZE = round(POINT * DPI / 72)
LINE_H, MARGIN, LINES = SIZE * 2, 80, 10

STEPS = {
    "blur": [2, 3, 4, 5, 6],            # Gaussian radius in pixels at 300 dpi
    "resolution": [150, 100, 75, 60, 50],  # dpi of the scan, resized back to 300
    "noise": [40, 80, 120, 160, 200],   # standard deviation on a 0-255 scale
}

PILOT = """Khách hàng cần mang theo bản gốc để đối chiếu.
Phòng giao dịch mở cửa từ tám giờ sáng.
Vui lòng kiểm tra lại số tài khoản nhận tiền.
Hợp đồng có hiệu lực kể từ ngày ký.
Người đại diện ký và ghi rõ họ tên.
Mọi thay đổi phải được thông báo bằng văn bản.
Địa chỉ thường trú ghi theo sổ hộ khẩu.
Biên lai này không có giá trị thanh toán.
Số tiền viết bằng chữ phải khớp với số.
Bên nhận chịu phí chuyển khoản nếu có.
Giấy tờ hết hạn sẽ không được chấp nhận.
Đề nghị điền đầy đủ các mục bên dưới."""

SCORED = """Họ và tên chủ tài khoản được viết bằng chữ in hoa.
Nơi cấp giấy tờ tùy thân ghi đúng như trên thẻ.
Khoản vay được giải ngân sau khi hồ sơ hợp lệ.
Lãi suất áp dụng cho kỳ hạn mười hai tháng.
Đường Nguyễn Thị Minh Khai, phường Võ Thị Sáu.
Chữ ký phải giống với mẫu đã đăng ký trước đây.
Thời hạn trả nợ cuối cùng là ngày cuối quý.
Bệnh nhân đã tạm ứng một phần viện phí.
Tổng cộng tiền hàng chưa gồm thuế giá trị gia tăng.
Người thụ hưởng ở tỉnh Thừa Thiên Huế.
Quầy số bảy tiếp nhận hồ sơ mở thẻ mới.
Nghề nghiệp hiện tại và nơi công tác.
Cửa hàng bán vật liệu xây dựng và đồ gỗ.
Tình trạng hôn nhân của người đề nghị vay.
Quận Bình Thạnh nằm ở phía bắc trung tâm.
Đơn vị vận chuyển giữ lại một liên phiếu.
Mã số thuế của doanh nghiệp gồm mười chữ số.
Bản sao phải có dấu chứng thực của ủy ban.
Ngân hàng sẽ gọi điện để xác nhận thông tin.
Thẻ bị mất cần được khóa ngay lập tức.
Kỹ sư kiểm tra lại từng dòng trước khi gửi.
Quyển sổ tiết kiệm đứng tên hai vợ chồng.
Phiếu khám bệnh ghi rõ triệu chứng ban đầu.
Hóa đơn điện tử được gửi qua hộp thư.
Xã Tân Phú Trung thuộc huyện Củ Chi cũ.
Ông Lý và bà Đặng cùng ký vào biên bản.
Giá trị tài sản thế chấp được định giá lại.
Nhân viên trực quầy hướng dẫn cách điền mẫu.
Những khoản nợ quá hạn phải chịu lãi phạt.
Bưu phẩm được giữ tại bưu cục trong năm ngày."""


def fold(text):
    """Drop every Vietnamese mark but keep the letter: ấ -> a, đ -> d."""
    text = text.replace("đ", "d").replace("Đ", "D")
    return "".join(c for c in unicodedata.normalize("NFD", text) if not unicodedata.combining(c))


def render(lines, font_name):
    font = ImageFont.truetype(str(FONT_DIR / font_name), SIZE)
    page = Image.new("L", (1900, 2 * MARGIN + LINE_H * len(lines)), 255)
    draw = ImageDraw.Draw(page)
    for i, line in enumerate(lines):
        draw.text((MARGIN, MARGIN + i * LINE_H), line, font=font, fill=0)
    return page


def degrade(page, kind, step, rng):
    if kind == "blur":
        return page.filter(ImageFilter.GaussianBlur(step))
    if kind == "resolution":
        small = page.resize([round(v * step / DPI) for v in page.size], Image.Resampling.BOX)
        return small.resize(page.size, Image.Resampling.BICUBIC)
    if kind == "noise":
        pixels = np.asarray(page, dtype=np.float32) + rng.normal(0, step, (page.height, page.width))
        return Image.fromarray(pixels.clip(0, 255).astype(np.uint8))
    return page


def align(truth, read):
    """Levenshtein alignment on folded text. Returns (truth index, read index) pairs."""
    a, b = fold(truth), fold(read)
    cost = [[i + j if not i or not j else 0 for j in range(len(b) + 1)] for i in range(len(a) + 1)]
    for i in range(1, len(a) + 1):
        for j in range(1, len(b) + 1):
            cost[i][j] = min(cost[i - 1][j - 1] + (a[i - 1] != b[j - 1]), cost[i - 1][j] + 1, cost[i][j - 1] + 1)
    i, j, pairs = len(a), len(b), []
    while i or j:
        if i and j and cost[i][j] == cost[i - 1][j - 1] + (a[i - 1] != b[j - 1]):
            i, j = i - 1, j - 1
            pairs.append((i, j))
        elif i and cost[i][j] == cost[i - 1][j] + 1:
            i -= 1
        else:
            j -= 1
    return cost[-1][-1], pairs[::-1]


def distance(a, b):
    row = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        last, row[0] = row[0], i
        for j, y in enumerate(b, 1):
            last, row[j] = row[j], min(last + (x != y), row[j] + 1, row[j - 1] + 1)
    return row[-1]


def score(lines, found):
    """Match each box to the line it sits on, then count letters and marks apart."""
    height = 2 * MARGIN + LINE_H * len(lines)
    rows = defaultdict(list)
    for box in found:
        i = round((box["y"] * height - MARGIN - SIZE / 2) / LINE_H)
        rows[min(max(i, 0), len(lines) - 1)].append(box)
    out, swaps = Counter(), Counter()
    for i, line in enumerate(lines):
        truth = unicodedata.normalize("NFC", line)
        text = " ".join(b["text"] for b in sorted(rows[i], key=lambda b: b["x"]))
        read = unicodedata.normalize("NFC", " ".join(text.split()))
        wrong, pairs = align(truth, read)
        out["chars"] += len(truth)
        out["full_errors"] += distance(truth, read)
        out["letter_errors"] += wrong
        for ti, ri in pairs:
            t, r = truth[ti], read[ri]
            if fold(t) == t or fold(t) != fold(r):
                continue  # not a marked letter, or the letter itself was misread
            out["marks"] += 1
            if t != r:
                out["mark_errors"] += 1
                out["mark_lost"] += r == fold(r)
                swaps[f"{t}→{r}"] += 1
        out["marked_in_truth"] += sum(fold(c) != c for c in truth)
    return out, swaps


def spread(pages, top, bottom, rng):
    """Pooled rate in percent with a 95% bootstrap interval over pages."""
    t = np.array([p[top] for p in pages], float)
    b = np.array([p[bottom] for p in pages], float)
    if not b.sum():
        return None
    pick = rng.integers(0, len(pages), (2000, len(pages)))
    down = b[pick].sum(1)
    boot = 100 * t[pick].sum(1)[down > 0] / down[down > 0]
    low, high = np.percentile(boot, [2.5, 97.5])
    return [round(float(v), 1) for v in (100 * t.sum() / b.sum(), low, high)]


def main():
    args = argparse.ArgumentParser()
    args.add_argument("--pilot", action="store_true")
    args.add_argument("--ocr", help="reuse a compiled ocr.swift")
    args = args.parse_args()
    pilot = args.pilot
    source = (PILOT if pilot else SCORED).splitlines()
    conditions = [("clean", 0)] + [(k, s) for k, steps in STEPS.items() for s in steps]
    started = time.time()

    with tempfile.TemporaryDirectory() as tmp:
        if not args.ocr:
            subprocess.run(["swiftc", "-O", str(HERE / "ocr.swift"), "-o", f"{tmp}/ocr"], check=True)
        truth, paths = {}, []
        random.Random(1).shuffle(source)
        # Pages never share a sentence: 1 pilot page, 3 scored pages.
        for text in range(len(source) // LINES):
            lines = source[text * LINES:(text + 1) * LINES]
            for f, font in enumerate(FONTS):
                page = render(lines, font)
                for c, (kind, step) in enumerate(conditions):
                    name = f"{text}-{f}-{kind}-{step}.png"
                    degrade(page, kind, step, np.random.default_rng([text, f, c])).save(f"{tmp}/{name}", compress_level=1)
                    truth[name] = (lines, kind, step)
                    paths.append(f"{tmp}/{name}")
        reply = subprocess.run([args.ocr or f"{tmp}/ocr"], input="\n".join(paths), stdout=subprocess.PIPE, text=True, check=True)

    pages, swaps = defaultdict(list), defaultdict(Counter)
    for row in map(json.loads, reply.stdout.splitlines()):
        lines, kind, step = truth[row["image"]]
        counts, seen = score(lines, row["lines"])
        pages[row["correction"], kind, step].append(counts)
        swaps[row["correction"]] += seen

    rng, table = np.random.default_rng(0), []
    for (correction, kind, step), group in sorted(pages.items(), key=lambda kv: (kv[0][0], list(["clean", *STEPS]).index(kv[0][1]), conditions.index(kv[0][1:]))):
        total = sum(group, Counter())
        table.append({
            "language_correction": correction, "damage": kind, "step": step, "pages": len(group),
            "letter_error": spread(group, "letter_errors", "chars", rng),
            "mark_error": spread(group, "mark_errors", "marks", rng),
            "full_cer": spread(group, "full_errors", "chars", rng),
            "marks_scored": total["marks"], "marked_in_truth": total["marked_in_truth"], "chars": total["chars"],
            "mark_errors": total["mark_errors"], "mark_lost": total["mark_lost"],
        })
        r = table[-1]
        print(f"{'corr' if correction else 'raw ':4} {kind:10} {step:>4}  letters {r['letter_error']}  marks {r['mark_error']}  full {r['full_cer']}")
    print(f"{time.time() - started:.0f} s, {len(paths)} images")
    if pilot:
        return
    (HERE / "results.json").write_text(json.dumps({
        "machine": f"{platform.machine()}, macOS {platform.mac_ver()[0]}",
        "table": table,
        "most_common_mark_errors": {("with" if k else "without") + "_correction": v.most_common(15) for k, v in swaps.items()},
    }, ensure_ascii=False, indent=2) + "\n")
    with open(HERE / "results.csv", "w", newline="") as f:
        out = csv.writer(f)
        out.writerow(["language_correction", "damage", "step", "pages", "chars", "marks_scored",
                      *(f"{m}_{s}" for m in ("letter_error", "mark_error", "full_cer") for s in ("pct", "low", "high"))])
        for r in table:
            out.writerow([r["language_correction"], r["damage"], r["step"], r["pages"], r["chars"], r["marks_scored"],
                          *(v for m in ("letter_error", "mark_error", "full_cer") for v in (r[m] or ["", "", ""]))])


if __name__ == "__main__":
    main()
