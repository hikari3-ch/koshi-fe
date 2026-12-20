window.escapeHtml = function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
  );
};

window.setText = function setText(el, text) {
  if (el) el.textContent = text == null ? '' : String(text);
};

if (typeof document !== 'undefined' && !window.__koshiAudioGuardBound) {
  window.__koshiAudioGuardBound = true;
  const mediaSrcOf = (el) => el.currentSrc || el.getAttribute('src') || el.querySelector?.('source')?.getAttribute('src') || '';
  document.addEventListener(
    'play',
    (event) => {
      const target = event.target;
      if (!target || target.tagName !== 'AUDIO') return;
      if (target.closest?.('.quote-preview, .post-inline')) {
        if (target.autoplay || target.hasAttribute('autoplay') || !target.hasAttribute('controls')) {
          try {
            target.pause();
          } catch {}
          return;
        }
      }
      const src = mediaSrcOf(target);
      if (!src) return;
      const others = document.querySelectorAll('audio');
      for (const other of others) {
        if (other === target || other.paused || other.ended) continue;
        if (mediaSrcOf(other) === src) {
          try {
            target.pause();
          } catch {}
          return;
        }
      }
    },
    true
  );
}
