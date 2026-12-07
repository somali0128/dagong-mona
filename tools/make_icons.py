"""Render Mona's head from the rig into icon.png / tray.png / icon.ico."""
import asyncio, pathlib, io
from playwright.async_api import async_playwright
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
ASSETS = ROOT / "assets"
BUILD = ROOT / "build"

HTML = """<!DOCTYPE html><html><body style="margin:0;background:transparent">
<div id="w" style="width:512px;height:512px"></div>
<script>window.QQ_SKIN = 'mona';</script>
<script src="%s"></script>
<script>
  document.getElementById('w').innerHTML = QQRig.build();
  const svg = document.getElementById('rig');
  // keep only the head (plus back hair) and frame it
  ['tail','torso','keyboard','mouseWrap','armL','armR','ahoge'].forEach(id => { const e = document.getElementById(id); if (e) e.remove(); });
  svg.setAttribute('viewBox', '114 -18 172 172');
  svg.style.width = '512px'; svg.style.height = '512px';
</script></body></html>"""


async def main():
    tmp = ROOT / "tools" / "_icon.html"
    tmp.write_text(HTML % (ROOT / "src/pet/cat/rig.js").as_uri(), encoding="utf8")
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
        pg = await b.new_page(viewport={"width": 512, "height": 512})
        await pg.goto(tmp.as_uri())
        png = await pg.screenshot(omit_background=True)
        await b.close()
    tmp.unlink()
    im = Image.open(io.BytesIO(png)).convert("RGBA")
    ASSETS.mkdir(exist_ok=True); BUILD.mkdir(exist_ok=True)
    im.save(ASSETS / "icon.png")
    im.resize((16, 16), Image.LANCZOS).save(ASSETS / "tray.png")
    im.resize((32, 32), Image.LANCZOS).save(ASSETS / "tray@2x.png")
    im.resize((256, 256), Image.LANCZOS).save(BUILD / "icon.png")
    im.save(BUILD / "icon.ico", sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)])
    print("icons written")

asyncio.run(main())
