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
    ? `<img class="${cls}" src="${esc(member.photo_url)}" alt="${esc(member.full_name)}" decoding="async">`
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

  await preloadImages(data.map((m) => m.photo_url));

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
    .select('slug, full_name, role_title, photo_url, bio')
    .eq('slug', slug)
    .eq('active', true)
    .maybeSingle();

  if (!m) {
    status.textContent = 'We could not find that team member.';
    return;
  }

  await preloadImages([m.photo_url]);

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

}

if (document.getElementById('team-grid')) loadTeam();
if (document.getElementById('member-page')) loadMember();
