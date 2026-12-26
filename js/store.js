// Language, menu data and "My picks". Storage may be blocked, so every access is guarded.
export const LANGS = ["sq", "mk", "en"];
export const SIZES = ["S", "M"];
const PICKS_KEY = "shkupi.picks";
const LANG_KEY = "shkupi.lang";
export const MAX_QTY = 99;

export const state = { data: null, lang: "sq", picks: [], items: new Map() };
const listeners = new Set();

function read(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}
function write(key, value) {
  try { localStorage.setItem(key, value); } catch { /* picks stay in memory */ }
}
function emit() { listeners.forEach((fn) => fn()); }
export function onChange(fn) { listeners.add(fn); }

export function t(key, vars = {}) {
  const text = state.data.ui[state.lang]?.[key] ?? state.data.ui.sq[key] ?? key;
  return text.replace(/\{(\w+)\}/g, (_, name) => vars[name] ?? "");
}
export const pick = (names, lang = state.lang) => names[lang] || names.sq;
export const money = (value, lang = state.lang) => `${value} ${pick(state.data.currency, lang)}`;

export function init(data) {
  state.data = data;
  state.items = new Map(data.categories.flatMap((c) => c.items).map((i) => [i.id, i]));
  const lang = read(LANG_KEY);
  state.lang = LANGS.includes(lang) ? lang : "sq";
  state.picks = loadPicks();
}

// Drops anything that no longer matches the menu (removed pizza, edited or corrupted storage).
function loadPicks() {
  let saved;
  try { saved = JSON.parse(read(PICKS_KEY) || "[]"); } catch { return []; }
  if (!Array.isArray(saved)) return [];
  const seen = new Set();
  return saved.filter((p) => {
    const item = state.items.get(p?.id);
    const key = `${p?.id}|${p?.size}`;
    const ok = item && SIZES.includes(p.size) && item.prices[p.size] != null &&
      Number.isInteger(p.qty) && p.qty >= 1 && p.qty <= MAX_QTY && !seen.has(key);
    seen.add(key);
    return ok;
  }).map(({ id, size, qty }) => ({ id, size, qty }));
}

export function setLang(lang) {
  state.lang = lang;
  write(LANG_KEY, lang);
  emit();
}

export function qtyOf(id, size) {
  return state.picks.find((p) => p.id === id && p.size === size)?.qty ?? 0;
}

export function setQty(id, size, qty) {
  const next = Math.min(MAX_QTY, Math.max(0, qty));
  const index = state.picks.findIndex((p) => p.id === id && p.size === size);
  if (next === 0) {
    if (index >= 0) state.picks.splice(index, 1);
  } else if (index >= 0) {
    state.picks[index].qty = next;
  } else {
    state.picks.push({ id, size, qty: next });
  }
  write(PICKS_KEY, JSON.stringify(state.picks));
  emit();
}

export function clearPicks() {
  state.picks = [];
  write(PICKS_KEY, "[]");
  emit();
}

export const count = () => state.picks.reduce((sum, p) => sum + p.qty, 0);
export const total = () => state.picks.reduce((sum, p) => sum + state.items.get(p.id).prices[p.size] * p.qty, 0);

export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key === "class") node.className = value;
    else if (key === "text") node.textContent = value;
    else if (key.startsWith("on")) node.addEventListener(key.slice(2), value);
    else node.setAttribute(key, value);
  }
  node.append(...children);
  return node;
}
