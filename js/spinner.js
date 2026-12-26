// "Surprise me": a pizza cut into one slice per menu item.
import { SIZES, state, onChange, t, pick, money, qtyOf, el } from "./store.js";
import { wireDialog } from "./picks.js";
import { wheel } from "./pizza.js";

const $ = (id) => document.getElementById(id);

let items = [];
let rotation = 0;
let winner = null;
let frame = 0;
let fallback = 0;
let spinning = false;
let onAdd;

function drawWheel() {
  items = [...state.items.values()];
  wheel($("wheel"), items);
}

function setRotation(value) {
  rotation = value;
  $("wheel").style.transform = `rotate(${value}deg)`;
}

const underPointer = () => items[Math.floor((((-rotation % 360) + 360) % 360) / (360 / items.length))];

function renderResult() {
  const name = $("spinName");
  name.textContent = winner ? pick(winner.name) : t("spinHint");
  name.classList.toggle("is-result", Boolean(winner));
  $("spinActions").replaceChildren(...(winner ? SIZES.filter((s) => winner.prices[s] != null).map(addButton) : []));
  $("spinButton").textContent = winner ? t("spinAgain") : t("spin");
}

function addButton(size) {
  const label = () => {
    const qty = qtyOf(winner.id, size);
    const text = t("addSize", { size, price: money(winner.prices[size]) });
    return qty ? `${text} (${qty})` : text;
  };
  const button = el("button", { type: "button", class: "btn btn--outline", "data-size": size, text: label() });
  button.addEventListener("click", () => {
    onAdd(winner, size);
    button.textContent = label();
    $("spinAnnounce").textContent = t("added", { name: pick(winner.name), size });
  });
  return button;
}

function stop() {
  cancelAnimationFrame(frame);
  clearTimeout(fallback);
  spinning = false;
  $("spinButton").disabled = false;
}

function spin() {
  if (spinning || !items.length) return;
  const index = Math.floor(Math.random() * items.length);
  const step = 360 / items.length;
  const from = rotation % 360;
  // Bring the middle of the chosen slice under the pointer, after four turns.
  const offset = (((-(index + 0.5) * step - from) % 360) + 360) % 360;
  const to = from + 4 * 360 + offset;

  const finish = () => {
    stop();
    setRotation(to);
    winner = items[index];
    renderResult();
    $("spinAnnounce").textContent = pick(winner.name);
  };

  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return finish();

  spinning = true;
  winner = null;
  $("spinButton").disabled = true;
  $("spinActions").replaceChildren();
  $("spinName").classList.remove("is-result");
  const duration = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--dur-spin")) || 1400;
  const start = performance.now();
  const tick = (now) => {
    const progress = Math.min(1, Math.max(0, (now - start) / duration));
    setRotation(from + (to - from) * (1 - (1 - progress) ** 3));
    $("spinName").textContent = pick(underPointer().name);
    if (progress < 1) frame = requestAnimationFrame(tick);
    else finish();
  };
  frame = requestAnimationFrame(tick);
  // Animation frames pause in background tabs; this still delivers a result.
  fallback = setTimeout(finish, duration + 200);
}

function renderLabels() {
  $("spinTitle").textContent = t("surprise");
  $("spinSheet").querySelector("[data-close]").textContent = t("close");
  if (!spinning) renderResult();
}

export function initSpinner(addPick) {
  onAdd = addPick;
  const sheet = $("spinSheet");
  wireDialog(sheet);
  sheet.addEventListener("close", stop);
  $("spinButton").addEventListener("click", spin);
  $("openSpin").addEventListener("click", () => {
    drawWheel();
    setRotation(rotation);
    renderLabels();
    sheet.showModal();
  });
  // Picks changes must not rebuild the result buttons, or focus is lost.
  let lang = state.lang;
  onChange(() => {
    if (sheet.open && lang !== state.lang) renderLabels();
    lang = state.lang;
  });
}
