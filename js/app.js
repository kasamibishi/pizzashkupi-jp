// Page shell, header, pizza list and footer.
import { LANGS, SIZES, state, init, onChange, t, pick, money, setLang, qtyOf, setQty, count, total, el } from "./store.js";
import { initPicks } from "./picks.js";
import { initSpinner } from "./spinner.js";
import { pizza } from "./pizza.js";
import { fly, countTo, growFrom } from "./motion.js";
import { wireDialog } from "./picks.js";

const $ = (id) => document.getElementById(id);
const menu = $("menu");
const skeleton = $("skeleton");
let toastTimer;

function toast(message) {
  const node = $("toast");
  node.textContent = message;
  node.classList.add("is-visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => node.classList.remove("is-visible"), 2000);
}

export function addPick(item, size) {
  setQty(item.id, size, qtyOf(item.id, size) + 1);
  toast(t("added", { name: pick(item.name), size }));
}

/* Header */
function renderHeader() {
  const { business } = state.data;
  document.documentElement.lang = state.lang;
  document.title = `${business.name} - ${t("title")}`;
  $("langs").setAttribute("aria-label", t("language"));
  for (const button of $("langs").children) {
    button.setAttribute("aria-pressed", String(button.dataset.lang === state.lang));
  }
  $("hours").replaceChildren(...business.hours.flatMap((h) => [
    el("dt", { text: t(h.days) }),
    el("dd", { text: `${h.open} - ${h.close}` }),
  ]));
  $("callText").textContent = t("call", { phone: business.phoneDisplay });
  $("callText").closest("a").href = `tel:${business.phoneLink}`;
  $("deliveryNote").textContent = t("freeDelivery");
  $("mapText").textContent = pick(business.address);
  $("mapLink").href = business.maps;
}

function buildLangs() {
  $("langs").replaceChildren(...LANGS.map((lang) => el("button", {
    type: "button",
    class: "btn",
    "data-lang": lang,
    lang,
    text: lang.toUpperCase(),
    onclick: () => setLang(lang),
  })));
}

/* Pizza list */
// Adds the pick and sends the pizza to the bar, from the picture if it is on screen, else from the button.
function addFromMenu(event, item, size) {
  addPick(item, size);
  const button = event.currentTarget;
  const picture = button.closest(".item").querySelector(".item__img");
  fly(picture, picture.getBoundingClientRect().top >= 0 ? picture : button, $("openPicks"));
}

function priceButton(item, size) {
  return el("button", { type: "button", class: "btn btn--outline price", "data-id": item.id, "data-size": size, onclick: (event) => addFromMenu(event, item, size) },
    el("span", { class: "price__size", text: size }),
    el("span", { class: "price__value", text: money(item.prices[size]) }),
    el("span", { class: "price__count", hidden: "" }),
  );
}

// Shows the view from above; without one (or if it fails to load), the menu picture itself.
function openZoom(name, picture, topSrc) {
  const copy = () => {
    const node = picture.cloneNode(true);
    node.setAttribute("class", "zoom__img");
    return node;
  };
  const large = topSrc
    ? el("img", {
      class: "zoom__img is-loading", src: topSrc, alt: name, width: "720", height: "720",
      onload: () => large.classList.remove("is-loading"), onerror: () => large.replaceWith(copy()),
    })
    : copy();
  $("zoomTitle").textContent = name;
  $("zoomPicture").replaceChildren(large);
  $("zoom").querySelector("[data-close]").textContent = t("close");
  $("zoom").showModal();
  growFrom(large, picture.getBoundingClientRect());
}

function row(item) {
  const name = pick(item.name);
  const body = el("div", { class: "item__text" }, el("h3", { text: name }));
  // Outside Albanian, keep the name the kitchen uses visible too.
  if (name !== item.name.sq) body.append(el("p", { class: "item__alt", lang: "sq", text: item.name.sq }));
  let picture = item.image
    ? el("img", {
      class: "item__img", src: item.image, alt: "", width: "840", height: "420", loading: "lazy",
      onerror: () => { const drawn = pizza(item.toppings, "item__img"); picture.replaceWith(drawn); picture = drawn; },
    })
    : pizza(item.toppings, "item__img");
  const zoom = el("button", { type: "button", class: "item__zoom", "aria-label": t("enlarge", { name }), onclick: () => openZoom(name, picture, item.topImage) }, picture);
  return el("li", { class: "item" },
    body,
    zoom,
    el("div", { class: "item__prices" },
      ...SIZES.filter((s) => item.prices[s] != null).map((s) => priceButton(item, s))));
}

function renderMenu() {
  const categories = state.data.categories.filter((c) => c.items.length);
  if (!categories.length) {
    menu.replaceChildren(el("p", { class: "notice", text: t("emptyMenu") }));
    return;
  }
  menu.replaceChildren(...categories.map((category) => el("section", { class: "category" },
    el("h2", { text: pick(category.name) }),
    el("ul", {}, ...category.items.map(row)),
  )));
}

// Updates counts in place so keyboard focus is not lost.
function renderCounts() {
  for (const button of menu.querySelectorAll(".price")) {
    const item = state.items.get(button.dataset.id);
    const { size } = button.dataset;
    const qty = qtyOf(item.id, size);
    const badge = button.querySelector(".price__count");
    badge.hidden = qty === 0;
    badge.textContent = qty;
    const label = t("add", { name: pick(item.name), size, price: money(item.prices[size]) });
    button.setAttribute("aria-label", qty ? `${label} (${qty})` : label);
  }
}

/* Bottom bar and footer */
function renderChrome() {
  const n = count();
  $("openSpinText").textContent = t("surprise");
  $("openPicksText").textContent = n ? `${t("picks")} (${n})` : t("picks");
  countTo($("openPicksTotal"), total(), (value) => (value ? money(value) : ""));
  const { instagram, facebook } = state.data.business;
  $("social").replaceChildren(...[["Instagram", instagram], ["Facebook", facebook]]
    .filter(([, url]) => url)
    .map(([label, url]) => el("a", { class: "btn btn--ghost", href: url, target: "_blank", rel: "noopener", text: label })));
}

let renderedLang;
function render() {
  if (renderedLang !== state.lang) {
    renderedLang = state.lang;
    renderHeader();
    renderMenu();
  }
  renderCounts();
  renderChrome();
}

// menu.json did not load, so these strings cannot come from it.
function renderError() {
  menu.removeAttribute("aria-busy");
  menu.replaceChildren(el("div", { class: "notice", role: "alert" },
    el("p", {},
      el("span", { lang: "sq", text: "Menuja nuk u ngarkua. " }),
      el("span", { lang: "mk", text: "Менито не се вчита. " }),
      el("span", { lang: "en", text: "The menu did not load." })),
    el("button", { type: "button", class: "btn btn--primary", text: "Provo përsëri / Retry", onclick: load }),
    el("a", { class: "btn btn--outline", href: "tel:+38970945985", text: "070 945 985" }),
  ));
}

let started = false;
async function load() {
  menu.setAttribute("aria-busy", "true");
  menu.replaceChildren(skeleton);
  try {
    const response = await fetch("menu.json", { cache: "no-cache", signal: AbortSignal.timeout?.(10000) }); // missing before iOS 16
    if (!response.ok) throw new Error(`menu.json: ${response.status}`);
    init(await response.json());
    if (!started) {
      started = true;
      buildLangs();
      onChange(render);
      initPicks();
      wireDialog($("zoom"));
      initSpinner(addPick);
    }
    renderedLang = undefined;
    render();
    menu.removeAttribute("aria-busy");
    $("bar").hidden = state.items.size === 0;
  } catch (error) {
    console.error(error);
    renderError();
  }
}

load();
