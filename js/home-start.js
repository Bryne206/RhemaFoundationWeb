// Loaded first on the homepage.

// Password reset and staff invite links can land on the homepage; send them to the admin page.
if (/type=recovery|type=invite|error_code=/.test(location.hash)) {
  location.replace('rhema-admin.html' + location.hash);
}

// Loading screen for the installed app, once per launch (styles are in index.html).
(function () {
  var app = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  try {
    if (!app || sessionStorage.getItem('rhemaSplashShown')) return;
    sessionStorage.setItem('rhemaSplashShown', '1');
  } catch (e) { if (!app) return; }
  var root = document.documentElement;
  root.classList.add('app-splash');
  setTimeout(function () { root.classList.remove('app-splash'); }, 5000);
})();
