# One Point, Two Addresses

An interactive study map for MAT 412, complex analysis: Test 1, Test 2 and the final.

Live site: https://complexanalysis.pages.dev/

## How it deploys

Push to `main`. The workflow in `.github/workflows/deploy.yml` then:

1. copies the site onto the `gh-pages` branch (GitHub Pages serves it), and
2. uploads it to Cloudflare Pages (complexanalysis.pages.dev) with wrangler, once the
   repository secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` are set.

## Run it locally

It is a static site with no build step. Serve the folder and open it:

```bash
python3 -m http.server 8000
```

Then visit http://localhost:8000/.

## Layout

- `index.html`, `css/`, `js/`: the site. Stations live in `js/stations/`, data in `js/data/`.
- `vendor/`: KaTeX and three.js, checked in so the site needs no CDN.
- `dist/`: the printable study guides, linked from the site.
- `tools/`: scripts that build the guides and check the math (`node tools/check-math.mjs`).
  They are not deployed. `node tools/check-gpu.mjs` checks the GPU expression compiler against the CPU maths
  (`--browser` also draws every function on WebGPU and WebGL2 in headless Chromium; add `--readback` where WebGPU
  cannot present to a canvas).
- Rich graphics (the header's Picture and sound button) draw on the GPU: `js/gpu/`. To see a fallback on any machine,
  add `?gpu=webgl2` or `?gpu=none` to the address.
