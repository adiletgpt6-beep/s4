"""Makes the light versions of the pictures (needs Pillow with AVIF).

  python3 scripts/images.py                      the painted scenes
  python3 scripts/images.py seal.png story.png   the first pictures of the two films (see media.sh)

public/<name>.webp is the original of a painted scene. From it come public/<name>.avif (same size,
about half the weight) and public/lean/<name>.avif|webp (60% size) for weak phones and slow networks.
"""
import base64
import io
import re
import sys
from pathlib import Path
from PIL import Image, ImageFilter

public = Path(__file__).parent.parent / "public"
(public / "lean").mkdir(exist_ok=True)


def save(picture: Image.Image, path: str, avif: int, webp: int | None = None):
    picture.save(public / f"{path}.avif", quality=avif, speed=3)
    if webp:
        picture.save(public / f"{path}.webp", quality=webp, method=6)


if len(sys.argv) == 3:
    seal, story = (Image.open(name).convert("RGB") for name in sys.argv[1:])
    save(seal.resize((1080, 1920), Image.LANCZOS), "seal", 52, 74)
    save(seal.resize((540, 960), Image.LANCZOS), "lean/seal", 50, 74)
    save(story.resize((540, 960), Image.LANCZOS), "film/story", 42, 60)
    # The envelope from afar stands in the styles themselves.
    far = io.BytesIO()
    seal.filter(ImageFilter.GaussianBlur(9)).resize((72, 128), Image.LANCZOS).save(far, "WEBP", quality=40, method=6)
    styles = public.parent / "src/app/pictures.css"
    data = "webp;base64," + base64.b64encode(far.getvalue()).decode()
    styles.write_text(re.sub(r"webp;base64,[^)]*", lambda _: data, styles.read_text()))
else:
    names = "route garden villa-land dinner-land night-land eve-hills eve-front eve-left rose sunset villa dinner night road"
    for name in names.split():
        full = Image.open(public / f"{name}.webp")
        small = full.resize([round(n * 0.6) for n in full.size], Image.LANCZOS)
        save(full, name, 62)
        save(small, f"lean/{name}", 58, 74)
