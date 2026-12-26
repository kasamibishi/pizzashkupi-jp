// Drawn pizzas. Toppings follow what each of the client's posts shows; real photos replace them via "image" in menu.json.
const SVG = "http://www.w3.org/2000/svg";
const C = { board: "#8F5F3B", crust: "#D9994E", char: "#8A4F22", cheese: "#F6D27A", melt: "#FBE5A6" };

export function shape(tag, attrs, ...children) {
  const node = document.createElementNS(SVG, tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  node.append(...children);
  return node;
}

// Each topping is drawn around 0,0 at roughly 20 units across.
const TOPPINGS = {
  suxhuk: () => [
    shape("circle", { r: 10, fill: "#A8321F" }),
    shape("circle", { cx: -3, cy: -2, r: 2, fill: "#D9705A" }),
    shape("circle", { cx: 3, cy: 3, r: 1.5, fill: "#D9705A" }),
  ],
  ham: () => [
    shape("path", { d: "M-11 2C-9-8-2-4 2-9s11 0 8 6 2 9-6 10-6-3-10-1-6-1-5-4z", fill: "#D4685E" }),
    shape("path", { d: "M-7 1c4-4 7 1 12-5", fill: "none", stroke: "#F0ADA0", "stroke-width": 2, "stroke-linecap": "round" }),
  ],
  mushroom: () => [
    shape("path", { d: "M-10 0C-10-12 10-12 10 0L3 1v8h-6V1z", fill: "#E9DCC4", stroke: "#7A5C40", "stroke-width": 1.5, "stroke-linejoin": "round" }),
  ],
  tuna: () => [
    shape("path", { d: "M-9-2l6-6 7 2 5 6-5 2 1 6-8-1-5-3z", fill: "#C9946A" }),
    shape("path", { d: "M-5-2l7 4 4-3", fill: "none", stroke: "#E8C4A0", "stroke-width": 2 }),
  ],
  tomato: () => [
    shape("circle", { r: 9, fill: "#C9402B" }),
    shape("circle", { r: 5, fill: "#E86F50" }),
    shape("path", { d: "M0-5v10M-4 3l8-6M-4-3l8 6", stroke: "#C9402B", "stroke-width": 1.5 }),
  ],
  pepper: () => [
    shape("path", { d: "M-11 4C-7-9 7-9 11 3", fill: "none", stroke: "#E99A12", "stroke-width": 5, "stroke-linecap": "round" }),
  ],
  egg: () => [
    shape("path", { d: "M-15 1c0-12 10-16 17-12s14 6 11 14-12 13-19 9-9-5-9-11z", fill: "#FFF8E8" }),
    shape("circle", { cx: 1, cy: 1, r: 7, fill: "#F2A007" }),
  ],
};

const polar = (angle, r) => {
  const rad = (angle - 90) * Math.PI / 180;
  return [+(r * Math.cos(rad)).toFixed(2), +(r * Math.sin(rad)).toFixed(2)];
};

function topping(name, [x, y], turn, scale = 1) {
  return shape("g", { transform: `translate(${x} ${y}) rotate(${turn}) scale(${scale})` }, ...TOPPINGS[name]());
}

const SPOTS = [[0, 34], [72, 52], [144, 30], [216, 54], [288, 36], [36, 58], [108, 56], [180, 52], [252, 30], [324, 56], [0, 0]];

export function pizza(toppings = [], className = "") {
  const rest = toppings.filter((t) => t !== "egg");
  const char = [18, 67, 121, 158, 214, 249, 301, 342].map((a, i) => {
    const [cx, cy] = polar(a, 80);
    return shape("circle", { cx, cy, r: 2 + (i % 3), fill: C.char, opacity: 0.7 });
  });
  const melt = [[40, 40], [160, 46], [280, 42], [100, 22], [220, 20], [340, 58]].map(([a, r]) => {
    const [cx, cy] = polar(a, r);
    return shape("ellipse", { cx, cy, rx: 14, ry: 9, fill: C.melt });
  });
  const pieces = rest.length
    ? SPOTS.slice(0, toppings.includes("egg") ? -1 : undefined)
      .map(([a, r], i) => topping(rest[i % rest.length], polar(a, r), (i * 47) % 360))
    : [];
  if (toppings.includes("egg")) pieces.push(topping("egg", [0, 0], 0, 1.2));
  return shape("svg", { viewBox: "-100 -100 200 200", class: className, "aria-hidden": "true" },
    shape("circle", { r: 98, fill: C.board }),
    shape("circle", { r: 86, fill: C.crust }),
    ...char,
    shape("circle", { r: 71, fill: C.cheese }),
    ...melt,
    ...pieces,
    shape("path", { d: "M0-72V72M-62-36 62 36M62-36-62 36", stroke: C.crust, "stroke-width": 1.5, fill: "none" }),
  );
}

// One wheel made of one slice per menu item, drawn into an existing <svg>.
export function wheel(svg, items) {
  const step = 360 / items.length;
  const slices = items.flatMap((item, i) => {
    const edge = polar(i * step, 82).join(" ");
    const next = polar((i + 1) * step, 82).join(" ");
    const mid = (i + 0.5) * step;
    const parts = [shape("path", { d: `M0 0L${edge}A82 82 0 0 1 ${next}Z`, fill: i % 2 ? C.cheese : C.melt, stroke: C.crust, "stroke-width": 1.5 })];
    const list = item.toppings ?? [];
    if (list.length) {
      parts.push(topping(list[0], polar(mid, 66), mid, 0.8), topping(list[1 % list.length], polar(mid, 42), mid, 0.65));
    }
    return [shape("g", { class: "slice" }, ...parts)];
  });
  svg.replaceChildren(
    ...slices,
    shape("circle", { r: 89, fill: "none", stroke: C.crust, "stroke-width": 15 }),
    ...items.map((_, i) => {
      const [cx, cy] = polar(i * step + 11, 90);
      return shape("circle", { cx, cy, r: 1.5 + (i % 3), fill: C.char, opacity: 0.7 });
    }),
  );
}
