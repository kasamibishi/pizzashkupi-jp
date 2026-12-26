// Feedback animations. Each one is skipped, with the end state shown at once, under reduced motion.
const EASE = "cubic-bezier(0.2, 0.8, 0.2, 1)";

export const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

// A copy of the pizza arcs from its place on the menu into the "My picks" button.
export function fly(source, origin, target) {
  if (reducedMotion() || !source.animate) return;
  // Always the pizza, starting at the centre of "origin" (the button, if the picture has scrolled away).
  const box = origin.getBoundingClientRect();
  const shown = source.getBoundingClientRect();
  const width = Math.min(shown.width, 192);
  const height = shown.height * (width / shown.width);
  const from = { left: box.left + (box.width - width) / 2, top: box.top + (box.height - height) / 2, width, height };
  const to = target.getBoundingClientRect();
  const ghost = source.cloneNode(true);
  ghost.classList.add("ghost");
  Object.assign(ghost.style, { left: `${from.left}px`, top: `${from.top}px`, width: `${from.width}px`, height: `${from.height}px` });
  document.body.append(ghost);

  const dx = to.left + to.width / 2 - (from.left + from.width / 2);
  const dy = to.top + to.height / 2 - (from.top + from.height / 2);
  ghost.animate([
    { transform: "translate(0, 0) scale(1) rotate(0deg)", opacity: 1 },
    { transform: `translate(${dx * 0.4}px, ${dy * 0.4 - 72}px) scale(0.7) rotate(120deg)`, opacity: 1, offset: 0.45 },
    { transform: `translate(${dx}px, ${dy}px) scale(0.2) rotate(280deg)`, opacity: 0.4 },
  ], { duration: 520, easing: "cubic-bezier(0.4, 0, 0.6, 1)", fill: "forwards" });

  // A timer rather than the finish event, which does not fire in a background tab.
  setTimeout(() => {
    ghost.remove();
    target.animate([{ transform: "scale(1)" }, { transform: "scale(1.06)" }, { transform: "scale(1)" }], { duration: 200, easing: EASE });
  }, 520);
}

// Rolls a number from its last value to the new one.
const running = new WeakMap();
export function countTo(node, value, format) {
  const previous = running.get(node);
  if (previous) { cancelAnimationFrame(previous.frame); clearTimeout(previous.timer); }
  const from = previous ? previous.shown : Number(node.dataset.value ?? value);
  const state = { shown: from };
  const done = () => {
    cancelAnimationFrame(state.frame);
    clearTimeout(state.timer);
    running.delete(node);
    node.dataset.value = value;
    node.textContent = format(value);
  };
  if (from === value || reducedMotion()) return done();

  const start = performance.now();
  const tick = (now) => {
    const progress = Math.min(1, Math.max(0, (now - start) / 360));
    state.shown = Math.round(from + (value - from) * (1 - (1 - progress) ** 3));
    node.textContent = format(state.shown);
    if (progress < 1) state.frame = requestAnimationFrame(tick);
    else done();
  };
  running.set(node, state);
  state.frame = requestAnimationFrame(tick);
  state.timer = setTimeout(done, 460);
}

// Grows an element out of the rectangle it was opened from.
export function growFrom(node, from) {
  if (reducedMotion() || !node.animate) return;
  const to = node.getBoundingClientRect();
  const dx = from.left + from.width / 2 - (to.left + to.width / 2);
  const dy = from.top + from.height / 2 - (to.top + to.height / 2);
  node.animate([
    { transform: `translate(${dx}px, ${dy}px) scale(${from.width / to.width}) rotate(-40deg)` },
    { transform: "none" },
  ], { duration: 280, easing: EASE });
}
