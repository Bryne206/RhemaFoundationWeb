
// ================= CHECK EXISTING SESSION =================

async function checkSession() {

    const { data } = await supabaseClient.auth.getSession();

    if (data.session) {

        window.location.href = 'dashboard.html';

    }

}

checkSession();


// ================= LOGIN =================

const loginForm = document.getElementById('login-form');

const errorMessage = document.getElementById('error-message');

if (new URLSearchParams(window.location.search).has('denied')) {

    errorMessage.innerText = 'This account does not have admin access.';

}

loginForm.addEventListener('submit', async (e) => {

    e.preventDefault();

    errorMessage.innerText = '';

    const email = document.getElementById('email').value;

    const password = document.getElementById('password').value;

    const { data, error } = await supabaseClient.auth.signInWithPassword({

        email,
        password

    });

    if (error) {

        errorMessage.innerText = error.message;

        return;

    }

    window.location.href = 'dashboard.html';

});

