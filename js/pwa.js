// Makes the site installable: registers the service worker and shows a small
// "Get the app" card. Android/Chrome gets an Install button; iPhone Safari
// gets the Share > Add to Home Screen steps, since iOS has no install prompt.
(function () {
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    });
  }

  const DISMISS_KEY = 'rhemaInstallDismissedAt';
  const FORTNIGHT = 14 * 24 * 60 * 60 * 1000;
  const appName = 'Rhema';
  // remembers that this app launch began on a public page (admin pages check it)
  try { sessionStorage.setItem('rhemaAppStarted', '1'); } catch (e) {}

  const standalone = () =>
    window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;

  const ua = navigator.userAgent;
  const isIOS = /iPhone|iPad|iPod/.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isIOSSafari = isIOS && !/CriOS|FxiOS|EdgiOS|OPiOS|FBAN|FBAV|Instagram|Line/.test(ua);

  function recentlyDismissed() {
    try {
      const at = Number(localStorage.getItem(DISMISS_KEY) || 0);
      return Date.now() - at < FORTNIGHT;
    } catch (e) { return false; }
  }

  const cardOff = document.documentElement.dataset.install === 'off';
  let deferredPrompt = null;
  let card = null;

  function injectStyles() {
    if (document.getElementById('install-card-css')) return;
    const css = document.createElement('style');
    css.id = 'install-card-css';
    css.textContent = `
      .install-card{position:fixed;left:16px;bottom:16px;z-index:2000;width:min(340px,calc(100vw - 32px));
        background:#fff;color:#14233a;border:1px solid #e2dbcf;border-radius:12px;
        box-shadow:0 10px 30px rgba(20,35,58,.14);padding:16px;display:flex;gap:12px;align-items:flex-start;
        font-family:Poppins,system-ui,sans-serif;font-size:.9rem;line-height:1.5;
        transform:translateY(12px);opacity:0;transition:transform .25s ease,opacity .25s ease}
      .install-card.is-visible{transform:none;opacity:1}
      .install-card img{width:44px;height:44px;border-radius:10px;border:1px solid #e2dbcf;flex:none;background:#fff}
      .install-card strong{display:block;font-size:.95rem;margin-bottom:2px}
      .install-card p{margin:0;color:#667085}
      .install-card .share-icon{width:16px;height:16px;vertical-align:-3px;margin:0 1px}
      .install-card .install-actions{display:flex;gap:8px;margin-top:10px}
      .install-card button{font:inherit;font-weight:600;font-size:.85rem;border-radius:8px;padding:7px 14px;cursor:pointer;border:1px solid transparent}
      .install-card .install-yes{background:#1d6fd6;color:#fff}
      .install-card .install-yes:hover{background:#1558ad}
      .install-card .install-no{background:transparent;color:#14233a;border-color:#e2dbcf}
      .install-card .install-no:hover{background:#f8f5ef}
      @media (max-width:520px){.install-card{left:12px;right:12px;bottom:12px;width:auto}}
      @media (prefers-reduced-motion:reduce){.install-card{transition:none}}
    `;
    document.head.appendChild(css);
  }

  const shareIcon = '<svg class="share-icon" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-label="Share"><path d="M10 2.5v10M6.5 6 10 2.5 13.5 6"/><path d="M6 9H4.5v8.5h11V9H14"/></svg>';

  function hideCard(remember) {
    if (remember) {
      try { localStorage.setItem(DISMISS_KEY, String(Date.now())); } catch (e) {}
    }
    if (!card) return;
    const el = card;
    card = null;
    el.classList.remove('is-visible');
    setTimeout(() => el.remove(), 260);
  }

  function showCard(mode) {
    if (cardOff || card || standalone() || recentlyDismissed()) return;
    injectStyles();
    card = document.createElement('div');
    card.className = 'install-card';
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-label', `Get the ${appName} app`);

    const body = mode === 'ios'
      ? `<p>Tap ${shareIcon} Share in Safari, then Add to Home Screen.</p>
         <div class="install-actions"><button type="button" class="install-no">Got it</button></div>`
      : `<p>Keep up with our work and give in a tap, right from your home screen.</p>
         <div class="install-actions">
           <button type="button" class="install-yes">Install</button>
           <button type="button" class="install-no">Not now</button>
         </div>`;

    card.innerHTML = `<img src="/assets/icons/app/icon-192.png" alt="">
      <div><strong>Get the ${appName} app</strong>${body}</div>`;
    document.body.appendChild(card);
    requestAnimationFrame(() => requestAnimationFrame(() => card && card.classList.add('is-visible')));

    card.querySelector('.install-no').addEventListener('click', () => hideCard(true));
    const yes = card.querySelector('.install-yes');
    if (yes) {
      yes.addEventListener('click', async () => {
        if (!deferredPrompt) return hideCard(false);
        deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice.catch(() => null);
        deferredPrompt = null;
        hideCard(!choice || choice.outcome !== 'accepted');
      });
    }
  }

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    // give people a moment with the page before asking
    setTimeout(() => showCard('prompt'), 4000);
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    hideCard(false);
  });

  if (isIOSSafari && !standalone()) {
    window.addEventListener('load', () => setTimeout(() => showCard('ios'), 4000));
  }
})();

// iPhone Safari ignores the "no zoom" page setting, so stop its pinch gesture here.
['gesturestart', 'gesturechange'].forEach((type) => {
  document.addEventListener(type, (e) => e.preventDefault(), { passive: false });
});

// Pull down to refresh inside the installed app on phones. Browsers have this
// built in, but an installed app does not, so it is added here.
(function pullToRefresh() {
  const isApp = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  if (!isApp || !('ontouchstart' in window)) return;

  const THRESHOLD = 70;   // how far (after easing) the pull must go to reload
  const MAX = 110;
  const SKIP = '.donate-modal, .blog-modal, .install-card, #sidebar, .nav-links.open, input, textarea, select';
  let startY = 0, startX = 0, pull = 0, active = false, decided = false, el = null;

  // stop the page itself bouncing so only our indicator moves
  document.documentElement.style.overscrollBehaviorY = 'contain';

  function indicator() {
    if (el) return el;
    const css = document.createElement('style');
    css.textContent = `
      .ptr{position:fixed;top:0;left:50%;z-index:3000;width:40px;height:40px;margin-left:-20px;border-radius:50%;
        background:#fff;color:#1d6fd6;border:1px solid #e2dbcf;box-shadow:0 4px 14px rgba(20,35,58,.14);
        display:flex;align-items:center;justify-content:center;transform:translateY(-50px);opacity:0;pointer-events:none}
      .ptr svg{width:20px;height:20px}
      .ptr.is-back{transition:transform .2s ease,opacity .2s ease}
      .ptr.is-loading svg{animation:ptr-spin .8s linear infinite}
      @keyframes ptr-spin{to{transform:rotate(360deg)}}`;
    document.head.appendChild(css);
    el = document.createElement('div');
    el.className = 'ptr';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 1 1-2.34-5.66"/><path d="M20 4v4.5h-4.5"/></svg>';
    document.body.appendChild(el);
    return el;
  }

  function modalOpen() {
    return [...document.querySelectorAll('.donate-modal, .blog-modal')].some((m) => getComputedStyle(m).display !== 'none');
  }

  function draw() {
    const node = indicator();
    node.classList.remove('is-back');
    const y = Math.min(pull, MAX);
    node.style.transform = `translateY(${y - 30}px)`;
    node.style.opacity = String(Math.min(1, y / THRESHOLD));
    node.querySelector('svg').style.transform = `rotate(${y * 3}deg)`;
  }

  function reset() {
    if (!el) return;
    el.classList.add('is-back');
    el.style.transform = 'translateY(-50px)';
    el.style.opacity = '0';
  }

  window.addEventListener('touchstart', (e) => {
    active = false;
    if (e.touches.length !== 1 || window.scrollY > 0) return;
    if (e.target.closest && e.target.closest(SKIP)) return;
    if (document.documentElement.classList.contains('app-splash') || modalOpen()) return;
    startY = e.touches[0].clientY;
    startX = e.touches[0].clientX;
    pull = 0; decided = false; active = true;
  }, { passive: true });

  window.addEventListener('touchmove', (e) => {
    if (!active) return;
    const dy = e.touches[0].clientY - startY;
    const dx = e.touches[0].clientX - startX;
    if (!decided && (Math.abs(dy) > 8 || Math.abs(dx) > 8)) {
      decided = true;
      // sideways swipes (gallery, testimonials) and upward scrolls are left alone
      if (dy <= 0 || Math.abs(dx) > Math.abs(dy) || window.scrollY > 0) { active = false; return; }
    }
    if (!decided) return;
    pull = dy * 0.5;
    if (e.cancelable) e.preventDefault();
    draw();
  }, { passive: false });

  window.addEventListener('touchend', () => {
    if (!active) return;
    active = false;
    if (pull >= THRESHOLD) {
      const node = indicator();
      node.classList.add('is-back', 'is-loading');
      node.style.transform = `translateY(${THRESHOLD - 30}px)`;
      node.style.opacity = '1';
      setTimeout(() => location.reload(), 250);
    } else {
      reset();
    }
    pull = 0;
  });
  window.addEventListener('touchcancel', () => { active = false; pull = 0; reset(); });
})();
