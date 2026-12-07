// js/xlab/binaural.js — placeholder. Contract: see js/stations/xlab.js.
export function mount(host) {
  const p = document.createElement('p');
  p.className = 'xl-note';
  p.textContent = 'This experiment is being built.';
  host.append(p);
  return () => p.remove();
}
