// js/cosmos/style.js — the styles of "Inside the Map". One string, added by the station and removed when it leaves.
export const CSS = `
.cz-root{display:grid;gap:.75rem;min-width:0}
.cz-stage{position:relative;width:100%;height:clamp(26rem,78svh,58rem);border:1px solid var(--border-strong);border-radius:var(--radius);overflow:hidden;background:#060912;color:var(--text);touch-action:none;user-select:none;-webkit-user-select:none;outline-offset:2px;isolation:isolate}
.cz-stage[data-stage="light"]{background:#f3f0e8}
.cz-stage:fullscreen{width:100vw;height:100vh;border:0;border-radius:0}
.cz-stage.cz-fill{position:fixed;inset:0;width:100vw;height:100dvh;z-index:1000;border:0;border-radius:0}
@media (max-width:640px){.cz-stage{height:clamp(26rem,74svh,44rem)}}
.cz-canvas{position:absolute;inset:0;width:100%;height:100%;display:block;cursor:grab}
.cz-stage.is-drag .cz-canvas{cursor:grabbing}
.cz-veil{position:absolute;inset:0;background:#05070e;opacity:0;pointer-events:none;transition:opacity .4s ease;z-index:1}
.cz-labels{position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:2}
.cz-label{position:absolute;left:0;top:0;max-width:13rem;font:600 .78rem/1.2 var(--font);text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#eef2fb;text-shadow:0 0 3px #060912,0 0 6px #060912,0 1px 1px #060912;will-change:transform,opacity}
.cz-stage[data-stage="light"] .cz-label{color:#1a2230;text-shadow:0 0 3px #f3f0e8,0 0 6px #f3f0e8,0 1px 1px #f3f0e8}
.cz-label.is-body{font-weight:700;letter-spacing:.02em;font-size:.82rem}
.cz-label.is-leaf{font-weight:500}
.cz-label.is-hot{outline:1.5px solid currentColor;outline-offset:2px;border-radius:4px;padding:0 .2rem}
.cz-label .cz-ltex{display:block;font-size:.9em;font-weight:400;margin-top:.1rem;overflow:hidden;text-overflow:ellipsis}
.cz-label .cz-ltex .katex{font-size:1em}
.cz-ui{position:absolute;z-index:3}
.cz-top{left:.5rem;right:.5rem;top:.5rem;display:flex;gap:.4rem;align-items:flex-start;justify-content:space-between;pointer-events:none;flex-wrap:wrap-reverse}
.cz-top>*{pointer-events:auto}
.cz-crumbs{display:flex;flex-wrap:wrap;align-items:center;gap:0 .15rem;min-width:0;max-width:100%;margin:0;padding:0 .4rem;border-radius:var(--radius-sm);background:color-mix(in srgb,var(--surface) 82%,transparent);border:1px solid var(--border);font:500 .82rem/1.2 var(--font)}
.cz-crumbs button{min-height:var(--tap);padding:0 .35rem;border:0;background:none;color:var(--text);font:inherit;cursor:pointer;border-radius:4px;max-width:11rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cz-crumbs button:hover{text-decoration:underline}
.cz-crumbs .cz-sep{color:var(--text-muted)}
.cz-crumbs .cz-look{color:var(--text-muted);font-style:italic}
.cz-bar{display:flex;gap:.35rem;flex-wrap:wrap;justify-content:flex-end;margin-left:auto}
.cz-btn{min-height:var(--tap);min-width:var(--tap);padding:0 .75rem;border:1px solid var(--border-strong);border-radius:999px;background:color-mix(in srgb,var(--surface) 88%,transparent);color:var(--text);font:600 .85rem/1 var(--font);cursor:pointer;white-space:nowrap}
.cz-btn:hover{background:var(--surface)}
.cz-btn[aria-pressed="true"]{border-color:var(--accent);box-shadow:inset 0 0 0 1px var(--accent);background:color-mix(in srgb,var(--accent) 18%,var(--surface))}
.cz-btn[disabled]{opacity:.55;cursor:not-allowed}
.cz-btn.is-primary{background:var(--accent);color:var(--on-accent);border-color:var(--accent)}
.cz-start{left:0;right:0;top:0;bottom:0;display:grid;place-content:center;justify-items:center;gap:.8rem;padding:1rem;text-align:center;background:radial-gradient(closest-side,color-mix(in srgb,var(--bg) 70%,transparent),transparent)}
.cz-start p{margin:0;max-width:30rem;color:var(--text);text-shadow:0 0 6px var(--bg)}
.cz-start .cz-btn{font-size:1rem;padding:0 1.4rem}
.cz-panel{right:.5rem;top:3.6rem;bottom:.5rem;width:min(21rem,calc(100% - 1rem));overflow:auto;padding:.7rem .8rem;border:1px solid var(--border);border-radius:var(--radius);background:color-mix(in srgb,var(--surface) 93%,transparent);box-shadow:var(--shadow);display:grid;gap:.7rem;align-content:start;user-select:text;-webkit-user-select:text;touch-action:pan-y;overscroll-behavior:contain}
.cz-panel[hidden],.cz-card[hidden],.cz-sheet[hidden],.cz-stopbar[hidden],.cz-axes[hidden],.cz-start[hidden]{display:none}
.cz-panel h2{margin:0;font:700 .8rem/1.2 var(--font);letter-spacing:.06em;text-transform:uppercase;color:var(--text-muted)}
.cz-panel section{display:grid;gap:.45rem;padding-bottom:.6rem;border-bottom:1px solid var(--border)}
.cz-panel section:last-child{border-bottom:0;padding-bottom:0}
.cz-row{display:flex;gap:.4rem;align-items:center;flex-wrap:wrap}
.cz-field{display:grid;gap:.2rem;font:500 .82rem/1.3 var(--font);min-width:0}
.cz-field select,.cz-field input[type="search"]{min-height:var(--tap);width:100%;min-width:0;border:1px solid var(--border-strong);border-radius:var(--radius-sm);background:var(--surface);color:var(--text);font:inherit;padding:0 .5rem}
.cz-field input[type="range"]{width:100%;min-height:var(--tap);margin:0}
.cz-ends{display:flex;justify-content:space-between;font-size:.74rem;color:var(--text-muted);margin-top:-.5rem}
.cz-note{margin:0;font-size:.8rem;line-height:1.4;color:var(--text-muted)}
.cz-hits{display:grid;gap:.2rem;margin:0;padding:0;list-style:none}
.cz-hits button{width:100%;min-height:var(--tap);text-align:left;padding:.25rem .5rem;border:1px solid var(--border);border-radius:var(--radius-sm);background:var(--surface);color:var(--text);font:500 .84rem/1.25 var(--font);cursor:pointer}
.cz-hits small{display:block;color:var(--text-muted);font-weight:400}
.cz-card{left:.5rem;bottom:.5rem;width:min(23rem,calc(100% - 1rem));max-height:min(62%,30rem);overflow:auto;padding:.75rem .85rem;border:1px solid var(--border-strong);border-radius:var(--radius);background:color-mix(in srgb,var(--surface) 95%,transparent);box-shadow:var(--shadow);display:grid;gap:.45rem;user-select:text;-webkit-user-select:text;touch-action:pan-y;overscroll-behavior:contain}
.cz-card h2{margin:0;font:700 1.05rem/1.25 var(--font-display,var(--font))}
.cz-card .cz-kicker{margin:0;font:600 .72rem/1.2 var(--font);letter-spacing:.05em;text-transform:uppercase;color:var(--text-muted);padding-right:3rem}
.cz-card p{margin:0;font-size:.9rem;line-height:1.45}
.cz-card .cz-tex{overflow-x:auto;padding:.2rem 0;font-size:1.05rem}
.cz-card .cz-close{position:absolute;right:.35rem;top:.35rem;min-width:var(--tap);min-height:var(--tap);border:0;background:none;color:var(--text);font-size:1.3rem;cursor:pointer;border-radius:999px}
.cz-status{display:flex;gap:.45rem;align-items:flex-start;padding:.4rem .5rem;border:1px solid var(--border);border-radius:var(--radius-sm);font-size:.84rem;line-height:1.4}
.cz-status svg{flex:none;margin-top:.1rem}
.cz-links{display:flex;flex-wrap:wrap;gap:.35rem}
.cz-links a,.cz-links button{display:inline-flex;align-items:center;min-height:var(--tap);padding:0 .7rem;border:1px solid var(--border-strong);border-radius:999px;background:var(--surface);color:var(--text);font:600 .82rem/1.1 var(--font);text-decoration:none;cursor:pointer}
.cz-links a{border-color:var(--accent)}
.cz-near{display:grid;gap:.2rem;margin:0;padding:0;list-style:none}
.cz-near button{width:100%;min-height:var(--tap);text-align:left;padding:.2rem .5rem;border:1px solid var(--border);border-radius:var(--radius-sm);background:none;color:var(--text);font:500 .82rem/1.25 var(--font);cursor:pointer}
.cz-near small{color:var(--text-muted)}
.cz-axes{inset:0;pointer-events:none;font:600 .8rem/1.2 var(--font);color:#eef2fb;text-shadow:0 0 4px #060912,0 0 8px #060912}
.cz-stage[data-stage="light"] .cz-axes{color:#1a2230;text-shadow:0 0 4px #f3f0e8,0 0 8px #f3f0e8}
.cz-axis-x{position:absolute;left:50%;bottom:.6rem;transform:translateX(-50%);display:flex;gap:.8rem;align-items:center;white-space:nowrap;max-width:96%}
.cz-axis-y{position:absolute;left:.55rem;top:50%;transform:translateY(-50%) rotate(180deg);writing-mode:vertical-rl;display:flex;gap:.8rem;align-items:center;white-space:nowrap}
.cz-axes b{font-weight:700}
.cz-axes i{font-style:normal;opacity:.85}
.cz-stopbar{left:50%;top:.5rem;transform:translateX(-50%);display:flex;gap:.6rem;align-items:center;padding:.3rem .4rem .3rem .8rem;border-radius:999px;background:#fff;color:#111;border:2px solid #111;font:700 .85rem/1.1 var(--font);z-index:6;max-width:calc(100% - 1rem)}
.cz-stopbar button{min-height:var(--tap);padding:0 1.2rem;border-radius:999px;border:0;background:#111;color:#fff;font:700 1rem/1 var(--font);cursor:pointer}
.cz-sheet{inset:0;display:grid;place-items:center;padding:.75rem;background:rgb(0 0 0 / .55);z-index:7}
.cz-sheet-box{width:min(30rem,100%);max-height:100%;overflow:auto;padding:1rem 1.1rem;border-radius:var(--radius);border:1px solid var(--border-strong);background:var(--surface);color:var(--text);display:grid;gap:.6rem;box-shadow:var(--shadow);user-select:text;-webkit-user-select:text;touch-action:pan-y}
.cz-sheet-box h2{margin:0;font:700 1.1rem/1.25 var(--font)}
.cz-sheet-box p,.cz-sheet-box li{margin:0;font-size:.93rem;line-height:1.5}
.cz-sheet-box ul{margin:0;padding-left:1.1rem;display:grid;gap:.25rem}
.cz-sheet-box .cz-row{justify-content:flex-end}
.cz-marks{display:grid;grid-template-columns:auto 1fr;gap:.25rem .5rem;align-items:center;font-size:.8rem;margin:0}
.cz-marks dt,.cz-marks dd{margin:0}
.cz-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.cz-fallback{margin:0;padding:.6rem .8rem;border:1px solid var(--border-strong);border-radius:var(--radius-sm);background:var(--surface)}
@media (max-width:640px){
  .cz-panel{left:.4rem;right:.4rem;top:auto;bottom:.4rem;width:auto;max-height:58%}
  .cz-card{left:.4rem;right:.4rem;bottom:.4rem;width:auto;max-height:52%}
  .cz-btn{padding:0 .6rem;font-size:.8rem}
  .cz-crumbs button{max-width:8rem}
  .cz-stopbar{top:auto;bottom:.5rem}
}
`;
