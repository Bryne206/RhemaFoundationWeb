// ================= STAFF (admin only) =================
// Invite staff, turn accounts on/off, remove them. Uses the invite-staff edge
// function because creating a login needs the service role.

const staffInviteForm = document.getElementById('staff-invite-form');

async function loadStaff() {
    const tbody = document.getElementById('staff-list');
    if (!tbody) return;

    const { data, error } = await supabaseClient
        .from('staff')
        .select('user_id, slug, full_name, role_title, active, created_at, like_count')
        .order('created_at', { ascending: true });

    if (error) {
        tbody.innerHTML = `<tr><td colspan="5" class="empty-state">Could not load staff.</td></tr>`;
        return;
    }

    const badge = document.getElementById('staff-badge');
    if (badge) badge.textContent = `${data.filter((m) => m.active).length} active`;

    if (!data.length) {
        tbody.innerHTML = `<tr><td colspan="5" class="empty-state">No staff yet. Invite someone above.</td></tr>`;
        return;
    }

    tbody.innerHTML = data.map((m) => `
        <tr>
            <td>${escapeHtml(m.full_name)}${m.like_count ? `<br><small style="color:#888;">♥ ${m.like_count}</small>` : ''}</td>
            <td>${escapeHtml(m.role_title) || '<span style="color:#aaa;">—</span>'}</td>
            <td><a href="staff-member.html?s=${encodeURIComponent(m.slug)}" target="_blank" rel="noopener">View</a></td>
            <td>${m.active ? '<span class="status-badge">Active</span>' : '<span style="color:#999;font-size:12px;">Turned off</span>'}</td>
            <td>
                <button class="msg-btn" onclick="setStaffActive('${m.user_id}', ${!m.active})">${m.active ? 'Turn off' : 'Turn on'}</button>
                <button class="msg-btn" onclick="removeStaff('${m.user_id}')">Remove</button>
            </td>
        </tr>
    `).join('');
}

staffInviteForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = staffInviteForm.querySelector('button[type="submit"]');
    btn.disabled = true;
    btn.textContent = 'Sending...';

    const { data, error } = await supabaseClient.functions.invoke('invite-staff', {
        body: {
            email: document.getElementById('staff-email').value.trim(),
            full_name: document.getElementById('staff-name').value.trim(),
            role_title: document.getElementById('staff-role').value.trim(),
            redirect_to: window.location.origin + '/rhema-admin.html'
        }
    });

    btn.disabled = false;
    btn.textContent = 'Send invite';

    if (error || !data?.ok) {
        let message = data?.error;
        if (!message && error?.context?.json) {
            message = (await error.context.json().catch(() => null))?.error;
        }
        alert(message || 'Could not send the invite.');
        return;
    }

    alert('Invite sent.');
    staffInviteForm.reset();
    loadStaff();
});

async function setStaffActive(userId, active) {
    const { error } = await supabaseClient.from('staff').update({ active }).eq('user_id', userId);
    if (error) { alert('Could not update this staff member.'); return; }
    loadStaff();
}

async function removeStaff(userId) {
    if (!confirm('Remove this staff member? They lose access and their page comes down. Their blog posts stay.')) return;
    const { error } = await supabaseClient.from('staff').delete().eq('user_id', userId);
    if (error) { alert('Could not remove this staff member.'); return; }
    loadStaff();
}

window.setStaffActive = setStaffActive;
window.removeStaff = removeStaff;

loadStaff();
