// ================= ELEMENTS =================

const loginForm = document.getElementById('login-form');
const forgotForm = document.getElementById('forgot-form');
const resetForm = document.getElementById('reset-form');
const errorMessage = document.getElementById('error-message');
const infoMessage = document.getElementById('info-message');

// Arriving from a password reset email (type=recovery) or a staff invite
// email (type=invite): ask for a new password before going on.
const inviting = window.location.hash.includes('type=invite');
let recovering = inviting || window.location.hash.includes('type=recovery');

function showForm(form) {
    [loginForm, forgotForm, resetForm].forEach((f) => { f.hidden = f !== form; });
    errorMessage.innerText = '';
    infoMessage.innerText = '';
}

if (recovering) showForm(resetForm);
if (inviting) {
    const heading = resetForm.querySelector('h2, h3, p');
    if (heading) heading.textContent = 'Welcome to Rhema. Choose a password for your staff account.';
}

// Admins go to the full dashboard, staff to their own one.
async function goToDashboard() {
    const { data: role, error } = await supabaseClient.rpc('my_role');
    if (error || role === 'admin') {
        // On error, let the dashboard run its own admin check.
        window.location.href = 'dashboard.html';
    } else if (role === 'staff') {
        window.location.href = 'staff.html';
    } else {
        await supabaseClient.auth.signOut();
        showForm(loginForm);
        errorMessage.innerText = 'This account does not have access.';
    }
}

const hashParams = new URLSearchParams(window.location.hash.slice(1));
if (hashParams.get('error_description')) {
    errorMessage.innerText = hashParams.get('error_description').replace(/\+/g, ' ') +
        '. Use "Forgot password?" to get a new link.';
}

if (new URLSearchParams(window.location.search).has('denied')) {
    errorMessage.innerText = 'This account does not have access.';
}


// ================= SESSION / RECOVERY =================

supabaseClient.auth.onAuthStateChange((event) => {
    if (event === 'PASSWORD_RECOVERY') {
        recovering = true;
        showForm(resetForm);
    }
});

async function checkSession() {
    const { data } = await supabaseClient.auth.getSession();
    if (data.session && !recovering) {
        goToDashboard();
    }
}

checkSession();


// ================= LOGIN =================

loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    errorMessage.innerText = '';

    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;

    const { error } = await supabaseClient.auth.signInWithPassword({ email, password });

    if (error) {
        errorMessage.innerText = error.message;
        return;
    }

    goToDashboard();
});


// ================= FORGOT PASSWORD =================

document.getElementById('show-forgot').addEventListener('click', () => {
    document.getElementById('forgot-email').value = document.getElementById('email').value;
    showForm(forgotForm);
});

document.getElementById('back-to-login').addEventListener('click', () => showForm(loginForm));

forgotForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    errorMessage.innerText = '';
    infoMessage.innerText = '';

    const email = document.getElementById('forgot-email').value.trim();
    const redirectTo = window.location.origin + window.location.pathname;

    const { error } = await supabaseClient.auth.resetPasswordForEmail(email, { redirectTo });

    if (error) {
        errorMessage.innerText = error.message;
        return;
    }

    // Same message whether or not the email has an account.
    infoMessage.innerText = 'If that email has an account, a reset link is on its way. Check your inbox and spam folder.';
});


// ================= SET NEW PASSWORD =================

resetForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    errorMessage.innerText = '';

    const password = document.getElementById('new-password').value;
    const confirm = document.getElementById('confirm-password').value;

    if (password !== confirm) {
        errorMessage.innerText = 'The two passwords do not match.';
        return;
    }

    const { error } = await supabaseClient.auth.updateUser({ password });

    if (error) {
        errorMessage.innerText = error.message;
        return;
    }

    recovering = false;
    history.replaceState(null, '', window.location.pathname);
    infoMessage.innerText = 'Password saved. Taking you to your dashboard...';
    setTimeout(goToDashboard, 1200);
});
