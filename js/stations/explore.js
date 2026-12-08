// js/stations/explore.js — placeholder for the layout round. Contract: js/data/focus.js, TABS.
import { h } from '../core/rich.js';

export async function mount(el) {
  const root = h('p', { class: 'muted' }, 'This view is being built.');
  el.append(root);
  return () => root.remove();
}
