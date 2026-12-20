// ================= STAFF DASHBOARD =================
// Staff can edit their own public page (profile + photos) and nothing else.
// The database (RLS) enforces the same limit.

let me = null;            // the signed-in user's staff row

const $ = (id) => document.getElementById(id);

function esc(value) {
    return String(value ?? '').replace(/[&<>"']/g, (c) => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
}

function toast(text) {
    const t = $('toast');
    t.textContent = text;
    t.style.display = 'block';
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => { t.style.display = 'none'; }, 2600);
}

async function uploadTo(bucket, rawFile) {
    const file = await compressImage(rawFile);
    const path = `${me.user_id}/${Date.now()}-${file.name.replace(/[^\w.-]+/g, '_')}`;
    const { error } = await supabaseClient.storage.from(bucket).upload(path, file);
    if (error) { console.error(error); return null; }
    return supabaseClient.storage.from(bucket).getPublicUrl(path).data.publicUrl;
}


// ================= AUTH =================

async function start() {
    const { data: { user } } = await supabaseClient.auth.getUser();
    if (!user) { window.location.href = 'rhema-admin.html'; return; }

    const { data: role } = await supabaseClient.rpc('my_role');
    if (role === 'admin') { window.location.href = 'dashboard.html'; return; }

    const { data: row } = await supabaseClient
        .from('staff').select('*').eq('user_id', user.id).maybeSingle();

    if (role !== 'staff' || !row) {
        await supabaseClient.auth.signOut();
        window.location.href = 'rhema-admin.html?denied=1';
        return;
    }

    me = row;
    $('hello').textContent = `Hi ${me.full_name.split(' ')[0]}. Keep your page up to date. It shows on the Team page.`;
    $('view-page-link').href = `staff-member.html?s=${encodeURIComponent(me.slug)}`;
    fillProfile();
    loadPhotos();
}

$('logout-btn').addEventListener('click', async () => {
    await supabaseClient.auth.signOut();
    window.location.href = 'rhema-admin.html';
});


// ================= PROFILE =================

function fillProfile() {
    $('profile-name').value = me.full_name;
    $('profile-role').value = me.role_title;
    $('profile-bio').value = me.bio;
    const avatar = $('profile-avatar');
    if (me.photo_url) avatar.src = me.photo_url; else avatar.removeAttribute('src');
}

$('profile-photo').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) $('profile-avatar').src = URL.createObjectURL(file);
});

$('profile-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = e.submitter || e.target.querySelector('button[type="submit"]');
    btn.disabled = true;

    const update = {
        full_name: $('profile-name').value.trim(),
        role_title: $('profile-role').value.trim(),
        bio: $('profile-bio').value.trim()
    };

    const photo = $('profile-photo').files[0];
    if (photo) {
        const url = await uploadTo('staff', photo);
        if (!url) { btn.disabled = false; toast('Photo upload failed.'); return; }
        update.photo_url = url;
    }

    const { data, error } = await supabaseClient
        .from('staff').update(update).eq('user_id', me.user_id).select().single();

    btn.disabled = false;
    if (error) { toast('Could not save your profile.'); return; }

    me = data;
    $('profile-photo').value = '';
    fillProfile();
    toast('Profile saved.');
});



// ================= MY PHOTOS =================

async function loadPhotos() {
    const { data, error } = await supabaseClient
        .from('staff_photos').select('id, image_url, caption')
        .eq('staff_id', me.user_id)
        .order('created_at', { ascending: false });

    const list = $('photo-list');
    if (error) { list.innerHTML = '<p class="empty">Could not load your photos.</p>'; return; }

    $('photos-count').textContent = data.length;
    list.innerHTML = data.length ? data.map((p) => `
        <div class="thumb">
            <img src="${esc(p.image_url)}" alt="${esc(p.caption)}" loading="lazy" decoding="async">
            <button type="button" onclick="deletePhoto(${p.id}, '${encodeURIComponent(p.image_url)}')" aria-label="Delete photo">&times;</button>
        </div>
    `).join('') : '<p class="empty">No photos yet. Add some above.</p>';
}

$('photo-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const files = [...$('photo-files').files];
    if (!files.length) return;

    const btn = $('photo-submit');
    const caption = $('photo-caption').value.trim();
    btn.disabled = true;

    let added = 0;
    for (const [i, file] of files.entries()) {
        btn.textContent = `Uploading ${i + 1} of ${files.length}…`;
        const url = await uploadTo('staff', file);
        if (!url) continue;
        const { error } = await supabaseClient.from('staff_photos')
            .insert([{ staff_id: me.user_id, image_url: url, caption }]);
        if (error) { toast(error.message.includes('40 photos') ? 'Your page is full (40 photos).' : 'Could not save a photo.'); break; }
        added++;
    }

    btn.disabled = false;
    btn.textContent = 'Upload';
    e.target.reset();
    if (added) toast(added === 1 ? 'Photo added.' : `${added} photos added.`);
    loadPhotos();
});

async function deletePhoto(id, encodedUrl) {
    if (!confirm('Remove this photo from your page?')) return;
    const { error } = await supabaseClient.from('staff_photos').delete().eq('id', id);
    if (error) { toast('Could not delete the photo.'); return; }

    // Tidy up the stored file too (best effort).
    const url = decodeURIComponent(encodedUrl);
    const marker = '/object/public/staff/';
    const at = url.indexOf(marker);
    if (at !== -1) await supabaseClient.storage.from('staff').remove([url.slice(at + marker.length)]);

    loadPhotos();
}

window.deletePhoto = deletePhoto;


start();
