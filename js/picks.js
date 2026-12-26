// "My picks" sheet and the full-screen "show the waiter" view.
import { MAX_QTY, state, onChange, t, pick, money, setQty, clearPicks, count, total, el } from "./store.js";
import { shape } from "./pizza.js";

const $ = (id) => document.getElementById(id);

export function wireDialog(dialog) {
  dialog.addEventListener("click", (event) => {
    // A click on the backdrop targets the dialog itself, outside its box.
    const box = dialog.getBoundingClientRect();
    const outside = event.target === dialog && (event.clientY < box.top || event.clientX < box.left || event.clientX > box.right || event.clientY > box.bottom);
    if (outside || event.target.closest("[data-close]")) dialog.close();
  });
}

function stepper(p, item) {
  const vars = { name: pick(item.name), size: p.size };
  const button = (dir, label, path) => el("button", {
    type: "button", class: "btn btn--outline", "aria-label": t(label, vars), "data-key": `${p.id}|${p.size}|${dir}`,
    onclick: () => setQty(p.id, p.size, p.qty + dir),
  }, shape("svg", { viewBox: "0 0 24 24", class: "icon", "aria-hidden": "true" }, shape("path", { d: path })));
  const plus = button(1, "more", "M5 12h14M12 5v14");
  plus.disabled = p.qty >= MAX_QTY;
  return el("div", { class: "stepper" }, button(-1, "less", "M5 12h14"), el("output", { text: String(p.qty) }), plus);
}

function clearButton() {
  const button = el("button", { type: "button", class: "btn btn--ghost btn--danger btn--block", "data-key": "clear", text: t("clear") });
  let armed;
  button.addEventListener("click", () => {
    if (armed) return clearPicks();
    button.textContent = t("clearConfirm");
    armed = setTimeout(() => { armed = undefined; button.textContent = t("clear"); }, 4000);
  });
  return button;
}

function render() {
  const sheet = $("picksSheet");
  if (!sheet.open) return;
  const focused = document.activeElement?.dataset?.key;
  const fallbackKey = focused?.replace(/\|1$/, "|-1");
  $("picksTitle").textContent = t("picks");
  sheet.querySelector(".sheet__head [data-close]").textContent = t("close");

  if (!count()) {
    $("picksBody").replaceChildren(
      el("p", { class: "empty", text: t("emptyPicks") }),
      el("button", { type: "button", class: "btn btn--primary btn--block", "data-close": "", text: t("backToMenu") }),
    );
  } else {
    const { phoneLink, phoneDisplay } = state.data.business;
    $("picksBody").replaceChildren(
      el("ul", {}, ...state.picks.map((p) => {
        const item = state.items.get(p.id);
        return el("li", { class: "pick" },
          el("div", {},
            el("p", { class: "pick__name", text: `${pick(item.name)} (${p.size})` }),
            el("p", { class: "pick__meta", text: money(item.prices[p.size] * p.qty) })),
          stepper(p, item));
      })),
      el("p", { class: "total" }, el("span", { text: t("total") }), el("span", { text: money(total()) })),
      el("div", { class: "actions" },
        el("button", { type: "button", class: "btn btn--primary btn--block", "data-key": "waiter", text: t("showWaiter"), onclick: openWaiter }),
        el("a", { class: "btn btn--outline btn--block", href: `tel:${phoneLink}`, text: t("call", { phone: phoneDisplay }) }),
        clearButton()),
    );
  }

  // Put focus back on the same control after the list is rebuilt.
  if (focused) {
    const find = (key) => sheet.querySelector(`[data-key="${CSS.escape(key)}"]:not(:disabled)`);
    const target = find(focused) || find(fallbackKey) || sheet.querySelector("[data-close]");
    target.focus();
  }
}

// Always in Albanian: the waiter reads it, whatever language the guest browses in.
function openWaiter() {
  const view = $("waiter");
  $("waiterTitle").textContent = state.data.ui.sq.waiterTitle;
  view.querySelector("[data-close]").textContent = state.data.ui.sq.back;
  $("waiterList").replaceChildren(...state.picks.map((p) => el("li", {},
    el("span", { text: `${p.qty} ×` }),
    el("span", { text: `${state.items.get(p.id).name.sq} (${p.size})` }))));
  $("waiterTotal").textContent = `${state.data.ui.sq.total}: ${money(total(), "sq")}`;
  view.showModal();
}

export function initPicks() {
  wireDialog($("picksSheet"));
  wireDialog($("waiter"));
  $("openPicks").addEventListener("click", () => {
    $("picksSheet").showModal();
    render();
  });
  onChange(render);
}
