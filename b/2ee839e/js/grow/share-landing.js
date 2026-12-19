// js/grow/share-landing.js — the landing step of a share link (see share.html). It moves the map code from the
// address into sessionStorage and opens the station. The code is only checked for its alphabet here; the station
// decodes and cleans it (js/grow/storage.js decodeShare).
const code = location.hash.replace(/^#/, '');
const msg = document.getElementById('msg');
if (/^g[01]\.[A-Za-z0-9_-]{1,20000}$/.test(code)) {
  try {
    sessionStorage.setItem('mv:grow.incoming', code);
    location.replace(new URL('../../#all/grow-shared', import.meta.url).href);
  } catch {
    msg.textContent = 'This browser blocks storage, so the shared map cannot be opened here.';
  }
} else {
  msg.textContent = 'This link does not carry a map.';
}
