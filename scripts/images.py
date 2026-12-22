"""Makes the light versions of the pictures: python3 scripts/images.py (needs Pillow with AVIF).

public/<name>.webp is the original. From it come public/<name>.avif (same size, about half the
weight) and public/lean/<name>.avif|webp (60% size) for weak phones and slow networks.
"""
from pathlib import Path
from PIL import Image

public = Path(__file__).parent.parent / "public"
names = "route garden villa-land dinner-land night-land eve-hills eve-front eve-left rose sunset villa dinner night road".split()
(public / "lean").mkdir(exist_ok=True)
for name in names + ["seal-glow"]:
    full = Image.open(public / f"{name}.webp")
    small = full.resize([round(n * 0.6) for n in full.size], Image.LANCZOS)
    glow = name == "seal-glow"
    small.save(public / "lean" / f"{name}.webp", quality=45 if glow else 74, alpha_quality=60 if glow else 100, method=6)
    if not glow:
        full.save(public / f"{name}.avif", quality=62, speed=4)
        small.save(public / "lean" / f"{name}.avif", quality=58, speed=4)
