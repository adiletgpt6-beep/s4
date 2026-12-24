"""Cuts small font files out of the full ones: python3 scripts/fonts.py (needs fonttools and brotli).

A page in one language needs only its own letters. The files in public/fonts hold the letters, digits
and signs of the six languages, together about a third of the full ones; src/app/fonts.css tells the
browser which file has which letters, src/lib/fonts.json the same to layout.tsx, which calls for the
letters of the cover early. Everything rarer still comes from @fontsource.
After a change count VERSION on: guests keep the files for a year.
"""
import json
from pathlib import Path
from fontTools import subset
from fontTools.ttLib import TTFont

VERSION = 1
root = Path(__file__).parent.parent
source, out = root / "node_modules/@fontsource", root / "public/fonts"
out.mkdir(exist_ok=True)

LATIN = [chr(c) for c in (*range(65, 91), *range(97, 123))]
EUROPE = [chr(c) for c in range(0xC0, 0x100) if c not in (0xD7, 0xF7)]
TURKIC = list("ĞğİıŞşʻʼ")
CYRILLIC = [chr(c) for c in range(0x410, 0x450)] + list("ЁёІіҰұ")
STEPPE = list("ӘәҒғҚқҢңӨөҮүҺһ")
SIGNS = list(" !\"#%&'()*+,-./0123456789:;=?@№«»“”„‘’–—…·×•\u00a0\u202f")
# What browsers switch on by themselves, and the digits of equal width that the styles ask for.
LOOKS = "calt ccmp clig kern liga locl mark mkmk rlig tnum pnum lnum onum".split()

FAMILIES = {
    "script": ("Great Vibes", "great-vibes", 400, "block"),
    "serif": ("Cormorant Infant", "cormorant-infant", 500, "swap"),
    "sans": ("Manrope", "manrope", 500, "swap"),
}
PARTS = {
    "signs": ("latin", SIGNS),
    "latin": ("latin", LATIN + EUROPE),
    "turkic": ("latin-ext", TURKIC),
    "cyrillic": ("cyrillic", CYRILLIC),
    "steppe": ("cyrillic-ext", STEPPE),
}


def ranges(codes):
    spans = []
    for c in sorted(codes):
        if spans and c == spans[-1][1] + 1:
            spans[-1][1] = c
        else:
            spans.append([c, c])
    return ",".join(f"U+{a:X}" if a == b else f"U+{a:X}-{b:X}" for a, b in spans)


css, files = ["/* Made by scripts/fonts.py. */"], []
for short, (family, folder, weight, display) in FAMILIES.items():
    for part, (whole, letters) in PARTS.items():
        path = source / folder / "files" / f"{folder}-{whole}-{weight}-normal.woff2"
        if not path.exists():
            continue
        options = subset.Options()
        options.flavor = "woff2"
        options.layout_features = LOOKS
        options.hinting = False
        options.notdef_outline = True
        options.name_IDs = [0, 1, 2, 13, 14]
        font = subset.load_font(str(path), options)
        wanted = {ord(c) for c in letters} & set(font.getBestCmap())
        if not wanted:
            continue
        cutter = subset.Subsetter(options)
        cutter.populate(unicodes=wanted)
        cutter.subset(font)
        file = out / f"{short}-{part}.woff2"
        subset.save_font(font, str(file), options)
        has = set(TTFont(file).getBestCmap()) & wanted
        css.append(
            f"""@font-face {{
  font-family: "{family}";
  font-weight: {weight};
  font-display: {display};
  src: url(/fonts/{file.name}?{VERSION}) format("woff2");
  unicode-range: {ranges(has)};
}}"""
        )
        files.append({"family": short, "file": f"/fonts/{file.name}?{VERSION}", "letters": "".join(map(chr, sorted(has)))})
        print(f"{file.name:24}{file.stat().st_size / 1024:6.1f} KB of {path.stat().st_size / 1024:5.1f}, {len(has)} letters")
(root / "src/app/fonts.css").write_text("\n".join(css) + "\n")
(root / "src/lib/fonts.json").write_text(json.dumps(files, ensure_ascii=False, indent=1) + "\n")
