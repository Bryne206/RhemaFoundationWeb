// Public team pages: team.html (everyone) and staff-member.html?s=<slug> (one person).

const menuToggle = document.getElementById('menu-toggle');
const navLinksMenu = document.getElementById('nav-links');
menuToggle?.addEventListener('click', () => {
  navLinksMenu.classList.toggle('open');
  menuToggle.textContent = navLinksMenu.classList.contains('open') ? '✕' : '☰';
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
    .select('slug, full_name, role_title, photo_url, bio')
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
    </a>
  `).join('');
}

// ---------- One member ----------

async function loadMember() {
  const status = document.getElementById('member-status');
  const slug = new URLSearchParams(location.search).get('s') || '';

  const { data: m } = await supabaseClient
    .from('staff')
    .select('user_id, slug, full_name, role_title, photo_url, bio')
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

  const { data: posts } = await supabaseClient
    .from('blogs')
    .select('id, title, content, image_url, created_at')
    .eq('author_id', m.user_id)
    .order('created_at', { ascending: false })
    .limit(6);

  if (!posts || !posts.length) return;

  document.getElementById('member-posts').hidden = false;
  document.getElementById('member-post-list').innerHTML = posts.map((p, i) => `
    <div class="blog-card">
      <img loading="lazy" decoding="async" src="${esc(p.image_url)}" alt="${esc(p.title)}">
      <div class="blog-content">
        <h3>${esc((p.title || '').substring(0, 55))}</h3>
        <p>${esc((p.content || '').substring(0, 110).trim())}…</p>
        <button class="read-more-btn" data-i="${i}">Read the story &rarr;</button>
      </div>
    </div>
  `).join('');

  document.querySelectorAll('#member-post-list .read-more-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const p = posts[Number(btn.dataset.i)];
      document.getElementById('modal-title').textContent = p.title;
      document.getElementById('modal-content').textContent = p.content;
      document.getElementById('modal-image').src = p.image_url;
      document.getElementById('modal-author').textContent = 'By ' + m.full_name;
      document.getElementById('blog-modal').style.display = 'flex';
    });
  });
}

if (document.getElementById('team-grid')) loadTeam();
if (document.getElementById('member-page')) loadMember();
