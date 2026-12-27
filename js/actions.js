// Runs the function behind any element with data-action="name".
// The site's security policy blocks inline onclick="" code, so buttons name an
// action here instead. Pages register theirs with: Object.assign(siteActions, { name: fn }).
// Each function receives the element's data-* values and the element itself.

const siteActions = {};

document.addEventListener('click', (event) => {
  const el = event.target.closest('[data-action]');
  if (!el || !Object.hasOwn(siteActions, el.dataset.action)) return;
  event.preventDefault();
  siteActions[el.dataset.action](el.dataset, el);
});
