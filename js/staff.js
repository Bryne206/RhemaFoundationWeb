// ================= STAFF DASHBOARD =================
// Staff can edit their own profile, write their own blog posts and add
// gallery photos. The database (RLS) enforces the same limits.

let me = null;            // the signed-in user's staff row
let editingPostId = null;
let editingPostImage = '';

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

const shortDate = (d) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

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
    $('hello').textContent = `Hi ${me.full_name.split(' ')[0]}. Open a section below to make changes.`;
    $('view-page-link').href = `staff-member.html?s=${encodeURIComponent(me.slug)}`;
    fillProfile();
    loadPosts();
    loadGallery();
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


// ================= POSTS =================

async function loadPosts() {
    const { data, error } = await supabaseClient
        .from('blogs').select('*').eq('author_id', me.user_id)
        .order('created_at', { ascending: false });

    const list = $('post-list');
    if (error) { list.innerHTML = '<p class="empty">Could not load your posts.</p>'; return; }

    $('posts-count').textContent = data.length;
    list.innerHTML = data.length ? data.map((p) => `
        <div class="item">
            <img src="${esc(p.image_url)}" alt="" loading="lazy">
            <div class="text">
                <div class="title">${esc(p.title)}</div>
                <div class="meta">${shortDate(p.created_at)}</div>
            </div>
            <div class="actions">
                <button class="btn btn-plain btn-small" onclick="editPost(${p.id})">Edit</button>
                <button class="btn btn-danger btn-small" onclick="deletePost(${p.id})">Delete</button>
            </div>
        </div>
    `).join('') : '<p class="empty">You have not posted anything yet.</p>';
}

function resetPostForm() {
    editingPostId = null;
    editingPostImage = '';
    $('post-form').reset();
    $('post-form-title').textContent = 'New post';
    $('post-submit').textContent = 'Publish';
    $('post-image-hint').textContent = 'Needed for a new post.';
    $('post-cancel').hidden = true;
}

$('post-cancel').addEventListener('click', resetPostForm);

$('post-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = $('post-submit');
    const file = $('post-image').files[0];

    if (!editingPostId && !file) { toast('Add a cover photo first.'); return; }

    btn.disabled = true;
    const post = {
        title: $('post-title').value.trim(),
        content: $('post-content').value.trim(),
        author: me.full_name,
        image_url: editingPostImage
    };

    if (file) {
        const url = await uploadTo('blogs', file);
        if (!url) { btn.disabled = false; toast('Photo upload failed.'); return; }
        post.image_url = url;
    }

    const { error } = editingPostId
        ? await supabaseClient.from('blogs').update(post).eq('id', editingPostId)
        : await supabaseClient.from('blogs').insert([{ ...post, author_id: me.user_id }]);

    btn.disabled = false;
    if (error) { toast('Could not save the post.'); return; }

    toast(editingPostId ? 'Post updated.' : 'Post published.');
    resetPostForm();
    loadPosts();
});

async function editPost(id) {
    const { data, error } = await supabaseClient.from('blogs').select('*').eq('id', id).single();
    if (error) return;
    editingPostId = id;
    editingPostImage = data.image_url;
    $('post-title').value = data.title;
    $('post-content').value = data.content;
    $('post-form-title').textContent = 'Edit post';
    $('post-submit').textContent = 'Save changes';
    $('post-image-hint').textContent = 'Leave empty to keep the current photo.';
    $('post-cancel').hidden = false;
    $('post-form').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

async function deletePost(id) {
    if (!confirm('Delete this post?')) return;
    const { error } = await supabaseClient.from('blogs').delete().eq('id', id);
    if (error) { toast('Could not delete the post.'); return; }
    if (editingPostId === id) resetPostForm();
    loadPosts();
}

window.editPost = editPost;
window.deletePost = deletePost;


// ================= GALLERY =================

async function loadGallery() {
    const { data, error } = await supabaseClient
        .from('gallery').select('*').eq('uploaded_by', me.user_id)
        .order('created_at', { ascending: false });

    const list = $('gallery-list');
    if (error) { list.innerHTML = '<p class="empty">Could not load your photos.</p>'; return; }

    $('gallery-count').textContent = data.length;
    list.innerHTML = data.length ? data.map((g) => `
        <div class="item">
            <img src="${esc(g.image_url)}" alt="" loading="lazy">
            <div class="text">
                <div class="title">${esc(g.title)}</div>
                <div class="meta">${shortDate(g.created_at)}</div>
            </div>
            <div class="actions">
                <button class="btn btn-danger btn-small" onclick="deletePhoto(${g.id})">Delete</button>
            </div>
        </div>
    `).join('') : '<p class="empty">No photos from you yet.</p>';
}

$('gallery-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector('button[type="submit"]');
    const file = $('gallery-image').files[0];
    if (!file) return;

    btn.disabled = true;
    btn.textContent = 'Uploading…';

    const url = await uploadTo('gallery', file);
    let error = !url;
    if (url) {
        ({ error } = await supabaseClient.from('gallery')
            .insert([{ title: $('gallery-title').value.trim(), image_url: url, uploaded_by: me.user_id }]));
    }

    btn.disabled = false;
    btn.textContent = 'Add to gallery';
    if (error) { toast('Could not add the photo.'); return; }

    e.target.reset();
    toast('Photo added.');
    loadGallery();
});

async function deletePhoto(id) {
    if (!confirm('Delete this photo?')) return;
    const { error } = await supabaseClient.from('gallery').delete().eq('id', id);
    if (error) { toast('Could not delete the photo.'); return; }
    loadGallery();
}

window.deletePhoto = deletePhoto;

start();
