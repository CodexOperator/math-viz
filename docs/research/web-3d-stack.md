# Web 3D and GPU stack, late 2026

Research note, written 2026-12-06. Use case: one zoomable map with tens of thousands of labelled nodes and semantic zoom, GPU particles, volumetric or fluid looks, and an AR mode, on a static site with no build step, no CDN, and libraries checked into `vendor/`. Versions and licences below were read from the npm registry on the day of writing unless marked otherwise.

## What the repo has now

- `vendor/three/three.module.min.js` is **three.js r160** (December 2023), 671 KB, plus `OrbitControls.js`. Only `js/core/three-view.js` imports it, using `WebGLRenderer`, basic, Lambert and line materials, sprites and points. No custom shaders go through three.
- `js/gpu/` (about 77 KB) is the site's own renderer for the fluid view and domain colouring, with hand-written WebGPU and WebGL2 back ends and a `?gpu=` switch. It does not use three.
- The mind map is SVG (`js/mindmap/`, about 1,550 lines) with its own viewport. KaTeX is 0.16.11.

## Platform support

**WebGPU** (caniuse, read 2026-12-06): Chrome and Edge since 113; Chrome for Android (Android 12+, since 121); Samsung Internet 24+; Safari 26 on macOS, iOS, iPadOS and visionOS (caniuse marks desktop Safari "partial"); Firefox on Windows since 141 and on Apple-silicon Macs since 145/147. Firefox on Linux and Android is still off by default (the gpuweb status page, edited May 2026, says Mozilla "expects" both in 2026). Global coverage is about 88%. Compute shaders are part of core WebGPU, so they exist wherever WebGPU does; limits vary by device, so request limits explicitly. A WebGL2 path is still needed for roughly one user in eight, which the site already has.

**WebXR** (caniuse; Apple forums; WebKit bugs): Chromium desktop and Android, Samsung Internet and the Quest browser support it; `immersive-ar` works on Android Chrome with ARCore and on Quest passthrough. Firefox has it disabled. Safari on iOS and iPadOS has no WebXR. Safari on visionOS supports `immersive-vr` only; Apple engineers say `immersive-ar` is unsupported, and a January 2026 WebKit bug reports that `isSessionSupported('immersive-ar')` wrongly returns true there, so feature detection alone is unreliable. Global coverage is about 78%, and none of it is an iPhone.

**AR on iPhone** therefore means AR Quick Look: a link to a `.usdz` file opens the system viewer. It shows a static or pre-animated model, runs none of your JavaScript, and cannot be interactive. `<model-viewer>` 4.4 (Apache-2.0) wraps the three paths (WebXR, Android Scene Viewer, Quick Look) behind one element and can generate USDZ on the fly; its bundle size was not measured here.

## Libraries

| Library | Version, licence | Size and form | Maturity | Fit here |
|---|---|---|---|---|
| **three.js** | r187 (30 Oct 2026), MIT | ES modules. `three.module.js` + `three.core.js` for WebGL (about 195 KB compressed together when minified); add `three.webgpu.js` and `three.tsl.js` for WebGPU (about 215 KB more) | Very high; monthly-ish releases with breaking changes | **Best fit.** Already vendored, works as plain modules |
| **Babylon.js** | 9.38, Apache-2.0 | Large; UMD bundle or many ES modules | Very high; strongest WebGPU and WebXR feature set (9.x added WebGPU XR, anchors, splat LOD) | Capable but heavy to vendor; no reason to switch |
| **PlayCanvas engine** | 2.24, MIT | Single ESM file available | High; WebGPU with WebGL2 fallback, compute-based Gaussian splat renderer since 2.19 | Good engine, game-oriented; switching cost with no gain |
| **OGL / twgl / regl** | OGL 1.0.11 (Unlicense); twgl 7.0.5 (MIT); regl 2.1.1 (MIT) | Tiny (tens of KB) | Stable; WebGL only; regl is effectively frozen | Useful only if three were dropped; the site's own `js/gpu/` already fills this role |
| **deck.gl / luma.gl** | 9.4, MIT | Large; standalone script bundle exists | High on WebGL2. The docs say WebGPU is "a work in progress and is not production ready", ported layer by layer | Geospatial bias; overkill |
| **React Three Fiber / Threlte** | R3F 9.8 (MIT); Threlte 8.7 (MIT) | Need React or Svelte and a compiler | High | **Poor fit:** each brings a framework and a build step |
| **sigma.js** | 4.0.6, MIT | Medium; needs `graphology` | High. v4 is WebGL2 and draws labels on the GPU with signed distance fields | Best 2D graph renderer if the map layer were bought rather than built; 2D only |
| **cosmos.gl** | 3.6, MIT (OpenJS) | Medium; now built on luma.gl | Good. GPU force layout and rendering for hundreds of thousands of points; has had mobile float-texture problems | For force-directed layouts at scale; this map has an authored layout, so not needed |
| **3d-force-graph** | 1.80, MIT | Bundles three and d3-force-3d or ngraph | Mature; one object per node, comfortable to a few thousand nodes | Fast demo of a 3D graph; not for tens of thousands with labels |
| **AntV G6** | 5.1, MIT | Large | High; Canvas, SVG and WebGL renderers, 3D as an extension, WebGPU only for some layouts | Framework-sized; no |
| **ngraph** | ngraph.graph 20.1, BSD-3 | Tiny | Stable | Good layout and graph-data helper if one is needed, independent of rendering |
| **Graphistry** | Commercial, server-side GPU | n/a | n/a | Not applicable to a static site |

### Text at scale

- **HTML/KaTeX overlay** (CSS-transformed elements over the canvas): exact typography, selectable, accessible, and KaTeX works unchanged. Cost is DOM: keep it to the few dozen labels the label budget allows. Three's `CSS2DRenderer` does the projection.
- **KaTeX to texture**: render KaTeX once to SVG or canvas, upload to a texture atlas, draw as instanced quads. Good for mid-zoom formulas in the hundreds; blurry when magnified, so swap to HTML when a node gets large.
- **SDF/MSDF glyph atlases**: one draw call for tens of thousands of plain-text titles. `troika-three-text` 0.54 (MIT) generates SDFs at run time from a font file and is the easiest path on `WebGLRenderer`; as of January 2026 it did not work with `WebGPURenderer`/TSL (a Codrops article states this; no later confirmation of a fix was found). `three-msdf-text-utils` offers a node material for WebGPU but needs a pre-baked atlas. `three-mesh-ui` 6.5 is for VR panels, not for maps.
- No library renders full LaTeX layout on the GPU. For AR, formulas must be pre-rendered textures.

### Emerging pieces

- **TSL and WebGPURenderer.** Three's WebGPU renderer lives in a separate build (`three/webgpu`), falls back to a WebGL2 back end by itself, and takes materials written in TSL, which compile to WGSL or GLSL. r184 to r187 added compute improvements, `compileComputeAsync`, MSAA for WebXR on WebGPU, and much cache and disposal work. Three's own guidance still describes `WebGLRenderer` as the default and most compatible, and recommends `WebGPURenderer` when TSL or compute is needed. Third-party articles call it production-ready; the churn in the migration guide (many TSL renames, async API deprecations in r181, premultiplied-alpha rework in r185) says "usable, still moving". The manual page itself could not be opened.
- **Gaussian splatting.** Spark 2.4 (MIT, from World Labs) renders splats inside a three scene; a news item reports that three r186 added a native splat renderer, which could not be confirmed in the release notes read. Splats are for captured scenes. They are not relevant to an abstract map, though a splat-like additive point cloud is a cheap "nebula" look for far zoom and needs no library.
- **Volumetric and fluid looks.** These are ray-marched or particle shaders. The site's `js/gpu/` layer already does this, and WebGPU compute makes million-particle advection practical. No library is needed.

## What upgrading three from r160 to r187 would buy and cost

**Buys:** `WebGPURenderer` with TSL and compute behind one scene graph; `BatchedMesh` and better instancing; WebXR fixes; reversed depth; 27 releases of bug fixes.

**Costs:** the single file becomes two (`three.module.js` imports `three.core.js`), and the npm package ships them unminified (659 KB and 1.47 MB raw), so vendoring means minifying once by hand or accepting larger files. Breaking changes that touch a plain `WebGLRenderer` user: WebGL1 removed (r163), `stencil` context off by default (r163), `Clock` deprecated for `Timer` (r183), `Controls.connect()` needs an element (r175), ambient and hemisphere lights now add specular to standard materials (r188, not Lambert). The site's materials are basic, Lambert and line, so the visual risk is low, but every 3D station must be rechecked in both themes. The guide recommends stepping ten revisions at a time.

## Recommendation

1. **Stay on three.js; do not adopt a framework or a graph engine.** Everything else either needs a build step, duplicates `js/gpu/`, or is sized for a different problem.
2. **Upgrade three to the current release once, as its own change,** keeping `WebGLRenderer`. Vendor `three.core` and `three.module` (minified once, recorded in `vendor/three/README`), and re-run the browser checks.
3. **Keep the fluid and domain-colouring renderer hand-written.** It is small, tested against the CPU maths, and already has both back ends.
4. **Do not move the 3D stations to `WebGPURenderer` yet.** Revisit when a feature needs compute inside a three scene, or when Firefox ships WebGPU on Linux and Android.
5. **AR:** one `immersive-ar` mode on Android and Quest through three's WebXR support, and on iPhone a "View in your room" link to a pre-built USDZ of the same object. Limit AR to spatial objects (Riemann sphere, two-planes volume). Never gate content on it.

### Staged plan for the unified map

- **Stage 0 (now): SVG/HTML.** Keep the SVG map. Add the semantic-zoom model: each node declares representations (dot, title, title plus formula, card) and an importance score; the viewport picks a representation from on-screen size and a label budget. This is the contract every later stage renders.
- **Stage 1: instanced far-zoom layer.** A canvas under the SVG draws all nodes as instanced discs and all edges as instanced segments in one or two draw calls (plain WebGL2 through `js/gpu/` or three `InstancedMesh`). Tens of thousands of nodes is easy at this level. The SVG/HTML layer draws only the 30 to 50 nodes that earn a label, positioned by the same view transform. Titles beyond that budget, if wanted, come from an SDF atlas.
- **Stage 2: WebGPU option.** The same layer with a compute pass for animated layout transitions and particles along edges, with WebGL2 fallback.
- **Stage 3: optional 3D projections.** The same node positions drawn through a perspective camera, with depth meaning something (zoom level or prerequisite depth). Labels through `CSS2DRenderer`. Off by default.
- **Stage 4: AR** for single objects, as above.

Use a floating origin from Stage 1: store each node's transform relative to its parent and render in the frame of the focused node. Recursive zoom multiplies scales, and 32-bit floats fail after roughly 1e-6 of relative scale.

### A Mandelbrot-shaped recursive layout

The hyperbolic components of the Mandelbrot set form a tree: every component carries a child at each rational internal angle p/q. That gives a layout in which position encodes a meaningful address.

**Root (main cardioid).** Boundary point at internal angle θ:

```
c(θ) = e^{iθ}/2 − e^{2iθ}/4,   θ ∈ [0, 2π)
```

The cusp is at θ = 0 (c = 1/4). The outward unit normal there is

```
n(θ) = (e^{iθ} − e^{2iθ}) / (2 sin(θ/2))
```

**Child of the cardioid at p/q** (p, q coprime, q ≥ 2): put θ = 2πp/q. The bulb is tangent at `t = c(θ)`. Model it as a disc with

```
r ≈ sin(πp/q) / q²          centre = t + r · n(θ)
```

Checks: p/q = 1/2 gives t = −3/4, r = 1/4, centre −1, which is exact. p/q = 1/3 gives centre −0.125 + 0.746i and r = 0.096; the true centre is −0.1226 + 0.7449i. The radius formula is a standard approximation, exact only for 1/2; published sources confirm only that bulb size falls like 1/q².

**Child of a disc** with centre a, radius R, whose own root point (where it touches its parent) lies in direction −u from a (u is the unit vector from its tangent point to its centre). For the child at internal angle p/q:

```
dir     = −u · e^{2πi p/q}
r_child ≈ R · sin(πp/q) / q²      (or simply R / q²)
t_child = a + R · dir
centre  = a + (R + r_child) · dir
u_child = dir
```

Check: the period-2 disc (a = −1, R = 1/4, u = −1) with p/q = 1/2 gives t = −1.25, the true root of the period-4 bulb, and r = 0.0625 against a true value near 0.061. Recurse with (centre, r_child, u_child).

**Assigning a hierarchy.** Sort a node's children by importance and hand out fractions in order of increasing denominator: 1/2, then 1/3 and 2/3, then 1/4 and 3/4, then 1/5 to 4/5, and so on (there are φ(q) slots per denominator). Size then falls as 1/q², so important children are big and near the "west" of the parent, and siblings never collide, because the real bulbs do not. Leave a 5 to 10% gap (scale radii by 0.9) to absorb the approximation. Use complex-conjugate pairs (p/q and (q−p)/q) for paired ideas. A node's address is its list of fractions; the product of the denominators is the period of the corresponding true component, which can be shown as a curiosity.

**Engineering notes.** Each level shrinks by at least 4, so depth 10 is a factor of a million: hence the floating origin. Children at large q are tiny; cap q (say q ≤ 7, 17 slots) and overflow into a "more" node. The cusp region near θ = 0 is empty in the real set; keep it empty and use it for the node's own label. Antennae and decoration can be drawn by the shader from the true set behind the layout, since the discs approximate real components.

## Sources

- npm registry (versions, licences, dates): https://registry.npmjs.org/three ; jsDelivr file listing: https://cdn.jsdelivr.net/npm/three@0.187.0/build/
- three.js releases: https://github.com/mrdoob/three.js/releases ; migration guide: https://github.com/mrdoob/three.js/wiki/Migration-Guide ; LLM guidance: https://threejs.org/docs/llms.txt
- WebGPU: https://caniuse.com/webgpu ; https://web.dev/blog/webgpu-supported-major-browsers ; https://github.com/gpuweb/gpuweb/wiki/Implementation-Status
- WebXR: https://caniuse.com/webxr ; https://developer.apple.com/forums/thread/756850 ; https://bugs.webkit.org/show_bug.cgi?id=305459 ; https://bugs.webkit.org/show_bug.cgi?id=309550
- model-viewer AR: https://modelviewer.dev/examples/augmentedreality
- Babylon.js 9: https://blogs.windows.com/blog/2026/03/26/announcing-babylon-js-9-0/ ; PlayCanvas: https://playcanvas.com/products/engine
- deck.gl WebGPU status: https://deck.gl/docs/developer-guide/webgpu
- sigma.js v4: https://v4.sigmajs.org/ ; cosmos.gl: https://github.com/cosmosgl/graph ; 3d-force-graph: https://github.com/vasturiano/3d-force-graph ; G6 renderers: https://g6.antv.antgroup.com/en/manual/further-reading/renderer
- troika and WebGPU: https://discourse.threejs.org/t/troika-three-text-and-webgpu/55737 ; https://tympanus.net/codrops/2026/01/28/webgpu-gommage-effect-dissolving-msdf-text-into-dust-and-petals-with-three-js-tsl/
- Spark: https://github.com/sparkjsdev/spark
- Mandelbrot set structure: https://en.wikipedia.org/wiki/Mandelbrot_set

## Not verified

- The three.js manual page on `WebGPURenderer` returned 404 to the fetcher; its status is taken from search excerpts and `llms.txt`.
- Whether r186 ships a native Gaussian splat renderer (one news headline only). r188 appears in the migration guide but is not on npm.
- The compressed three.js sizes are jsDelivr's on-the-fly minified transfers, not files in the package.
- Bundle sizes for Babylon.js, PlayCanvas, deck.gl, sigma, model-viewer were not measured.
- Whether troika-three-text 0.54 works with `WebGPURenderer`.
- Firefox WebGPU on Intel Macs (sources conflict) and the exact Safari version for the switch-haptics behaviour.
- The bulb radius formula sin(πp/q)/q² is from memory and from the two numeric checks above, not from a cited source.
