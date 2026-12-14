"""Turn raw generated shop art (flat magenta background) into transparent
520x520 PNGs in public/, matching the existing shop item illustrations.

Usage:
    python scripts/process-shop-art.py [raw_dir] [out_dir]

Defaults: raw_dir=docs/shop-art/raw, out_dir=public. Every *.png in raw_dir is
processed and written to out_dir under the same file name.
"""
import sys
from collections import deque
from pathlib import Path

from PIL import Image, ImageChops

SIZE = 520
FILL = 0.80  # subject fills ~80% of the frame, like the existing set
TOLERANCE = 70  # max per-channel distance from the sampled background colour


def sample_background(img: Image.Image) -> tuple[int, int, int]:
    w, h = img.size
    corners = [img.getpixel(p)[:3] for p in ((0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1))]
    return tuple(sorted(c[i] for c in corners)[len(corners) // 2] for i in range(3))  # type: ignore[return-value]


def close(px: tuple[int, ...], bg: tuple[int, int, int]) -> bool:
    return all(abs(px[i] - bg[i]) <= TOLERANCE for i in range(3))


def key_out_background(img: Image.Image) -> Image.Image:
    img = img.convert("RGBA")
    w, h = img.size
    px = img.load()
    bg = sample_background(img)
    seen = bytearray(w * h)
    queue: deque[tuple[int, int]] = deque()
    for x in range(w):
        queue.append((x, 0))
        queue.append((x, h - 1))
    for y in range(h):
        queue.append((0, y))
        queue.append((w - 1, y))
    while queue:
        x, y = queue.popleft()
        i = y * w + x
        if seen[i]:
            continue
        seen[i] = 1
        if not close(px[x, y], bg):
            continue
        px[x, y] = (0, 0, 0, 0)
        if x > 0:
            queue.append((x - 1, y))
        if x < w - 1:
            queue.append((x + 1, y))
        if y > 0:
            queue.append((x, y - 1))
        if y < h - 1:
            queue.append((x, y + 1))
    return despill_edges(img)


def despill_edges(img: Image.Image, passes: int = 2) -> Image.Image:
    """Remove the magenta fringe left on anti-aliased outline pixels."""
    w, h = img.size
    px = img.load()
    for _ in range(passes):
        kill = []
        for y in range(h):
            for x in range(w):
                r, g, b, a = px[x, y]
                if a == 0 or (r + b) / 2 - g < 55:
                    continue
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    nx, ny = x + dx, y + dy
                    if 0 <= nx < w and 0 <= ny < h and px[nx, ny][3] == 0:
                        kill.append((x, y))
                        break
        for x, y in kill:
            px[x, y] = (0, 0, 0, 0)
    return img


def fit_to_canvas(img: Image.Image) -> Image.Image:
    bbox = img.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox()
    if bbox is None:
        raise ValueError("image is empty after background removal")
    subject = img.crop(bbox)
    scale = (SIZE * FILL) / max(subject.size)
    new_size = (max(1, round(subject.width * scale)), max(1, round(subject.height * scale)))
    subject = subject.resize(new_size, Image.LANCZOS)
    canvas = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    canvas.paste(subject, ((SIZE - subject.width) // 2, (SIZE - subject.height) // 2), subject)
    return canvas


def main() -> int:
    raw_dir = Path(sys.argv[1] if len(sys.argv) > 1 else "docs/shop-art/raw")
    out_dir = Path(sys.argv[2] if len(sys.argv) > 2 else "public")
    files = sorted(raw_dir.glob("*.png"))
    if not files:
        print(f"No PNG files in {raw_dir}")
        return 1
    for src in files:
        out = fit_to_canvas(key_out_background(Image.open(src)))
        out.save(out_dir / src.name, optimize=True)
        print(f"{src.name}: ok -> {out_dir / src.name}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
