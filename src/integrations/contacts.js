export function externalUrl(value, hosts) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" &&
      hosts.some(
        (host) => url.hostname === host || url.hostname.endsWith("." + host),
      )
      ? url.href
      : "";
  } catch {
    return "";
  }
}
export function contactLinks(contacts, message) {
  const phone = String(contacts.whatsapp ?? "").replace(/[\s()+-]/g, "");
  return {
    whatsapp: /^\d{7,15}$/.test(phone)
      ? `https://wa.me/${phone}?text=${encodeURIComponent(message)}`
      : "",
    instagram: externalUrl(contacts.instagram, ["instagram.com"]),
    maps: externalUrl(contacts.maps, [
      "2gis.kz",
      "2gis.com",
      "2gis.ru",
      "go.2gis.com",
    ]),
  };
}
