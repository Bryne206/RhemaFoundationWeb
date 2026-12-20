// Public team pages: team.html (everyone) and staff-member.html?s=<slug> (one person).

const menuToggle = document.getElementById('menu-toggle');
const navLinksMenu = document.getElementById('nav-links');
menuToggle?.addEventListener('click', () => {
  const open = navLinksMenu.classList.toggle('open');
  menuToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
});

document.getElementById('year').textContent = new Date().getFullYear();

function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

function initials(name) {
  return String(name || '?').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');
}

function photoHtml(member, cls) {
  return member.photo_url
    ? `<img class="${cls}" src="${esc(member.photo_url)}" alt="${esc(member.full_name)}" loading="lazy" decoding="async">`
    : `<div class="${cls} photo-fallback" aria-hidden="true">${esc(initials(member.full_name))}</div>`;
}

// ---------- Team list ----------

async function loadTeam() {
  const grid = document.getElementById('team-grid');
  const { data, error } = await supabaseClient
    .from('staff')
    .select('slug, full_name, role_title, photo_url, bio, like_count')
    .eq('active', true)
    .order('created_at', { ascending: true });

  if (error) { grid.innerHTML = '<p class="team-empty">Could not load the team right now.</p>'; return; }
  if (!data.length) { grid.innerHTML = '<p class="team-empty">Team profiles are on their way.</p>'; return; }

  grid.innerHTML = data.map((m) => `
    <a class="team-card" href="staff-member.html?s=${encodeURIComponent(m.slug)}">
      ${photoHtml(m, 'team-photo')}
      <h3>${esc(m.full_name)}</h3>
      <p class="team-role">${esc(m.role_title)}</p>
      <p class="team-bio">${esc((m.bio || '').substring(0, 120))}${(m.bio || '').length > 120 ? '…' : ''}</p>
      ${m.like_count ? `<span class="team-likes"><svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-9.3-9.2C1.4 8 3.4 4.5 6.9 4.5c2 0 3.6 1.1 5.1 3 1.5-1.9 3.1-3 5.1-3 3.5 0 5.5 3.5 4.2 6.8-1.8 4.6-9.3 9.2-9.3 9.2z"/></svg>${m.like_count} ${m.like_count === 1 ? 'like' : 'likes'}</span>` : ''}
    </a>
  `).join('');
}

// ---------- One member ----------

async function loadMember() {
  const status = document.getElementById('member-status');
  const slug = new URLSearchParams(location.search).get('s') || '';

  const { data: m } = await supabaseClient
    .from('staff')
    .select('user_id, slug, full_name, role_title, photo_url, bio, like_count')
    .eq('slug', slug)
    .eq('active', true)
    .maybeSingle();

  if (!m) {
    status.textContent = 'We could not find that team member.';
    return;
  }

  status.hidden = true;
  document.title = `${m.full_name} · Rhema Foundation`;
  document.getElementById('member-name').textContent = m.full_name;
  document.getElementById('member-role').textContent = m.role_title;
  document.getElementById('member-bio').innerHTML = esc(m.bio || '')
    .split(/\n{2,}/).map((p) => `<p>${p.replace(/\n/g, '<br>')}</p>`).join('');

  const photo = document.getElementById('member-photo');
  if (m.photo_url) {
    photo.src = m.photo_url;
    photo.alt = m.full_name;
  } else {
    photo.outerHTML = photoHtml(m, 'member-photo');
  }
  document.getElementById('member').hidden = false;

  setupLikes(m);
  loadPhotos(m);
}

// ---------- Likes ----------
// One like per browser: a random visitor id is kept in localStorage.

function visitorId() {
  let id = localStorage.getItem('rhema-visitor');
  if (!id) {
    id = (crypto.randomUUID && crypto.randomUUID()) ||
      '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, (c) =>
        (c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))).toString(16));
    localStorage.setItem('rhema-visitor', id);
  }
  return id;
}

function showLikes(liked, count) {
  const btn = document.getElementById('like-btn');
  btn.setAttribute('aria-pressed', liked ? 'true' : 'false');
  document.getElementById('like-label').textContent = liked ? 'Liked' : 'Like';
  document.getElementById('like-count').textContent = count;
}

async function setupLikes(m) {
  const btn = document.getElementById('like-btn');
  let liked = false;
  let count = m.like_count || 0;
  showLikes(liked, count);

  const { data } = await supabaseClient.rpc('staff_like_status', { p_slug: m.slug, p_visitor: visitorId() });
  liked = data === true;
  showLikes(liked, count);

  btn.addEventListener('click', async () => {
    // Show the change straight away, then confirm with the server.
    liked = !liked;
    count = Math.max(0, count + (liked ? 1 : -1));
    showLikes(liked, count);
    btn.disabled = true;

    const { data: res, error } = await supabaseClient
      .rpc('toggle_staff_like', { p_slug: m.slug, p_visitor: visitorId() });

    btn.disabled = false;
    const row = Array.isArray(res) ? res[0] : res;
    if (error || !row) {
      liked = !liked;
      count = Math.max(0, count + (liked ? 1 : -1));
    } else {
      liked = row.liked;
      count = row.like_count;
    }
    showLikes(liked, count);
  });
}

// ---------- Personal gallery ----------

let photos = [];
let photoIndex = 0;

async function loadPhotos(m) {
  const { data, error } = await supabaseClient
    .from('staff_photos')
    .select('image_url, caption')
    .eq('staff_id', m.user_id)
    .order('created_at', { ascending: false });

  if (error || !data || !data.length) return;
  photos = data;

  const grid = document.getElementById('photo-grid');
  grid.innerHTML = photos.map((p, i) => `
    <button class="photo-tile" type="button" data-i="${i}" aria-label="${esc(p.caption || 'Open photo')}">
      <img src="${esc(p.image_url)}" alt="${esc(p.caption)}" width="300" height="300"
        ${i < 6 ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">
    </button>
  `).join('');

  // Fade each photo in once it has loaded, so tiles never show half-drawn images.
  grid.querySelectorAll('img').forEach((img) => {
    if (img.complete && img.naturalWidth) img.classList.add('loaded');
    else img.addEventListener('load', () => img.classList.add('loaded'), { once: true });
  });

  grid.querySelectorAll('.photo-tile').forEach((tile) => {
    tile.addEventListener('click', () => openLightbox(Number(tile.dataset.i)));
  });

  document.getElementById('member-gallery').hidden = false;
}

function showPhoto(i) {
  photoIndex = (i + photos.length) % photos.length;
  const p = photos[photoIndex];
  const img = document.getElementById('lightbox-img');
  img.src = p.image_url;
  img.alt = p.caption || '';
  document.getElementById('lightbox-caption').textContent = p.caption || '';
  // Warm up the next photo so swiping through feels instant.
  if (photos.length > 1) new Image().src = photos[(photoIndex + 1) % photos.length].image_url;
}

function openLightbox(i) {
  showPhoto(i);
  const box = document.getElementById('lightbox');
  box.hidden = false;
  const multi = photos.length > 1;
  document.getElementById('lightbox-prev').hidden = !multi;
  document.getElementById('lightbox-next').hidden = !multi;
  document.body.style.overflow = 'hidden';
}

function closeLightbox() {
  document.getElementById('lightbox').hidden = true;
  document.body.style.overflow = '';
}

if (document.getElementById('lightbox')) {
  const box = document.getElementById('lightbox');
  document.getElementById('lightbox-close').addEventListener('click', closeLightbox);
  document.getElementById('lightbox-prev').addEventListener('click', () => showPhoto(photoIndex - 1));
  document.getElementById('lightbox-next').addEventListener('click', () => showPhoto(photoIndex + 1));
  box.addEventListener('click', (e) => { if (e.target === box) closeLightbox(); });
  document.addEventListener('keydown', (e) => {
    if (box.hidden) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowLeft') showPhoto(photoIndex - 1);
    if (e.key === 'ArrowRight') showPhoto(photoIndex + 1);
  });

  // Swipe left/right on phones.
  let startX = null;
  box.addEventListener('touchstart', (e) => { startX = e.touches[0].clientX; }, { passive: true });
  box.addEventListener('touchend', (e) => {
    if (startX === null) return;
    const dx = e.changedTouches[0].clientX - startX;
    if (Math.abs(dx) > 40 && photos.length > 1) showPhoto(photoIndex + (dx < 0 ? 1 : -1));
    startX = null;
  });
}

if (document.getElementById('team-grid')) loadTeam();
if (document.getElementById('member-page')) loadMember();
