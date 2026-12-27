// Loaded first on the admin and staff pages.
// The installed app always starts on the homepage. If it opens straight on an
// admin page (for example an older install made from the dashboard), go home.
(function () {
  var app = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  try {
    if (app && !sessionStorage.getItem('rhemaAppStarted')) { location.replace('/?source=app'); return; }
    sessionStorage.setItem('rhemaAppStarted', '1');
  } catch (e) {}
})();
