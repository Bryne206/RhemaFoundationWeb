let editingTestimonialId = null;
let editingBlogId = null;
let currentBlogImage = '';
let currentImageUrl = '';


// ================= AUTH CHECK =================

async function checkAuth() {
    const { data } = await supabaseClient.auth.getUser();
    if (!data.user) {
        window.location.href = 'rhema-admin.html';
        return;
    }

    // Only accounts listed in public.admins may use the dashboard.
    const { data: isAdmin, error } = await supabaseClient.rpc('is_admin');
    if (!error && !isAdmin) {
        const { data: role } = await supabaseClient.rpc('my_role');
        if (role === 'staff') { window.location.href = 'staff.html'; return; }
    }
    if (error || !isAdmin) {
        await supabaseClient.auth.signOut();
        window.location.href = 'rhema-admin.html?denied=1';
    }
}

function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, (c) => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
}

checkAuth();


// Open every dropdown that wraps an element, so an edit form is visible.
function openPanelFor(id) {
    if (window.showViewFor) window.showViewFor(document.getElementById(id));
    let el = document.getElementById(id);
    while (el) {
        if (el.tagName === 'DETAILS') el.open = true;
        el = el.parentElement;
    }
}


// ================= LOGOUT =================

document.getElementById('logout-btn').addEventListener('click', async () => {
    await supabaseClient.auth.signOut();
    window.location.href = 'rhema-admin.html';
});


// ================= UPLOAD IMAGE =================

async function uploadImage(file, bucketName) {
    file = await compressImage(file);
    const fileName = `${Date.now()}-${file.name}`;
    const { data, error } = await supabaseClient.storage
        .from(bucketName)
        .upload(fileName, file);

    if (error) { console.error(error); return null; }

    const { data: { publicUrl } } = supabaseClient.storage
        .from(bucketName)
        .getPublicUrl(fileName);

    return publicUrl;
}


// ================= LIVE STATS =================

async function loadStats() {

    const [testimonials, blogs, gallery, donations] = await Promise.all([
        supabaseClient.from('testimonials').select('id', { count: 'exact' }),
        supabaseClient.from('blogs').select('id', { count: 'exact' }),
        supabaseClient.from('gallery').select('id', { count: 'exact' }),
        supabaseClient.from('donations').select('amount')
    ]);

    const set = (id, val) => {
        const el = document.getElementById(id);
        if (el) el.textContent = val;
    };

    set('stat-testimonials', testimonials.count ?? '—');
    set('stat-blogs', blogs.count ?? '—');
    set('stat-gallery', gallery.count ?? '—');
    set('stat-donations', donations.data?.length ?? '—');

    const total = donations.data?.reduce((sum, d) => sum + Number(d.amount || 0), 0) ?? 0;
    set('stat-raised', 'GHS ' + total.toLocaleString());
}

loadStats();


// ================= LOAD DONATIONS =================

async function loadDonations() {

    const { data, error } = await supabaseClient
        .from('donations')
        .select('*')
        .order('created_at', { ascending: false });

    const tbody = document.getElementById('donations-list');
    const badge = document.getElementById('total-raised-badge');

    if (error) {
        tbody.innerHTML = `<tr><td colspan="6" class="empty-state">Could not load donations.</td></tr>`;
        return;
    }

    if (!data || data.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" class="empty-state">No donations yet.</td></tr>`;
        badge.textContent = 'GHS 0 raised';
        return;
    }

    const total = data.reduce((sum, d) => sum + Number(d.amount || 0), 0);
    badge.textContent = `GHS ${total.toLocaleString()} raised`;

    tbody.innerHTML = data.map((d, i) => `
        <tr>
            <td>${i + 1}</td>
            <td>${escapeHtml(d.donor_email)}</td>
            <td><strong>GHS ${escapeHtml(d.amount)}</strong></td>
            <td style="font-size:12px;color:#888;">${escapeHtml(d.reference)}</td>
            <td><span class="status-badge">${escapeHtml(d.status)}</span></td>
            <td>${new Date(d.created_at).toLocaleDateString('en-GB', {
        day: 'numeric', month: 'short', year: 'numeric',
        hour: '2-digit', minute: '2-digit'
    })}</td>
        </tr>
    `).join('');
}

loadDonations();


// ================= CONTACT MESSAGES =================

const dateFormat = { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' };

async function loadMessages() {

    const { data, error } = await supabaseClient
        .from('contact_messages')
        .select('*')
        .order('created_at', { ascending: false });

    const tbody = document.getElementById('messages-list');
    const badge = document.getElementById('unread-badge');

    if (error) {
        tbody.innerHTML = `<tr><td colspan="4" class="empty-state">Could not load messages.</td></tr>`;
        badge.textContent = 'Unread: —';
        return;
    }

    badge.textContent = `${data.filter((m) => !m.is_read).length} unread`;

    if (data.length === 0) {
        tbody.innerHTML = `<tr><td colspan="4" class="empty-state">No messages yet.</td></tr>`;
        return;
    }

    tbody.innerHTML = data.map((m) => `
        <tr class="message-row ${m.is_read ? '' : 'unread'}">
            <td>${escapeHtml(m.name)}<br>
                <a href="mailto:${encodeURIComponent(m.email)}" style="font-size:12px;">${escapeHtml(m.email)}</a></td>
            <td class="message-text">${escapeHtml(m.message)}</td>
            <td style="font-size:12px;color:#888;">${new Date(m.created_at).toLocaleDateString('en-GB', dateFormat)}</td>
            <td>
                <button class="msg-btn" data-action="toggle-message" data-id="${m.id}" data-read="${!m.is_read}">${m.is_read ? 'Mark unread' : 'Mark read'}</button>
                <button class="msg-btn" data-action="delete-message" data-id="${m.id}">Delete</button>
            </td>
        </tr>
    `).join('');
}

async function toggleMessageRead(id, isRead) {
    const { error } = await supabaseClient
        .from('contact_messages').update({ is_read: isRead }).eq('id', id);
    if (error) { alert('Could not update message.'); return; }
    loadMessages();
}

async function deleteMessage(id) {
    if (!confirm('Delete this message?')) return;
    const { error } = await supabaseClient
        .from('contact_messages').delete().eq('id', id);
    if (error) { alert('Could not delete message.'); return; }
    loadMessages();
}

Object.assign(siteActions, {
    'toggle-message': (d) => toggleMessageRead(Number(d.id), d.read === 'true'),
    'delete-message': (d) => deleteMessage(Number(d.id))
});

loadMessages();


// ================= ADD / EDIT TESTIMONIAL =================

document.getElementById('testimonial-form').addEventListener('submit', async (e) => {

    e.preventDefault();

    const name = document.getElementById('name').value;
    const role = document.getElementById('role').value;
    const message = document.getElementById('message').value;
    const imageFile = document.getElementById('testimonial-image').files[0];

    let error;

    if (editingTestimonialId) {

        const updateData = { name, role, message, image_url: currentImageUrl };

        if (imageFile) {
            const uploaded = await uploadImage(imageFile, 'testimonials');
            if (uploaded) updateData.image_url = uploaded;
        }

        const response = await supabaseClient
            .from('testimonials')
            .update(updateData)
            .eq('id', editingTestimonialId);

        error = response.error;

    } else {

        if (!imageFile) { alert('Please select a photo.'); return; }

        const image_url = await uploadImage(imageFile, 'testimonials');
        if (!image_url) { alert('Image upload failed'); return; }

        const response = await supabaseClient
            .from('testimonials')
            .insert([{ name, role, message, image_url }]);

        error = response.error;
    }

    if (error) { alert(error.message); return; }

    alert('Testimonial saved successfully');

    editingTestimonialId = null;
    currentImageUrl = '';

    document.getElementById('testimonial-form').reset();
    document.querySelector('#testimonial-form .submit-btn').innerText = 'Add Testimonial';

    loadTestimonials();
    loadStats();
});


// ================= LOAD TESTIMONIALS =================

async function loadTestimonials() {

    const { data, error } = await supabaseClient
        .from('testimonials')
        .select('*')
        .order('created_at', { ascending: false });

    if (error) { console.error(error); return; }

    const container = document.getElementById('testimonial-list');

    if (!data || data.length === 0) {
        container.innerHTML = '<p style="color:#999;text-align:center;padding:20px;">No testimonials yet.</p>';
        return;
    }

    container.innerHTML = data.map(item => `
        <div class="testimonial-item">
            <div class="testimonial-info">
                <img src="${escapeHtml(item.image_url)}" alt="${escapeHtml(item.name)}">
                <div>
                    <h3 style="font-size:15px;">${escapeHtml(item.name)}</h3>
                    <p style="font-size:13px;color:#888;">${escapeHtml(item.role)}</p>
                    <small style="color:#aaa;">${escapeHtml((item.message || '').substring(0, 60))}...</small>
                </div>
            </div>
            <div class="testimonial-actions">
                <button class="edit-btn" data-action="edit-testimonial" data-id="${item.id}">Edit</button>
                <button class="delete-btn" data-action="delete-testimonial" data-id="${item.id}">Delete</button>
            </div>
        </div>
    `).join('');
}

loadTestimonials();


// ================= EDIT TESTIMONIAL =================

async function editTestimonial(id) {

    const { data, error } = await supabaseClient
        .from('testimonials').select('*').eq('id', id).single();

    if (error) { console.error(error); return; }

    editingTestimonialId = id;
    currentImageUrl = data.image_url;

    document.getElementById('name').value = data.name;
    document.getElementById('role').value = data.role;
    document.getElementById('message').value = data.message;

    document.querySelector('#testimonial-form .submit-btn').innerText = 'Update Testimonial';

    openPanelFor('testimonial-form');
    document.getElementById('testimonial-form').scrollIntoView({ behavior: 'smooth' });
}


// ================= DELETE TESTIMONIAL =================

async function deleteTestimonial(id) {

    if (!confirm('Delete this testimonial?')) return;

    const { error } = await supabaseClient
        .from('testimonials').delete().eq('id', id);

    if (error) { alert(error.message); return; }

    loadTestimonials();
    loadStats();
}


// ================= ADD / EDIT BLOG =================

document.getElementById('blog-form').addEventListener('submit', async (e) => {

    e.preventDefault();

    const title = document.getElementById('blog-title').value;
    const author = document.getElementById('blog-author').value;
    const content = document.getElementById('blog-content').value;
    const imageFile = document.getElementById('blog-image').files[0];

    let error;

    if (editingBlogId) {

        const updateData = { title, author, content, image_url: currentBlogImage };

        if (imageFile) {
            const uploaded = await uploadImage(imageFile, 'blogs');
            if (uploaded) updateData.image_url = uploaded;
        }

        const response = await supabaseClient
            .from('blogs').update(updateData).eq('id', editingBlogId);

        error = response.error;

    } else {

        if (!imageFile) { alert('Please select a cover image.'); return; }

        const image_url = await uploadImage(imageFile, 'blogs');
        if (!image_url) { alert('Image upload failed'); return; }

        const response = await supabaseClient
            .from('blogs').insert([{ title, author, image_url, content }]);

        error = response.error;
    }

    if (error) { alert(error.message); return; }

    alert('Blog saved successfully');

    editingBlogId = null;
    currentBlogImage = '';

    document.getElementById('blog-form').reset();
    document.querySelector('#blog-form .submit-btn').innerText = 'Publish Blog';

    loadBlogs();
    loadStats();
});


// ================= LOAD BLOGS =================

async function loadBlogs() {

    const { data, error } = await supabaseClient
        .from('blogs').select('*').order('created_at', { ascending: false });

    if (error) { console.error(error); return; }

    const container = document.getElementById('blog-list');

    if (!data || data.length === 0) {
        container.innerHTML = '<p style="color:#999;text-align:center;padding:20px;">No blogs yet.</p>';
        return;
    }

    container.innerHTML = data.map(blog => `
        <div class="blog-item">
            <img src="${escapeHtml(blog.image_url)}" alt="${escapeHtml(blog.title)}">
            <h3 style="font-size:15px;margin-bottom:6px;">${escapeHtml(blog.title)}</h3>
            <p style="font-size:13px;color:#888;margin-bottom:4px;"><strong>Author:</strong> ${escapeHtml(blog.author)}</p>
            <p style="font-size:13px;color:#aaa;">${escapeHtml((blog.content || '').substring(0, 100))}...</p>
            <div class="blog-actions">
                <button class="edit-btn" data-action="edit-blog" data-id="${blog.id}">Edit</button>
                <button class="delete-btn" data-action="delete-blog" data-id="${blog.id}">Delete</button>
            </div>
        </div>
    `).join('');
}

loadBlogs();


// ================= EDIT BLOG =================

async function editBlog(id) {

    const { data, error } = await supabaseClient
        .from('blogs').select('*').eq('id', id).single();

    if (error) { console.error(error); return; }

    editingBlogId = id;
    currentBlogImage = data.image_url;

    document.getElementById('blog-title').value = data.title;
    document.getElementById('blog-author').value = data.author;
    document.getElementById('blog-content').value = data.content;

    document.querySelector('#blog-form .submit-btn').innerText = 'Update Blog';

    openPanelFor('blog-form');
    document.getElementById('blog-form').scrollIntoView({ behavior: 'smooth' });
}


// ================= DELETE BLOG =================

async function deleteBlog(id) {

    if (!confirm('Delete this blog post?')) return;

    const { error } = await supabaseClient
        .from('blogs').delete().eq('id', id);

    if (error) { alert(error.message); return; }

    loadBlogs();
    loadStats();
}


// ================= BUTTON ACTIONS =================

Object.assign(siteActions, {
    'edit-testimonial': (d) => editTestimonial(Number(d.id)),
    'delete-testimonial': (d) => deleteTestimonial(Number(d.id)),
    'edit-blog': (d) => editBlog(Number(d.id)),
    'delete-blog': (d) => deleteBlog(Number(d.id))
});
