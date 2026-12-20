// ================= DASHBOARD NAVIGATION =================
// Sidebar shows one section at a time (driven by the URL hash, e.g. #messages).
// On small screens the sidebar slides in from the hamburger button.

(function () {

    const sidebar = document.getElementById('sidebar');
    const backdrop = document.getElementById('sidebar-backdrop');
    const menuBtn = document.getElementById('menu-btn');
    const links = [...document.querySelectorAll('[data-nav]')];

    const views = () => [...document.querySelectorAll('[data-view]')];

    function setMenu(open) {
        sidebar.classList.toggle('is-open', open);
        backdrop.classList.toggle('is-open', open);
        menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    }

    function showView(name) {
        const target = document.getElementById(`${name}-section`) ? name : 'overview';
        views().forEach((v) => v.classList.toggle('is-active', v.id === `${target}-section`));
        links.forEach((a) => a.classList.toggle('is-active', a.dataset.nav === target));
        const active = links.find((a) => a.dataset.nav === target);
        const crumb = document.getElementById('crumb-current');
        if (crumb && active) crumb.textContent = active.firstChild.textContent.trim();
        document.title = `${crumb ? crumb.textContent : 'Dashboard'} · Rhema Admin`;
        setMenu(false);
        window.scrollTo(0, 0);
    }

    function fromHash() {
        showView((location.hash || '#overview').slice(1));
    }

    menuBtn.addEventListener('click', () => setMenu(!sidebar.classList.contains('is-open')));
    backdrop.addEventListener('click', () => setMenu(false));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });
    window.addEventListener('hashchange', fromHash);

    // Show a section by id of any element inside it (used by the Edit buttons).
    window.showViewFor = function (el) {
        const view = el && el.closest('[data-view]');
        if (!view) return;
        const name = view.id.replace(/-section$/, '');
        if (location.hash !== `#${name}`) history.replaceState(null, '', `#${name}`);
        showView(name);
    };

    // Mirror the unread-messages count into the sidebar and overview.
    const unread = document.getElementById('unread-badge');
    if (unread) {
        const sync = () => {
            const n = parseInt(unread.textContent, 10);
            const text = n > 0 ? String(n) : '';
            const nav = document.getElementById('nav-unread');
            if (nav) nav.textContent = text;
        };
        new MutationObserver(sync).observe(unread, { childList: true, characterData: true, subtree: true });
    }

    fromHash();

})();
