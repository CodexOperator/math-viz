// js/stations/frontier.js — station "The Wider Map". Placeholder until js/data/atlas/ is filled in.
import { h } from '../core/rich.js';
export function mount(el) {
  const root = h('div', null, h('header', { class: 'station-header' }, h('h1', null, 'The Wider Map'), h('p', { class: 'station-lede' }, 'This map is being drawn.')));
  el.append(root);
  return () => root.remove();
}
