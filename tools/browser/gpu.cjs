// Does headless Chromium here give a WebGPU adapter and WebGL2? Tries a few flag sets.
const { chromium } = require('playwright');
(async () => {
  const sets = {
    plain: [],
    unsafe: ['--enable-unsafe-webgpu'],
    swiftshader: ['--enable-unsafe-webgpu', '--use-angle=swiftshader', '--use-webgpu-adapter=swiftshader'],
    vulkan: ['--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-vulkan=swiftshader', '--use-webgpu-adapter=swiftshader'],
  };
  for (const [name, args] of Object.entries(sets)) {
    const b = await chromium.launch({ args });
    const p = await b.newPage();
    await p.goto('http://localhost:8123/404.html');
    const r = await p.evaluate(async () => {
      const out = { gpu: !!navigator.gpu };
      try { const a = navigator.gpu && await navigator.gpu.requestAdapter(); out.adapter = !!a; if (a) { const d = await a.requestDevice(); out.device = !!d; out.info = a.info ? `${a.info.vendor}/${a.info.architecture}` : ''; } } catch (e) { out.err = String(e); }
      const c = document.createElement('canvas'); out.webgl2 = !!c.getContext('webgl2');
      return out;
    });
    console.log(name, JSON.stringify(r));
    await b.close();
  }
})();
