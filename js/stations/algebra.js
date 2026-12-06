// js/stations/algebra.js — station "The Algebra Map". A placeholder so the route works while it is built.
// The algebra agent replaces this file.
export function mount(el) {
  const h2 = document.createElement('h2');
  h2.textContent = 'The Algebra Map';
  const p = document.createElement('p');
  p.className = 'muted';
  p.textContent = 'This place is being built.';
  el.append(h2, p);
  return () => { h2.remove(); p.remove(); };
}
