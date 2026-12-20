// ================= STAFF DASHBOARD =================
// Staff can edit their own public profile and nothing else.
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
    const { error } = await supabaseClient.storage.from(bucket).upload(path, file, { cacheControl: '31536000' });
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
    $('hello').textContent = `Hi ${me.full_name.split(' ')[0]}. Keep your profile up to date. It shows on the Team page.`;
    $('view-page-link').href = `staff-member.html?s=${encodeURIComponent(me.slug)}`;
    fillProfile();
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


start();
