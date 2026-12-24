# Product renders

The product images in `public/images/products/` and `public/images/hero.webp` are **placeholder 3D renders**, built with three.js in a headless browser. Replace them with real product photos when you have them, through admin → Products → Edit → Image.

- `jewelry.js`: the scene. It contains the materials (lava stone, tiger eye, wood, onyx, leather, rope, steel) and a builder for each product. `?p=<slug>` renders one product; `?p=hero` renders the flat-lay hero.
- `run.js`: takes screenshots with Playwright. Example:
  `PAGE=jewelry.html node run.js out lava-bracelet:1000:1000 hero:1600:900`
  (serve this folder first, for example with `python3 -m http.server 8765`, and install `three@0.160` here).
- `convert.js`: converts the output to WebP with sharp.
