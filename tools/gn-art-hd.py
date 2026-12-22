#!/usr/bin/env python3
"""HD panels for Panel View: redraw every shipped comic frame at about twice the size, light it, pack it.

    gn-art-hd.py upscale [--books a,b] [--shard 0/2]   atlas frames -> <cache>/<book>/<id>.png
    gn-art-hd.py pack    [--books a,b]                 finish + encode -> art/hd/<book>.bin
    gn-art-hd.py covers                                library cover strips, from the packs
    gn-art-hd.py check                                 every book has a pack made from its current atlas

The atlases hold frames about 800 px wide; a full-screen panel is 1240 px or more. `upscale` needs
`pip install ncnn pillow numpy` and the Real-ESRGAN line-art model (BSD-3-Clause), from
https://github.com/xinntao/Real-ESRGAN/releases/download/v0.2.5.0/realesrgan-ncnn-vulkan-20220424-ubuntu.zip
unzipped so that GN_HD_MODELS points at its models/ folder. It runs on the CPU, about 2 s a frame.

A pack is ONE file per book (Pages caps dist at 20,000 files):
  4 bytes little-endian header length, a JSON header {atlas, frames: {id: [offset, length, top?, bottom?]}}, AVIF bytes.
`atlas` is the ?v= hash of the atlas it was made from; gn-cinema.js ignores a pack that does not match,
so a redrawn atlas shows its own art until its pack is rebuilt.
"""

import argparse
import io
import json
import os
import re
import struct
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
AXIOM = ROOT / "graphic-novels/axiom-city"
OUT = AXIOM / "art/hd"
CACHE = Path(os.environ.get("GN_HD_CACHE", Path.home() / ".cache/gn-art-hd"))
MODELS = Path(os.environ.get("GN_HD_MODELS", CACHE / "models"))
MODEL = "realesr-animevideov3-x2"
WIDE = 1480  # longest side of a finished panel
QUALITY = 54
COVER = (400, 560)  # a library cover


def books(only=None):
    for page in sorted([*AXIOM.glob("axiom-city-vol-*.html"), *(AXIOM / "episodes").glob("*.html")]):
        m = re.search(r"const GN_ART = (\{.*\});", page.read_text())
        if not m:
            continue
        art = json.loads(m[1])
        path, _, version = art["src"].partition("?v=")
        name = Path(path).stem
        if only and name not in only:
            continue
        yield name, ROOT / path.lstrip("/"), version, art["f"]


def cmd_upscale(args):
    import ncnn
    import numpy as np
    from PIL import Image

    net = ncnn.Net()
    net.opt.use_vulkan_compute = False
    net.opt.num_threads = args.threads
    # half precision overflows in this model on some CPUs and returns noise
    for flag in ("use_fp16_packed", "use_fp16_storage", "use_fp16_arithmetic", "use_bf16_storage"):
        setattr(net.opt, flag, False)
    net.load_param(str(MODELS / f"{MODEL}.param"))
    net.load_model(str(MODELS / f"{MODEL}.bin"))
    k, n = map(int, args.shard.split("/"))
    todo = [(b, a, i, f) for b, a, _, fr in books(args.books) for i, f in fr.items()][k::n]
    for book, atlas, fid, f in todo:
        out = CACHE / book / f"{fid}.png"
        if out.exists():
            continue
        out.parent.mkdir(parents=True, exist_ok=True)
        x, y, w, h = f[:4]
        im = Image.open(atlas).convert("RGB").crop((x, y, x + w, y + h))
        data = np.ascontiguousarray((np.asarray(im).astype(np.float32) / 255).transpose(2, 0, 1))
        ex = net.create_extractor()
        ex.input("data", ncnn.Mat(data).clone())
        big = np.array(ex.extract("output")[1].numpy()).transpose(1, 2, 0)
        tmp = out.with_suffix(".tmp")
        Image.fromarray((big.clip(0, 1) * 255 + 0.5).astype(np.uint8)).save(tmp, "PNG", compress_level=1)
        tmp.rename(out)
        print(book, fid, im.size, flush=True)


def trim_margin(im):
    """Some drawings came back with their own white page margin inside the frame. Zoom past it, keeping
    the frame's shape so balloons, signs and faces placed in percent stay where they belong."""
    import numpy as np

    a = np.asarray(im).astype(np.int16)
    h, w = a.shape[:2]
    paper = (a.min(2) > 232) & (a.max(2) - a.min(2) < 16)
    side = []
    for lines, size in ((paper, h), (paper[::-1], h), (paper.T, w), (paper.T[::-1], w)):
        n = 0
        while n < size * 0.06 and lines[n].mean() > 0.9:
            n += 1
        side.append(n / size if n < size * 0.06 else 0)
    top, bottom, left, right = side
    if sum(x > 0.004 for x in side) < 2:
        return im
    k = max(top + bottom, left + right) + 0.016  # also past the drawn rule just inside the margin
    cx = left / (left + right) if left + right else 0.5
    cy = top / (top + bottom) if top + bottom else 0.5
    x, y = k * cx * w, k * cy * h
    return im.crop((round(x), round(y), round(x + w * (1 - k)), round(y + h * (1 - k)))).resize((w, h), 1)


def backdrop(a):
    """Empty flat areas behind a character become a comic backdrop: rays of light from the subject and
    halftone dots that grow toward the edge. Only large flat areas that reach the top or an upper side
    count, so clothes, skin and blank signs (which carry live lettering) are left alone."""
    import numpy as np
    from scipy import ndimage as nd

    h, w = a.shape[:2]
    q = 4
    s = a[: h // q * q, : w // q * q].reshape(h // q, q, w // q, q, 3).mean((1, 3))
    sh, sw = s.shape[:2]
    slope = sum(np.hypot(nd.sobel(s[..., c], 0), nd.sobel(s[..., c], 1)) for c in range(3))
    flat = nd.binary_erosion(nd.uniform_filter(slope, 5) < 0.11, iterations=2, border_value=1)
    labels, n = nd.label(flat)
    keep = np.zeros_like(flat)
    for i in range(1, n + 1):
        part = labels == i
        if part.mean() < 0.05:
            continue
        # "reaches the edge" allows for a drawn frame line a little way inside it
        up, near_y, near_x = int(sh * 0.45), max(4, int(sh * 0.045)), max(4, int(sw * 0.03))
        top = part[:near_y].any(0).sum() > sw * 0.12
        sides = max(part[:up, :near_x].any(1).sum(), part[:up, -near_x:].any(1).sum()) > sh * 0.12
        if top or sides:
            keep |= part
    if keep.mean() < 0.12:
        return a
    grown = nd.binary_dilation(keep, iterations=4, border_value=0)
    # full size: inside the grown area, only pixels that still have the backdrop's own colour
    weight = nd.gaussian_filter(keep.astype(np.float32), 6) + 1e-4
    base = np.stack([nd.gaussian_filter(s[..., c] * keep, 6) / weight for c in range(3)], 2)
    zoom = (h / sh, w / sw)
    base = np.stack([nd.zoom(base[..., c], zoom, order=1)[:h, :w] for c in range(3)], 2)
    area = nd.zoom(grown.astype(np.float32), zoom, order=1)[:h, :w]
    core = nd.zoom(nd.gaussian_filter(keep.astype(np.float32), 1.2), zoom, order=1)[:h, :w]
    mask = area * np.maximum(np.clip(1.6 - np.abs(a - base).max(2) / 0.045, 0, 1), np.clip(core * 2 - 1, 0, 1))
    mask = nd.gaussian_filter(mask, 0.8)[..., None]

    # the subject is whatever is drawn; light comes from behind it
    drawn = ~grown & (slope > 0.2)
    ys, xs = np.nonzero(drawn) if drawn.any() else (np.array([sh / 2]), np.array([sw / 2]))
    cx, cy = np.median(xs) / sw * w, np.percentile(ys, 35) / sh * h
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    far = np.hypot(xx - cx, yy - cy)
    reach = np.clip(far / np.hypot(max(cx, w - cx), max(cy, h - cy)), 0, 1)
    turn = np.arctan2(yy - cy, xx - cx) / (2 * np.pi)
    blades = np.abs(((turn * 22 + 0.08 * np.sin(turn * 44)) % 1) - 0.5) * 2
    rays = np.clip((blades - 0.5) * far / 55 + 0.5, 0, 1) * np.clip(reach * 2.2 - 0.15, 0, 1)
    cell = max(w, h) / 92
    u, v = (xx + yy) / cell / 1.414, (xx - yy) / cell / 1.414
    spot = np.hypot(u % 1 - 0.5, v % 1 - 0.5) * cell
    dots = np.clip(np.clip(reach - 0.42, 0, 1) * 0.72 * cell - spot + 0.5, 0, 1)

    light = float((base * mask).sum() / (mask.sum() * 3 + 1e-6))
    halo = np.exp(-((reach / 0.36) ** 2))[..., None]
    if light > 0.3:
        tone = 1 - 0.10 * rays - 0.13 * dots * (1 - 0.4 * rays) - 0.10 * reach
        lit = a * tone[..., None]
        lit = 1 - (1 - lit) * (1 - 0.34 * halo)
    else:
        hue = base / (base.max(2, keepdims=True) + 1e-3)
        lit = a + hue * (0.05 * rays + 0.075 * dots)[..., None] + hue * 0.17 * halo
    return a * (1 - mask) + lit * mask


def slab_crop(im):
    """[top, bottom] fractions of a tall panel without the empty lettering box drawn across it, or None.
    The box is a band of plain rows ended by a hard seam across the whole width; plain wall above a
    head has no such seam. Panel View letters tall panels beside the art, so it can show just the scene."""
    import numpy as np

    w, h = im.size
    if h < w * 1.1:
        return None
    a = np.asarray(im.convert("RGB")).astype(np.float32)[:, int(w * 0.08) : int(w * 0.92)] / 255
    plain = a.std(1).max(1) < 0.045

    def band(plain, a):
        misses, n = 0, 0
        for i in range(h):
            misses = 0 if plain[i] else misses + 1
            if misses > h * 0.012:
                n = i - misses + 1
                break
        if n < h * 0.12 or n > h * 0.6:
            return 0
        above, below = a[max(0, n - 10)], a[min(h - 1, n + 10)]
        return n + 4 if (np.abs(above - below).max(1) > 0.05).mean() > 0.8 else 0

    top, bottom = band(plain, a), band(plain[::-1], a[::-1])
    if not top and not bottom:
        return None
    return [round(top / h, 4), round(1 - bottom / h, 4)]


def finish(im):
    """Light a flat-coloured panel the way a comic colourist would, without touching the drawing:
    deeper inks, fuller colour, a glow around lamps and screens, and light that falls off at the edges."""
    import numpy as np
    from PIL import Image, ImageFilter

    im = trim_margin(im)
    w, h = im.size
    k = WIDE / max(w, h)
    if k < 1:
        im = im.resize((round(w * k), round(h * k)), Image.LANCZOS)
    w, h = im.size
    a = np.clip(backdrop(np.asarray(im).astype(np.float32) / 255), 0, 1)
    luma = a @ np.array([0.299, 0.587, 0.114], np.float32)
    dark = float(np.clip((0.52 - luma.mean()) / 0.3, 0, 1))  # night scenes take more glow

    # glow: only saturated or very bright light sources spread, so white paper does not haze over
    sat = a.max(2) - a.min(2)
    source = np.clip((a.max(2) - 0.72) / 0.28, 0, 1) * np.clip(sat * 1.8, 0.05, 1)
    glow = np.zeros_like(a)
    small = Image.fromarray((np.clip(a * source[..., None], 0, 1) * 255).astype(np.uint8)).resize(
        (w // 4, h // 4), Image.BOX
    )
    for radius, weight in ((w / 220, 0.45), (w / 55, 0.55)):
        soft = small.filter(ImageFilter.GaussianBlur(radius)).resize((w, h), Image.BICUBIC)
        glow += np.asarray(soft).astype(np.float32) / 255 * weight
    a = 1 - (1 - a) * (1 - glow * (0.14 + 0.62 * dark))

    # contrast around the middle, inks pulled to true black
    a = np.clip(a, 0, 1)
    a = a + 0.32 * (a - 0.5) * a * (1 - a) * 2
    a = np.clip((a - 0.018) / 0.982, 0, 1)
    # vibrance: dull colours gain more than vivid ones, so skin and reds do not burn
    grey = (a @ np.array([0.299, 0.587, 0.114], np.float32))[..., None]
    sat = (a.max(2) - a.min(2))[..., None]
    a = grey + (a - grey) * (1 + 0.24 * (1 - sat))

    # falling light: warm from the upper left, cooler and darker toward the corners
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u, v = xx / w - 0.5, yy / h - 0.5
    edge = np.clip((np.sqrt((u * 1.15) ** 2 + (v * 1.25) ** 2) - 0.34) / 0.5, 0, 1) ** 1.3
    a *= (1 - np.array([0.40, 0.34, 0.26], np.float32) * edge[..., None])
    key = np.clip(0.75 - np.hypot(u + 0.32, v + 0.42), 0, 1)[..., None]
    a = 1 - (1 - np.clip(a, 0, 1)) * (1 - key * np.array([0.13, 0.095, 0.045], np.float32))
    return Image.fromarray((site_hues(np.clip(a, 0, 1)) * 255 + 0.5).astype(np.uint8))


def hues(a):
    import numpy as np

    hi, lo = a.max(2), a.min(2)
    e = np.maximum(hi - lo, 1e-6)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    return np.where(hi == r, ((g - b) / e) % 6, np.where(hi == g, (b - r) / e + 2, (r - g) / e + 4)) * 60, hi, lo


def site_hues(a, margin=0):
    """The site has no violet (validate-no-purple.mjs: hue 230 to 320). Night blues and glows that lean
    that way settle on navy, magentas on coral; lightness and saturation stay as drawn."""
    import numpy as np

    hue, hi, lo = hues(a)
    d = hi - lo
    off = (hue > 220 - margin) & (hue < 334 + margin) & (d > 0.02)
    if not off.any():
        return a
    h = hue[off]
    h = np.where(h < 285, 220 - margin - (h - 220) * 0.2, 344 + margin / 2 - (h - 285) * 0.2) / 60
    x = (1 - np.abs(h % 2 - 1)) * d[off]
    c, z, k = d[off], np.zeros_like(x), h.astype(int)
    rgb = np.select([(k == 3)[:, None], (k == 5)[:, None]], [np.stack([z, x, c], 1), np.stack([c, z, x], 1)])
    out = a.copy()
    out[off] = rgb + lo[off][:, None]
    return out


def save_clean(im, path, quality):
    """WebP whose decoded pixels pass the palette check too: chroma noise at hard edges is calmed and re-saved."""
    import numpy as np
    from PIL import Image
    from scipy import ndimage as nd

    a = site_hues(np.asarray(im).astype(np.float32) / 255, 8)  # room for the codec to drift
    for turn in range(16):
        Image.fromarray((a * 255 + 0.5).astype(np.uint8)).save(path, quality=quality, method=4)
        got = np.asarray(Image.open(path).convert("RGB")).astype(np.float32) / 255
        hue, hi, lo = hues(got)  # the check's own limits, a little stricter
        hits = (hue > 229) & (hue < 321) & (hi > 70 / 255) & (hi - lo > 34 / 255)
        if not hits.any():
            return
        near = nd.binary_dilation(hits, iterations=6 + 2 * turn)[..., None]  # out to the codec's 16px blocks
        grey = a.mean(2, keepdims=True)
        a = np.where(near, grey + (a - grey) * 0.6, a)
    raise SystemExit(f"{path.name}: still has off-palette pixels")


def encode(png):
    from PIL import Image

    buf = io.BytesIO()
    im = finish(Image.open(png).convert("RGB"))
    im.save(buf, "AVIF", quality=QUALITY, speed=7, max_threads=1)  # the pool runs one panel per core
    return buf.getvalue(), slab_crop(im)


def cmd_pack(args):
    from concurrent.futures import ProcessPoolExecutor

    OUT.mkdir(exist_ok=True)
    total = 0
    with ProcessPoolExecutor(args.threads) as pool:
        for book, _, version, frames in books(args.books):
            pngs = [CACHE / book / f"{i}.png" for i in frames]
            if missing := [p.stem for p in pngs if not p.exists()]:
                sys.exit(f"{book}: run upscale first ({', '.join(missing)})")
            blobs = list(pool.map(encode, pngs))
            at, index = 0, {}
            for fid, (blob, crop) in zip(frames, blobs):
                index[fid] = [at, len(blob), *(crop or [])]
                at += len(blob)
            head = json.dumps({"atlas": version, "frames": index}, separators=(",", ":")).encode()
            data = struct.pack("<I", len(head)) + head + b"".join(b for b, _ in blobs)
            (OUT / f"{book}.bin").write_bytes(data)
            total += len(data)
            print(f"{book}: {len(frames)} panels, {len(data) // 1024} KB", flush=True)
    print(f"total {total / 1e6:.1f} MB")


def cmd_check(args):
    bad = []
    for book, _, version, frames in books(args.books):
        pack = OUT / f"{book}.bin"
        if not pack.exists():
            bad.append(f"{book}: no HD pack")
            continue
        data = pack.read_bytes()
        n = struct.unpack("<I", data[:4])[0]
        head = json.loads(data[4 : 4 + n])
        if head["atlas"] != version:
            bad.append(f"{book}: made from an older atlas")
        if set(head["frames"]) != set(frames):
            bad.append(f"{book}: frames differ from the book")
        if any(4 + n + o + size > len(data) for o, size, *_ in head["frames"].values()):
            bad.append(f"{book}: truncated")
    print("\n".join(bad) or "HD packs match every book")
    sys.exit(bool(bad))


def cmd_covers(args):
    """Library covers: each unit's books in reading order on one WebP strip (tools/build-gn-library.mjs)."""
    from concurrent.futures import ThreadPoolExecutor

    from PIL import Image, ImageOps

    shelves = json.loads((ROOT / "graphic-novels/_shared/library.json").read_text())
    dest = ROOT / "graphic-novels/_shared/covers"
    dest.mkdir(exist_ok=True)
    w, h = COVER
    jobs = []
    for unit in shelves["units"]:
        names = [b["slug"] for b in unit["books"]]
        strip = Image.new("RGB", (w * len(names), h))
        for i, name in enumerate(names):
            data = (OUT / f"{name}.bin").read_bytes()
            n = struct.unpack("<I", data[:4])[0]
            at, size, *_ = json.loads(data[4 : 4 + n])["frames"]["cover"]
            art = Image.open(io.BytesIO(data[4 + n + at : 4 + n + at + size])).convert("RGB")
            strip.paste(ImageOps.fit(art, COVER, Image.LANCZOS), (w * i, 0))
        jobs.append((strip, dest / f"unit-{unit['unit']}.webp", 80))
    classics = [c for unit in shelves["units"] for c in unit["classics"]]
    strip = Image.new("RGB", (320 * len(classics), 200))
    for i, c in enumerate(classics):
        art = Image.open(ROOT / c["art"].lstrip("/")).convert("RGB")
        strip.paste(ImageOps.fit(art, (320, 200), Image.LANCZOS), (320 * i, 0))
    jobs.append((strip, dest / "classics.webp", 78))
    with ThreadPoolExecutor(4) as pool:
        list(pool.map(lambda job: save_clean(*job), jobs))
    print(f"covers {sum(f.stat().st_size for f in dest.iterdir()) // 1024} KB")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    for name in ("upscale", "pack", "check", "covers"):
        p = sub.add_parser(name)
        p.add_argument("--books", type=lambda s: s.split(","))
        p.add_argument("--shard", default="0/1")
        p.add_argument("--threads", type=int, default=2)
    args = ap.parse_args()
    globals()[f"cmd_{args.cmd}"](args)


if __name__ == "__main__":
    main()
