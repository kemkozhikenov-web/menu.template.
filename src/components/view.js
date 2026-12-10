export const escapeHtml = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (char) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        char
      ],
  );
export function photo(path, label) {
  return `<span class="photo">${path ? `<img src="${escapeHtml(path)}" alt="${escapeHtml(label)}" loading="lazy">` : ""}<span class="photo-label">${escapeHtml(label)}</span></span>`;
}
export function contact(label, href, hint) {
  return href
    ? `<a class="contact" href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">${label}<span aria-hidden="true">↗</span></a>`
    : `<button class="contact" disabled title="${escapeHtml(hint)}">${label}<span aria-hidden="true">↗</span></button>`;
}
