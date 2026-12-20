// ================= PRELOAD PHOTOS =================
// Download and decode photos before a section is drawn, so cards and the
// gallery appear complete instead of popping in one image at a time.
// Never waits longer than `timeout`; a slow photo then finishes loading in place.

function preloadImages(urls, timeout = 5000) {
  const list = [...new Set((urls || []).filter(Boolean))];
  if (!list.length) return Promise.resolve();

  const loads = list.map((url) => new Promise((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => (img.decode ? img.decode().catch(() => {}) : Promise.resolve()).then(resolve);
    img.onerror = resolve;
    img.src = url;
  }));

  return Promise.race([
    Promise.all(loads),
    new Promise((resolve) => setTimeout(resolve, timeout)),
  ]);
}

window.preloadImages = preloadImages;
