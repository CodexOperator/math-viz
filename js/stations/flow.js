// js/stations/flow.js — station "The Function as a Fluid". A placeholder so the route works while it is built.
// The GPU agent replaces this file.
export function mount(el) {
  const h2 = document.createElement('h2');
  h2.textContent = 'The Function as a Fluid';
  const p = document.createElement('p');
  p.className = 'muted';
  p.textContent = 'This place is being built.';
  el.append(h2, p);
  return () => { h2.remove(); p.remove(); };
}
