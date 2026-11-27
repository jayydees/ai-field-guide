"""Build dist/AI-Field-Guide.html: one self-contained file (CSV data + fonts inlined, no network needed)."""
import base64, csv, json, re, pathlib, urllib.request

ROOT = pathlib.Path(__file__).parent
CSV = ROOT / "data" / "ai_agentic_ai_100_animation_concepts_REWORKED.csv"
FONT_CACHE = ROOT / "data" / "fonts.css"
FONT_URL = "https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;700&family=Roboto+Mono:wght@400;500&display=swap"

def fonts_css():
    """Latin-subset Roboto with woff2 files inlined as base64. Fetched once, then cached."""
    if FONT_CACHE.exists():
        return FONT_CACHE.read_text(encoding="utf-8")
    ua = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124 Safari/537.36"}
    css = urllib.request.urlopen(urllib.request.Request(FONT_URL, headers=ua)).read().decode()
    blocks = re.findall(r"/\* latin \*/\s*(@font-face\s*{[^}]+})", css)
    out = []
    for b in blocks:
        url = re.search(r"url\((https://[^)]+\.woff2)\)", b).group(1)
        data = base64.b64encode(urllib.request.urlopen(url).read()).decode()
        out.append(b.replace(url, "data:font/woff2;base64," + data))
    result = "\n".join(out)
    FONT_CACHE.write_text(result, encoding="utf-8")
    return result

terms = []
with open(CSV, encoding="utf-8-sig", newline="") as f:
    for row in csv.DictReader(f):
        idea = row["Animation idea"].strip()
        m = re.search(r"\[([^\]]+)\]\s*$", idea)
        terms.append({
            "id": int(row["Sr No"]),
            "name": row["Term Name"].strip(),
            "def": row["Definition"].strip(),
            "concept": idea[: m.start()].strip() if m else idea,
            "tech": m.group(1) if m else "",
            "year": int(row["Year of Relevance"]),
        })

assert len(terms) == 100, len(terms)
html = (ROOT / "src" / "template.html").read_text(encoding="utf-8")
html = html.replace("/*__FONTS__*/", fonts_css())
# The shared file carries only what the page shows: name and definition (concept/tech/year stay in the CSV).
public_terms = [{"id": t["id"], "name": t["name"], "def": t["def"]} for t in terms]
html = html.replace("/*__TERMS__*/[]", json.dumps(public_terms, ensure_ascii=False))
html = html.replace("/*__CONTENT__*/", (ROOT / "src" / "content.js").read_text(encoding="utf-8"))

# Author photo: data/author.jpg (or .png), cropped square and shrunk so the file stays small.
photo = next((p for p in [ROOT / "data" / f"author.{e}" for e in ("jpg", "jpeg", "png", "webp")] if p.exists()), None)
avatar = ""
if photo:
    import io
    from PIL import Image
    im = Image.open(photo).convert("RGB")
    side = min(im.size)
    im = im.crop(((im.width - side) // 2, 0, (im.width + side) // 2, side)).resize((192, 192), Image.LANCZOS)
    buf = io.BytesIO(); im.save(buf, "JPEG", quality=84)
    avatar = "data:image/jpeg;base64," + base64.b64encode(buf.getvalue()).decode()
html = html.replace("/*__AVATAR__*/", avatar)
print("author photo:", photo.name if photo else "none (showing JD monogram)")

# Card animations: GSAP + Material Symbols paths + the scene engine, all inlined.
gsap_js = (ROOT / "vendor" / "gsap.min.js").read_text(encoding="utf-8")
icons_js = (ROOT / "data" / "icons.json").read_text(encoding="utf-8")
scenes_js = "\n".join((ROOT / "src" / "scenes" / f"{g}.js").read_text(encoding="utf-8") for g in "abc")
TEXT_JS = chr(10).join(f.read_text(encoding="utf-8") for f in [ROOT / "src" / "paths.js"] + [ROOT / "src" / "scenes" / f"{g}.text.js" for g in "abc"] if f.exists())
viz_js = ((ROOT / "src" / "viz.js").read_text(encoding="utf-8").replace("/*__SCENES__*/", scenes_js)
          .replace("/*__TEXT__*/", TEXT_JS))
def inline_viz(page):
    return (page.replace("/*__GSAP__*/", gsap_js).replace("/*__ICONS__*/{}", icons_js)
                .replace("/*__VIZ__*/", viz_js).replace("/*__FONTS__*/", fonts_css())
                .replace("/*__TERMS__*/[]", json.dumps(terms, ensure_ascii=False)))
html = inline_viz(html)
review = inline_viz((ROOT / "src" / "review.html").read_text(encoding="utf-8"))
import os
(ROOT / "dist" / os.environ.get("REVIEW_OUT", "review.html")).write_text(review, encoding="utf-8")
if os.environ.get("REVIEW_OUT"): print(f"built dist/{os.environ['REVIEW_OUT']} only"); raise SystemExit(0)

allowed = r"https?://(www\.)?(w3\.org|linkedin\.com|gsap\.com|greensock\.com)[^\"'\s]*"
leftover = re.findall(r"https?://[^\"'\s)]+", re.sub(allowed, "", html))
assert not leftover, f"external URL left in output: {leftover[:3]}"
out = ROOT / "dist" / "AI-Field-Guide-v3.1.html"
out.write_text(html, encoding="utf-8")
print(f"built {out} ({len(terms)} terms, {out.stat().st_size // 1024} KB)")
