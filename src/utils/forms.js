/**
 * Stops a form from reloading the page. Used by design-generated forms that are
 * not wired to a service yet.
 * @param {React.FormEvent} event
 */
export function preventSubmit(event) {
  event.preventDefault();
}
