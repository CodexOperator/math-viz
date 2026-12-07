// js/stations/cosmos.js — placeholder until this round's work lands.
import { h } from '../core/rich.js';
export function mount(el) {
  const root = h('div', null, h('header', { class: 'station-header' }, h('h1', null, 'Being built'), h('p', { class: 'station-lede' }, 'This place is being built.')));
  el.append(root);
  return () => root.remove();
}
