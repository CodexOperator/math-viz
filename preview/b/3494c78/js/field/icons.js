// js/field/icons.js — the small line icons of the in-picture tools (Look, Draw, Pulse, the pieces of a path), shared
// by "The Function as a Fluid" and "Two Planes, One Volume". icon(name) gives a <span class="flow-ico"> holding the SVG.
export const ICON = {
  look: '<path d="M10 2v16M2 10h16M10 2 7.5 4.5M10 2l2.5 2.5M10 18l-2.5-2.5M10 18l2.5-2.5M2 10l2.5-2.5M2 10l2.5 2.5M18 10l-2.5-2.5M18 10l-2.5 2.5"/>',
  draw: '<path d="M3.5 15.5C7 4 11 17 16.5 4.5"/><circle cx="3.5" cy="15.5" r="1.8" fill="currentColor"/><circle cx="16.5" cy="4.5" r="1.8" fill="currentColor"/>',
  pulse: '<circle cx="10" cy="10" r="1.8" fill="currentColor"/><circle cx="10" cy="10" r="5"/><circle cx="10" cy="10" r="8.3" stroke-dasharray="2.5 2.5"/>',
  line: '<path d="M4 16 16 4"/><circle cx="4" cy="16" r="1.7" fill="currentColor"/><circle cx="16" cy="4" r="1.7" fill="currentColor"/>',
  bend: '<path d="M3 15.5Q10 -4 17 15.5"/><circle cx="10" cy="5.8" r="1.7" fill="currentColor"/>',
  arc: '<path d="M3 14.5a7 7 0 0 1 14 0"/><circle cx="3" cy="14.5" r="1.7" fill="currentColor"/><circle cx="17" cy="14.5" r="1.7" fill="currentColor"/>',
  circle: '<circle cx="10" cy="10" r="7"/><circle cx="17" cy="10" r="1.7" fill="currentColor"/>',
  undo: '<path d="M7.5 4.5 3.5 8.5l4 4M3.5 8.5h8a4.5 4.5 0 0 1 0 9H9"/>',
  gear: '<circle cx="10" cy="10" r="2.6"/><path d="M10 2.5v2.4M10 15.1v2.4M2.5 10h2.4M15.1 10h2.4M4.7 4.7l1.7 1.7M13.6 13.6l1.7 1.7M4.7 15.3l1.7-1.7M13.6 6.4l1.7-1.7"/>',
  home: '<path d="M3 10 10 3.5 17 10M5.5 8.5V16h9V8.5"/>',
  nums: '<path d="M4 6h12M4 10h12M4 14h7"/>',
  pause: '<path d="M7 4.5v11M13 4.5v11" stroke-width="2.6"/>',
  play: '<path d="M6.5 4v12l9.5-6z" fill="currentColor"/>',
  // the three fields: the Pólya field goes round a loop, the flow points, Newton's flow closes on a zero
  polya: '<path d="M15.6 6.2A6.6 6.6 0 1 0 16.6 11"/><path d="M12.6 5.6l3.2.5-.6 3.2"/><circle cx="10" cy="10" r="1.6" fill="currentColor"/>',
  flowf: '<path d="M2.5 14.5h10M2.5 10h13M2.5 5.5h10M10 12l2.5 2.5L10 17M13 7.5l2.5 2.5L13 12.5M10 3l2.5 2.5L10 8"/>',
  newton: '<circle cx="10" cy="10" r="2" fill="currentColor"/><path d="M2.5 2.5l4.6 4.6M17.5 2.5l-4.6 4.6M2.5 17.5l4.6-4.6M17.5 17.5l-4.6-4.6M7.1 4.6v2.5H4.6M12.9 4.6v2.5h2.5M7.1 15.4v-2.5H4.6M12.9 15.4v-2.5h2.5"/>',
  ear: '<path d="M6 7.5a4.5 4.5 0 0 1 9 0c0 3-3 3.6-3 6.5a2.6 2.6 0 0 1-4.6 1.6"/><path d="M8.6 8a1.9 1.9 0 0 1 3.6.6c0 1.2-1.3 1.6-1.3 2.6"/><path d="M2.6 6.5q-1.2 2.5 0 5M17.6 12.5l1.2.8" stroke-width="1.4"/>',
};
export function icon(name) {
  const span = document.createElement('span');
  span.className = 'flow-ico';
  span.setAttribute('aria-hidden', 'true');
  // a fixed string from the table above, never data
  span.innerHTML = `<svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${ICON[name]}</svg>`;
  return span;
}

