import "./style.css";
import { site } from "./config/site.js";
import { categories, dishes, menuTypes, promotions } from "./data/menu.js";
import { translations } from "./data/translations.js";
import { createJsonStorage } from "./integrations/storage.js";
import { contactLinks } from "./integrations/contacts.js";
import { escapeHtml as e, photo, contact } from "./components/view.js";
import { configureMotion, observeMenu } from "./animations/motion.js";
import QRCode from "qrcode";

const storage = createJsonStorage(site.id);
const readyLanguages = site.languages.filter(
  (lang) =>
    translations[lang] &&
    [...menuTypes, ...categories, ...dishes].every((item) => item.name[lang]) &&
    dishes.every((item) => item.description[lang] && item.ingredients[lang]) &&
    site.about[lang],
);
let language = storage.get("language", site.defaultLanguage);
if (!readyLanguages.includes(language)) language = readyLanguages[0] ?? "ru";
let type = menuTypes[0]?.id;
let mode =
  site.features.grid && storage.get("mode") === "grid" ? "grid" : "list";
let page = "menu";
let query = "";
let cart = reconcile(storage.get("selection", {}));
let cleanup = () => {};
let opener;
let modalVersion = 0;
const app = document.querySelector("#app");
const scrollBehavior = () =>
  matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth";
const t = (key) => translations[language][key];
const localized = (value) =>
  value?.[language] ?? value?.[site.defaultLanguage] ?? "";
const money = (value) =>
  new Intl.NumberFormat(language === "kz" ? "kk-KZ" : language).format(value) +
  " ₸";
function findDish(id) {
  return dishes.find((dish) => dish.id === id);
}
const total = () =>
  Object.entries(cart).reduce(
    (sum, [id, count]) => sum + findDish(id).price * count,
    0,
  );
const count = () => Object.values(cart).reduce((sum, value) => sum + value, 0);
function reconcile(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return Object.fromEntries(
    Object.entries(value)
      .filter(
        ([id, quantity]) =>
          findDish(id) && Number.isInteger(quantity) && quantity > 0,
      )
      .map(([id, quantity]) => [id, Math.min(quantity, 99)]),
  );
}
function save(key, value) {
  if (!storage.set(key, value)) announce(t("storage"));
}
function announce(message) {
  const status = document.querySelector("#status");
  if (status) status.textContent = message;
}
for (const [key, value] of Object.entries(site.theme)) {
  document.documentElement.style.setProperty(
    "--" + key,
    key === "background" ? `url("${value}")` : value,
  );
}
configureMotion(site.features.lightRays);
storage.set("selection", cart);
function links() {
  return contactLinks(site.contacts, t("reserve"));
}
function render() {
  cleanup();
  document.documentElement.lang = language === "kz" ? "kk" : language;
  document.title = site.name + " · " + t("menu");
  const contacts = links();
  app.innerHTML = `<a class="skip" href="#content">${t("menu")}</a>
  <div class="shell">
    <header>
      ${site.designer?.name ? `<p class="designer-signature"><span>${e(site.designer.name)}</span>${site.designer.role ? `<span class="designer-role">${e(site.designer.role)}</span>` : ""}${site.designer.tagline ? `<span class="designer-tagline">${e(site.designer.tagline)}</span>` : ""}</p>` : ""}
      <div class="brand-row">
        <div class="restaurant-profile">
          <button class="profile-avatar" data-page="about" aria-label="${t("about")} · ${e(site.name)}">
            <span class="profile-monogram" aria-hidden="true">${e(site.initials || site.name.trim().split(/\s+/).slice(0, 2).map(word => Array.from(word)[0]?.toLocaleUpperCase()).join(""))}</span>
            ${site.logo ? `<img src="${e(site.logo)}" alt="">` : ""}
          </button>
          <div class="profile-info">
            <a class="brand" href="./">${e(site.name)}</a>
            <button class="profile-address" data-page="location">${e(localized(site.address) || t("profileAddress"))}<span aria-hidden="true">↗</span></button>
          </div>
        </div>
        <label class="language"><span class="sr-only">Language</span><select id="language">${readyLanguages.map((lang) => `<option value="${lang}" ${lang === language ? "selected" : ""}>${lang.toUpperCase()}</option>`).join("")}</select></label>
      </div>
      <nav class="pages" aria-label="${t("menu")}">${["menu", "about", "location", ...(promotions.length ? ["offers"] : [])].map((key) => `<button data-page="${key}" aria-current="${page === key ? "page" : "false"}">${t(key)}</button>`).join("")}</nav>
      <div class="contacts">${contact("WhatsApp", contacts.whatsapp, t("unset"))}${contact("Instagram", contacts.instagram, t("unset"))}${contact("2ГИС", contacts.maps, t("unset"))}</div>
      ${Object.values(contacts).some((value) => !value) ? `<p class="setup-note">${t("unset")}</p>` : ""}
    </header>
    <main id="content" tabindex="-1">${
      page === "menu"
        ? `
      <div class="menu-intro"><p class="eyebrow">${t("demo")}</p><div class="intro-row"><h1>${t("menu")}</h1>
      <div class="view-switch" aria-label="${t("menu")}">${["list", ...(site.features.grid ? ["grid"] : [])].map((value) => `<button data-mode="${value}" aria-pressed="${mode === value}" aria-label="${t(value)}">${value === "list" ? "☰" : "⊞"}</button>`).join("")}</div></div></div>
      <div class="search-box"><span aria-hidden="true">⌕</span><input id="search" type="search" value="${e(query)}" placeholder="${t("search")}" aria-label="${t("search")}"></div>
      <div class="menu-tools"><div class="type-tabs">${menuTypes.map((item) => `<button data-type="${e(item.id)}" aria-pressed="${type === item.id}">${e(localized(item.name))}</button>`).join("")}</div><nav id="categories" class="categories" aria-label="${t("menu")}"></nav></div>
      <div id="results"></div>
    `
        : infoPage()
    }</main>
    <footer><span>${e(site.name)}</span>${site.features.qr ? `<button data-action="qr">${t("qr")} ↗</button>` : ""}</footer>
  </div>
  <div class="choice-dock"><div class="dock-inner"><button data-action="cart"><span>${t("choice")} <b id="count">${count()}</b></span><strong id="total">${money(total())} <span aria-hidden="true">↗</span></strong></button><button class="back-top" data-action="top" aria-label="${t("top")}">↑</button></div></div>
  <dialog id="modal" aria-labelledby="modal-title"><button class="close" data-action="close" aria-label="${t("close")}">×</button><div id="modal-body"></div></dialog><p id="status" class="sr-only" role="status"></p>`;
  if (page === "menu") renderResults();
  document.querySelector("#modal").addEventListener("close", () => {
    modalVersion++;
    opener?.focus();
  });
}
function infoPage() {
  if (page === "about")
    return `<section class="info"><p class="eyebrow">${t("demo")}</p><h1>${t("about")}</h1><p>${e(localized(site.about))}</p>${site.aboutImages.map((path) => photo(path, t("photo"))).join("")}</section>`;
  if (page === "location")
    return `<section class="info"><h1>${t("location")}</h1><p>${e(localized(site.address) || t("address"))}</p><p>${e(localized(site.hours) || t("hours"))}</p>${contact(t("route"), links().maps, t("unset"))}</section>`;
  return `<section class="info"><h1>${t("offers")}</h1>${promotions.map((offer) => `<article><h2>${e(localized(offer.name))}</h2><p>${e(localized(offer.description))}</p></article>`).join("")}</section>`;
}
function renderResults() {
  cleanup();
  const search = query.trim().toLocaleLowerCase();
  const matched = dishes.filter((dish) =>
    [dish.name, dish.description, dish.ingredients].some((value) =>
      localized(value).toLocaleLowerCase().includes(search),
    ),
  );
  const visible = categories.filter(
    (category) =>
      category.type === type &&
      matched.some((dish) => dish.category === category.id),
  );
  document.querySelector("#categories").innerHTML = visible
    .map(
      (category) =>
        `<button data-category="${e(category.id)}">${e(localized(category.name))}</button>`,
    )
    .join("");
  document.querySelector("#results").innerHTML = visible.length
    ? visible
        .map(
          (category) =>
            `<section class="menu-section" id="category-${e(category.id)}" data-category="${e(category.id)}"><div class="section-title"><h2>${e(localized(category.name))}</h2></div><div class="dishes ${mode}">${matched
              .filter((dish) => dish.category === category.id)
              .map(card)
              .join("")}</div></section>`,
        )
        .join("")
    : `<p class="empty">${t("empty")}</p>`;
  cleanup = observeMenu((id) => {
    document.querySelectorAll("#categories button").forEach((button) => {
      const active = button.dataset.category === id;
      if (active && button.getAttribute("aria-current") !== "true") {
        const nav = button.parentElement;
        nav.scrollTo({
          left:
            button.offsetLeft -
            nav.offsetLeft -
            nav.clientWidth / 2 +
            button.clientWidth / 2,
          behavior: scrollBehavior(),
        });
      }
      button.setAttribute("aria-current", String(active));
    });
  });
}
function card(dish) {
  return `<article class="dish"><button class="dish-open" data-dish="${e(dish.id)}" aria-label="${t("details")} · ${e(localized(dish.name))}">${photo(dish.image, t("photo"))}<span class="dish-text"><strong>${e(localized(dish.name))}</strong><span class="description">${e(localized(dish.description))}</span></span></button><div class="dish-bottom"><span class="price">${money(dish.price)}</span><button class="add" data-add="${e(dish.id)}" aria-label="${t("add")} · ${e(localized(dish.name))}">${cart[dish.id] || "+"}</button></div></article>`;
}
function showModal(html) {
  const dialog = document.querySelector("#modal");
  if (!dialog.open) opener = document.activeElement;
  modalVersion++;
  document.querySelector("#modal-body").innerHTML = html;
  document.querySelector("#modal-body h2")?.setAttribute("id", "modal-title");
  if (!dialog.open) dialog.showModal();
}
function showDish(id) {
  const dish = findDish(id);
  showModal(
    `<div class="detail">${photo(dish.image, t("photo"))}<p class="eyebrow">${t("demo")}</p><h2>${e(localized(dish.name))}</h2><p>${e(localized(dish.description))}</p><h3>${t("ingredients")}</h3><p>${e(localized(dish.ingredients))}</p>${dish.weight ? `<p>${t("weight")} · ${e(dish.weight)}</p>` : ""}<h3>${t("allergens")}</h3><p>${e(localized(dish.allergens) || t("unknown"))}</p><button class="primary" data-add="${e(id)}">${t("add")} · ${money(dish.price)}</button></div>`,
  );
}
function cartText() {
  return (
    Object.entries(cart)
      .map(
        ([id, quantity]) =>
          `${localized(findDish(id).name)} × ${quantity} — ${money(findDish(id).price * quantity)}`,
      )
      .join("\n") + `\n${t("total")}: ${money(total())}`
  );
}
function showCart() {
  showModal(
    `<h2>${t("choice")}</h2><p class="muted">${t("note")}</p>${
      count()
        ? Object.entries(cart)
            .map(
              ([id, quantity]) =>
                `<div class="cart-row"><div><strong>${e(localized(findDish(id).name))}</strong><p>${money(findDish(id).price * quantity)}</p></div><div class="stepper"><button data-delta="-1" data-id="${id}" aria-label="${t("remove")} · ${e(localized(findDish(id).name))}">−</button><span aria-label="${t("quantity")}">${quantity}</span><button data-delta="1" data-id="${id}" aria-label="${t("add")} · ${e(localized(findDish(id).name))}" ${quantity >= 99 ? "disabled" : ""}>+</button></div></div>`,
            )
            .join("") +
          `<p class="cart-total">${t("total")} <strong>${money(total())}</strong></p><button class="primary" data-action="copy">${t("copy")}</button><textarea id="copy-fallback" readonly hidden aria-label="${t("choice")}"></textarea>`
        : `<p class="empty">${t("emptyChoice")}</p>`
    }`,
  );
}
function changeQuantity(id, delta) {
  if (!findDish(id)) return;
  cart[id] = Math.min(99, Math.max(0, (cart[id] ?? 0) + delta));
  if (!cart[id]) delete cart[id];
  save("selection", cart);
  document.querySelector("#count").textContent = count();
  document.querySelector("#total").textContent = money(total()) + " ↗";
  document.querySelectorAll(".add").forEach((button) => {
    button.textContent = cart[button.dataset.add] || "+";
  });
  announce(t("choice") + " · " + count());
}
async function showQr() {
  let url;
  try {
    url = new URL(site.menuUrl);
    if (
      url.protocol !== "https:" ||
      url.username ||
      url.password ||
      ["localhost", "127.0.0.1"].includes(url.hostname)
    )
      throw Error();
  } catch {
    showModal(`<h2>${t("qr")}</h2><p>${t("qrHint")}</p>`);
    return;
  }
  showModal(
    `<h2>${t("qr")}</h2><div id="qr-image"></div><p>${e(url.href)}</p><div class="qr-actions"><a id="qr-download" class="primary" download="menu-qr.svg">${t("download")}</a><button data-action="print">${t("print")}</button></div>`,
  );
  const version = modalVersion;
  const svg = await QRCode.toString(url.href, {
    type: "svg",
    margin: 4,
    errorCorrectionLevel: "M",
    width: 1024,
  });
  if (version !== modalVersion) return;
  document.querySelector("#qr-image").innerHTML = svg;
  document.querySelector("#qr-download").href =
    "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}
app.addEventListener("input", (event) => {
  if (event.target.id === "search") {
    query = event.target.value;
    renderResults();
  }
});
app.addEventListener("change", (event) => {
  if (event.target.id === "language") {
    language = event.target.value;
    save("language", language);
    render();
  }
});
app.addEventListener(
  "error",
  (event) => {
    if (event.target.tagName === "IMG") {
      event.target.hidden = true;
      event.target.parentElement.classList.add("image-failed");
    }
  },
  true,
);
app.addEventListener("click", async (event) => {
  const button = event.target.closest("button,[data-page]");
  if (!button || button.disabled) return;
  const data = button.dataset;
  if (data.page) {
    page = data.page;
    query = "";
    render();
    window.scrollTo(0, 0);
  }
  if (data.mode) {
    mode = data.mode;
    save("mode", mode);
    render();
  }
  if (data.type) {
    type = data.type;
    renderResults();
    document
      .querySelectorAll("[data-type]")
      .forEach((tab) =>
        tab.setAttribute("aria-pressed", String(tab.dataset.type === type)),
      );
    window.scrollTo({
      top: document.querySelector(".menu-intro").offsetTop,
      behavior: scrollBehavior(),
    });
  }
  if (data.category && !button.closest(".menu-section"))
    document
      .getElementById("category-" + data.category)
      ?.scrollIntoView({ behavior: scrollBehavior() });
  if (data.dish) showDish(data.dish);
  if (data.add) {
    changeQuantity(data.add, 1);
    button.classList.remove("bump");
    void button.offsetWidth;
    button.classList.add("bump");
  }
  if (data.delta) {
    const id = data.id;
    changeQuantity(id, Number(data.delta));
    showCart();
    const next = [...document.querySelectorAll("[data-delta]")].find(
      (control) =>
        control.dataset.id === id && control.dataset.delta === data.delta,
    );
    (next ?? document.querySelector("#modal .close")).focus();
  }
  if (data.action === "close") document.querySelector("#modal").close();
  if (data.action === "cart") showCart();
  if (data.action === "top")
    window.scrollTo({ top: 0, behavior: scrollBehavior() });
  if (data.action === "qr") await showQr();
  if (data.action === "print") window.print();
  if (data.action === "copy") {
    try {
      await navigator.clipboard.writeText(cartText());
      announce(t("copied"));
      button.textContent = t("copied");
    } catch {
      const field = document.querySelector("#copy-fallback");
      field.hidden = false;
      field.value = cartText();
      field.focus();
      field.select();
      announce(t("copyFailed"));
    }
  }
});
render();
