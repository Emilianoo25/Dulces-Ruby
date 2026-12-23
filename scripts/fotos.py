"""Saca las fotos 3D (public/fotos/3d). Con la web andando (npm run dev -- --port 4330):  npm run fotos [tema ...]"""
import base64, io, sys, pathlib
from PIL import Image
from playwright.sync_api import sync_playwright
sal = pathlib.Path(__file__).parent.parent / 'public/fotos/3d'; TEMAS = [a for a in sys.argv[1:] if a != 'sin-donas'] or ['navidad', 'halloween', 'egresados', 'comunion', 'clasicas', 'saladas', 'mezcla']
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist']); g = b.new_page(); g.goto('http://localhost:4330/vidriera/')
    g.evaluate("import('/src/scripts/vidriera/fotos.js').then(m => { window.F = m })"); g.wait_for_function('window.F')
    guarda = lambda n, u: (sal / f'{n}.webp').write_bytes(base64.b64decode(u.split(',')[1]))
    if 'sin-donas' not in sys.argv:
        for i in g.evaluate('F.ids'): guarda(i, g.evaluate('i => F.dona(i)', i))
    for t in TEMAS:
        for f in (['brocheta'] if t == 'mezcla' else ['visor2', 'visor3', 'visor6', 'caja15']):
            u = g.evaluate('([f, t]) => F.envase(f, t)', [f, t]); guarda(f'{f}-{t}', u)
            if f != 'brocheta':
                im = Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))); im = im.crop(im.getchannel('A').point(lambda a: 255 if a > 90 else 0).getbbox()); im.save(sal / f'{f}-{t}.webp', quality=88); print(f, t, im.size)
    b.close()
