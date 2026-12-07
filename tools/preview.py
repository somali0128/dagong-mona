"""Render the pet window in headless Chrome and save state screenshots."""
import asyncio, sys, pathlib
from playwright.async_api import async_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "/home/claude/preview")
OUT.mkdir(parents=True, exist_ok=True)

STATES = [
    ("idle", "", 300),
    ("type_left", "QQPet.input({t:'kd',code:31}); QQPet.input({t:'kd',code:17});", 90),
    ("type_right", "QQPet.input({t:'kd',code:37}); QQPet.input({t:'kd',code:28});", 90),
    ("mouse", "for(let i=0;i<5;i++) QQPet.input({t:'mm',nx:0.2,ny:0.3,dx:-300,dy:-150});", 600),
    ("mouse_click", "QQPet.input({t:'mm',nx:0.8,ny:0.8,dx:-200,dy:-100}); QQPet.input({t:'md',button:1});", 400),
    ("mirror", "QQPet.applySettings({mirror:true}); QQPet.input({t:'kd',code:35});", 120),
    ("privacy", "QQPet.applySettings({mirror:false, privacyMode:true}); QQPet.input({t:'kd',code:32});", 60),
]

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
        pg = await b.new_page(viewport={"width": 300, "height": 270}, device_scale_factor=2)
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
        await pg.goto((ROOT / "src/pet/index.html").as_uri())
        await pg.evaluate("document.body.style.background='#8a5a3c'")
        for name, js, wait in STATES:
            if js:
                await pg.evaluate(js)
            await pg.wait_for_timeout(wait)
            await pg.screenshot(path=str(OUT / f"{name}.png"))
        print("errors:", errs)
        await b.close()

asyncio.run(main())
