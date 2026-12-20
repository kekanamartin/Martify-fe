/** Lets code outside the router (contexts, toasts) move to another page. App.jsx connects it to the router. */
let go = null;

export function setNavigator(fn) {
  go = fn;
}

export function navigateTo(path, options) {
  if (go) go(path, options);
  else window.location.assign(path);
}
