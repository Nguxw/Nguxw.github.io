/* Homepage behaviour: access gate, the story stage (map, city blocks, devices) driven by the beats,
   and the sections after it. Everything runs from file:// as well as from GitHub Pages. */
const description = document.querySelector('meta[name="description"]');
const accessDialog = document.querySelector("#access-dialog");
const accessTitle = document.querySelector("#access-title");
const accessDescription = document.querySelector("#access-description");
const accessForm = document.querySelector("#access-form");
const accessKey = document.querySelector("#access-key");
const accessError = document.querySelector("#access-error");
const main = document.querySelector("#main");
const stage = document.querySelector("#stage");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const compactLayout = window.matchMedia("(max-width: 56rem)");
const profileMetadata = {
  zh: {
    title: "Whyne Guo | AI 应用开发与 Agent 工程",
    description: "Whyne Guo，东南大学软件工程硕士在读，专注 AI 应用开发与 Agent 工程。"
  },
  en: {
    title: "Whyne Guo | AI Application & Agent Engineering",
    description: "Whyne Guo, a software engineering master’s student at Southeast University working on AI applications and Agent engineering."
  }
};

function applyMetadata(language) {
  const profile = profileMetadata[language];
  document.title = main.hidden ? accessTitle.textContent : profile.title;
  description.content = main.hidden ? accessDescription.textContent : profile.description;
}
siteLanguage.onChange(applyMetadata);
applyMetadata(siteLanguage.language);

const english = () => siteLanguage.language === "en";
const pageTop = (element) => element.getBoundingClientRect().top + window.scrollY;
const headerHeight = () => document.querySelector(".site-header").offsetHeight;

// "1-5 11 18" or "19-" → a test for a beat index.
function rangeTest(text) {
  const parts = text.trim().split(/\s+/).map((part) => {
    const [from, to] = part.split("-");
    const low = Number(from);
    const high = to === undefined ? low : to === "" ? Infinity : Number(to);
    return [low, high];
  });
  return (n) => parts.some(([low, high]) => n >= low && n <= high);
}

/* ---------- Typed search queries inside the phone ---------- */
const typers = new WeakMap();
function typedText(element) {
  return (english() ? element.dataset.typeEn : element.dataset.typeZh) ?? "";
}
function typeInto(element, delay = 350, total = 800) {
  clearTimeout(typers.get(element));
  const text = typedText(element);
  if (reduceMotion.matches) {
    element.textContent = text;
    return;
  }
  const characters = [...text];
  const step = Math.max(45, total / Math.max(1, characters.length));
  let shown = 0;
  element.textContent = "";
  const tick = () => {
    shown += 1;
    element.textContent = characters.slice(0, shown).join("");
    if (shown < characters.length) typers.set(element, setTimeout(tick, step));
  };
  typers.set(element, setTimeout(tick, delay));
}
document.querySelectorAll("[data-type-zh]").forEach((element) => { element.textContent = typedText(element); });

/* ---------- Map: provinces, the route and its cities ---------- */
const NS = "http://www.w3.org/2000/svg";
function svgElement(tag, attributes = {}, parent) {
  const node = document.createElementNS(NS, tag);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  parent?.append(node);
  return node;
}

const storyMap = (() => {
  const data = window.CHINA_MAP;
  const svg = document.querySelector("#map");
  const ROUTE = ["nanjing", "shenzhen", "hangzhou", "shanghai"];
  const NAMES = {
    nanjing: ["南京", "Nanjing", "2021"],
    shenzhen: ["深圳", "Shenzhen", "2026.06"],
    hangzhou: ["杭州", "Hangzhou", "2026.09"],
    shanghai: ["上海", "Shanghai", "2026.12"]
  };
  // Labels sit on the side away from the neighbouring cities.
  const LABEL = { nanjing: [-14, -10, "end"], shenzhen: [14, 6, "start"], hangzhou: [12, 20, "start"], shanghai: [14, -8, "start"] };
  const REACHED = { nanjing: 1, shenzhen: 3, hangzhou: 4, shanghai: 5 };
  const LIT = { "320000": 1, "440000": 3, "330000": 4, "310000": 5 };
  // Camera and brightness for each beat (see the beat list in index.html).
  const VIEWS = [
    { view: "hero", dim: 0.55 },
    { view: "all", dim: 1 },
    { view: "east", dim: 1 }, { view: "east", dim: 1 }, { view: "east", dim: 1 }, { view: "east", dim: 1 },
    { view: "city", city: "shenzhen", dim: 0.42 },
    ...Array(4).fill({ view: "city", city: "shenzhen", dim: 0.14 }),
    { view: "city", city: "hangzhou", dim: 0.42 },
    ...Array(6).fill({ view: "city", city: "hangzhou", dim: 0.14 }),
    { view: "city", city: "shanghai", dim: 0.42 },
    ...Array(5).fill({ view: "all", dim: 0.1 })
  ];

  const defs = svgElement("defs", {}, svg);
  const glow = svgElement("radialGradient", { id: "city-glow" }, defs);
  svgElement("stop", { offset: "0", "stop-color": "#f5d394", "stop-opacity": ".55" }, glow);
  svgElement("stop", { offset: "1", "stop-color": "#f5d394", "stop-opacity": "0" }, glow);
  const clip = svgElement("clipPath", { id: "inset-clip" }, defs);
  const { inset } = data;
  svgElement("rect", { x: inset.x, y: inset.y, width: inset.w, height: inset.h }, clip);

  const cam = svgElement("g", { class: "cam" }, svg);
  const provinces = data.provinces.map((province, index) => svgElement("path", {
    class: "prov", d: province.d, pathLength: 1, "data-id": province.id, style: `--i:${index}`
  }, cam));
  const insetGroup = svgElement("g", { class: "inset-group" }, cam);
  svgElement("rect", { class: "inset-frame", x: inset.x, y: inset.y, width: inset.w, height: inset.h }, insetGroup);
  const insetInner = svgElement("g", { "clip-path": "url(#inset-clip)" }, insetGroup);
  for (const d of inset.d) svgElement("path", { class: "inset-prov", d }, insetInner);
  svgElement("path", { class: "inset-dash", d: inset.dash }, insetInner);
  const insetLabel = svgElement("text", { class: "inset-label", x: inset.x + inset.w - 5, y: inset.y + inset.h - 6, "text-anchor": "end" }, insetGroup);

  const point = (key) => data.cities[key];
  const arcs = ROUTE.slice(1).map((key, index) => {
    const [x1, y1] = point(ROUTE[index]);
    const [x2, y2] = point(key);
    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2;
    const length = Math.hypot(x2 - x1, y2 - y1);
    // Bend each leg to the east (towards the sea) so the arcs do not cross.
    const bend = Math.max(18, length * 0.32);
    const nx = (y2 - y1) / length;
    const ny = -(x2 - x1) / length;
    const side = nx >= 0 ? 1 : -1;
    const path = svgElement("path", {
      class: "arc", pathLength: 1, style: `--i:${index}`,
      d: `M${x1} ${y1}Q${mx + nx * bend * side} ${my + ny * bend * side} ${x2} ${y2}`
    }, cam);
    return { path, from: REACHED[key] };
  });

  const cities = ROUTE.map((key, index) => {
    const [x, y] = point(key);
    const outer = svgElement("g", { transform: `translate(${x} ${y})` }, cam);
    const group = svgElement("g", { class: "city", style: `--i:${index}` }, outer);
    svgElement("circle", { class: "city-pad", r: 110 }, group);
    svgElement("circle", { class: "city-halo", r: 26 }, group);
    svgElement("circle", { class: "city-ring", r: 6 }, group);
    svgElement("circle", { class: "city-ring", r: 6 }, group);
    svgElement("circle", { class: "city-core", r: 3.6 }, group);
    const [dx, dy, anchor] = LABEL[key];
    const text = svgElement("g", { class: "city-text" }, group);
    const name = svgElement("text", { class: "city-label", x: dx, y: dy, "text-anchor": anchor }, text);
    const year = svgElement("text", { class: "city-year", x: dx, y: dy + 15, "text-anchor": anchor }, text);
    return { key, group, name, year };
  });

  function relabel() {
    for (const city of cities) {
      const [zh, en, when] = NAMES[city.key];
      city.name.textContent = english() ? en : zh;
      city.year.textContent = when;
    }
    insetLabel.textContent = english() ? "South China Sea Islands" : "南海诸岛";
  }

  let beat = 0;
  let placed = false;

  function region(view, width, height) {
    if (compactLayout.matches) return { x: width * 0.04, y: height * 0.08, w: width * 0.92, h: height * 0.84 };
    if (view === "hero") return { x: width * 0.5, y: height * 0.1, w: width * 0.47, h: height * 0.84 };
    return { x: width * 0.4, y: height * 0.1, w: width * 0.56, h: height * 0.8 };
  }

  function camera(config) {
    const width = svg.clientWidth;
    const height = svg.clientHeight;
    const area = region(config.view, width, height);
    const fitAll = Math.min(area.w / data.width, area.h / data.height);
    let scale = fitAll;
    let focusX = data.width / 2;
    let focusY = data.height / 2;
    let targetX = area.x + area.w / 2;
    let targetY = area.y + area.h / 2;
    if (config.view === "east") {
      const xs = ROUTE.map((key) => point(key)[0]);
      const ys = ROUTE.map((key) => point(key)[1]);
      const box = { x0: Math.min(...xs) - 90, x1: Math.max(...xs) + 90, y0: Math.min(...ys) - 80, y1: Math.max(...ys) + 70 };
      scale = Math.min(area.w / (box.x1 - box.x0), area.h / (box.y1 - box.y0), fitAll * 3.4);
      focusX = (box.x0 + box.x1) / 2;
      focusY = (box.y0 + box.y1) / 2;
    } else if (config.view === "city") {
      [focusX, focusY] = point(config.city);
      scale = fitAll * (compactLayout.matches ? 5 : 6);
      // The city sits where the devices rise, so they appear to come out of it.
      const styles = getComputedStyle(stage);
      targetX = width * parseFloat(styles.getPropertyValue("--dev-x")) / 100;
      targetY = height * parseFloat(styles.getPropertyValue("--dev-y")) / 100;
    }
    return { x: targetX - scale * focusX, y: targetY - scale * focusY, scale };
  }

  function place(animate) {
    const config = VIEWS[Math.min(beat, VIEWS.length - 1)];
    const { x, y, scale } = camera(config);
    if (!animate) cam.style.transition = "none";
    cam.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${scale.toFixed(4)})`;
    svg.style.setProperty("--s", scale.toFixed(4));
    stage.style.setProperty("--map-dim", config.dim);
    if (!animate) {
      void cam.getBoundingClientRect();
      cam.style.transition = "";
    }
  }

  function setBeat(next) {
    beat = next;
    const preview = beat === 0;
    svg.classList.toggle("preview", preview);
    provinces.forEach((path) => {
      const from = LIT[path.dataset.id];
      path.classList.toggle("lit", from !== undefined && (preview || beat >= from));
    });
    arcs.forEach(({ path, from }) => path.classList.toggle("on", preview || beat >= from));
    cities.forEach(({ key, group }) => {
      group.classList.toggle("on", preview || beat >= REACHED[key]);
      group.classList.toggle("named", beat <= 5);
    });
    place(placed);
    placed = true;
  }

  function draw() {
    if (reduceMotion.matches) return;
    svg.classList.add("is-drawing");
    setTimeout(() => svg.classList.remove("is-drawing"), 3400);
  }

  relabel();
  return { setBeat, relabel, draw, layout: () => place(false) };
})();

/* ---------- City blocks: each company's landmark, rising when the camera reaches its city ---------- */
// Isometric drawings, not to scale. Shenzhen: Tencent's Penguin Island on Dachan Bay, whose Tengyun
// Center is three connected round buildings on an open, raised ground floor. Hangzhou: Alibaba's global
// headquarters at Xixi Park C, seven buildings joined by a ring around a central wetland.
// Shanghai: a generic office tower.
(() => {
  const host = document.querySelector("#skyline");
  const A = 32;
  const B = 16;
  const FLOOR = 3.4;
  const at = (i, j, z = 0) => [(i - j) * A, (i + j) * B - z];
  const pts = (list) => list.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const seeded = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // An axis-aligned block from (i0, j0, z0) to (i1, j1, z1). Only the faces turned to the viewer are drawn.
  function block(i0, j0, i1, j1, z0, z1, kind = "sky-box", floors = 0) {
    return {
      depth: (i0 + i1 + j0 + j1) / 2,
      draw(parent, index) {
        const group = svgElement("g", { class: kind, style: `--i:${index}` }, parent);
        svgElement("polygon", { class: "l", points: pts([at(i0, j1, z0), at(i1, j1, z0), at(i1, j1, z1), at(i0, j1, z1)]) }, group);
        svgElement("polygon", { class: "r", points: pts([at(i1, j0, z0), at(i1, j1, z0), at(i1, j1, z1), at(i1, j0, z1)]) }, group);
        svgElement("polygon", { class: "t", points: pts([at(i0, j0, z1), at(i1, j0, z1), at(i1, j1, z1), at(i0, j1, z1)]) }, group);
        for (let z = z0 + floors; floors && z < z1 - 3; z += floors) {
          svgElement("polyline", { class: "sky-win", points: pts([at(i0 + 0.1, j1, z), at(i1 - 0.06, j1, z)]) }, group);
          svgElement("polyline", { class: "sky-win", points: pts([at(i1, j0 + 0.1, z), at(i1, j1 - 0.06, z)]) }, group);
        }
      }
    };
  }

  // A round building raised on stilts: an extruded ellipse, since a circle in isometric is an ellipse.
  function round(ci, cj, r, z0, z1, floors) {
    return {
      depth: ci + cj,
      draw(parent, index) {
        const [cx, cy] = at(ci, cj);
        const rx = r * A * Math.SQRT2;
        const ry = r * B * Math.SQRT2;
        const n = (v) => v.toFixed(1);
        const group = svgElement("g", { class: "sky-box sky-hq sky-round", style: `--i:${index}` }, parent);
        svgElement("ellipse", { class: "sky-shadow", cx: n(cx), cy: n(cy), rx: n(rx), ry: n(ry) }, group);
        for (const t of [-0.8, -0.4, 0, 0.4, 0.8]) {
          const x = cx + t * rx;
          const y = cy + ry * Math.sqrt(1 - t * t);
          svgElement("line", { class: "sky-stilt", x1: n(x), y1: n(y), x2: n(x), y2: n(y - z0) }, group);
        }
        const front = (z) => `M${n(cx - rx)} ${n(cy - z)}A${n(rx)} ${n(ry)} 0 0 0 ${n(cx + rx)} ${n(cy - z)}`;
        svgElement("path", {
          class: "l",
          d: `M${n(cx - rx)} ${n(cy - z1)}L${n(cx - rx)} ${n(cy - z0)}A${n(rx)} ${n(ry)} 0 0 0 ${n(cx + rx)} ${n(cy - z0)}L${n(cx + rx)} ${n(cy - z1)}A${n(rx)} ${n(ry)} 0 0 1 ${n(cx - rx)} ${n(cy - z1)}Z`
        }, group);
        for (let z = z0 + floors; z < z1 - 3; z += floors) svgElement("path", { class: "sky-win", d: front(z) }, group);
        svgElement("ellipse", { class: "t", cx: n(cx), cy: n(cy - z1), rx: n(rx), ry: n(ry) }, group);
      }
    };
  }

  // Low surrounding blocks give each landmark a city around it.
  function surroundings(random, clear, reach = 4) {
    const list = [];
    for (let i = -reach; i <= reach; i += 1) {
      for (let j = -reach; j <= reach; j += 1) {
        if (clear(i, j) || random() < 0.3) continue;
        const half = (0.55 + random() * 0.28) / 2;
        list.push(block(i - half, j - half, i + half, j + half, 0, 12 + random() * 44));
      }
    }
    return list;
  }

  function scene(beat, parts, decorate, underlay) {
    const svg = svgElement("svg", { viewBox: "-275 -320 550 470", class: "sky-scene", "data-at": beat });
    host.prepend(svg);
    underlay?.(svg);
    const ground = svgElement("g", { class: "sky-ground" }, svg);
    for (let k = -4.5; k <= 4.5; k += 1) {
      svgElement("polyline", { points: pts([at(k, -4.5), at(k, 4.5)]) }, ground);
      svgElement("polyline", { points: pts([at(-4.5, k), at(4.5, k)]) }, ground);
    }
    decorate?.(svg);
    parts.sort((p, q) => p.depth - q.depth).forEach((part, index) => part.draw(svg, index));
  }

  // Shenzhen: Penguin Island. Three round buildings stand together at the centre of a campus by the sea.
  {
    const random = seeded(23);
    const onLand = (i, j) => i <= 2.6 && j <= 2.4 && i + j <= 3.1;
    const parts = surroundings(random, (i, j) => !onLand(i, j) || Math.hypot(i - 0.05, j - 0.05) < 2.3);
    parts.push(round(-0.6, -0.5, 0.95, 12, 132, FLOOR * 3));
    parts.push(round(0.75, -0.35, 0.8, 12, 106, FLOOR * 3));
    parts.push(round(0.05, 0.8, 0.7, 12, 86, FLOOR * 3));
    scene("6", parts, null, (svg) => {
      const defs = svgElement("defs", {}, svg);
      const shade = svgElement("linearGradient", { id: "round-shade", x1: "0", y1: "0", x2: "1", y2: "0" }, defs);
      [["0", "#1a1712"], [".38", "#6b604e"], [".62", "#4a4234"], ["1", "#1a1712"]].forEach(([offset, color]) => svgElement("stop", { offset, "stop-color": color }, shade));
      svgElement("polygon", { class: "sky-water", points: pts([at(-4.5, -4.5), at(4.5, -4.5), at(4.5, 4.5), at(-4.5, 4.5)]) }, svg);
      svgElement("polygon", { class: "sky-land", points: pts([at(-4.5, -4.5), at(2.95, -4.5), at(2.95, 0.3), at(2.2, 1.45), at(0.6, 2.75), at(-4.5, 2.75)]) }, svg);
      for (let k = 0; k < 12; k += 1) {
        const i = 3.2 + (k % 3) * 0.45;
        const j = -4 + k * 0.7;
        if (i + j < 3.6) continue;
        svgElement("polyline", { class: "sky-wave", points: pts([at(i, j), at(i + 0.35, j)]) }, svg);
      }
    });
  }

  // Hangzhou: seven buildings on a ring, the ring itself, and the wetland garden in the middle.
  {
    const random = seeded(41);
    const radius = 3;
    const parts = surroundings(random, (i, j) => Math.hypot(i, j) <= 4.3 || i + j > 7, 5);
    for (let k = 0; k < 7; k += 1) {
      const angle = (k / 7) * Math.PI * 2 - Math.PI / 4;
      const ci = radius * Math.cos(angle);
      const cj = radius * Math.sin(angle);
      const wide = k % 2 ? 0.5 : 0.4;
      const deep = k % 2 ? 0.4 : 0.5;
      parts.push(block(ci - wide, cj - deep, ci + wide, cj + deep, 0, 30 + (k % 3) * 6 + random() * 4, "sky-box sky-hq", FLOOR * 3));
    }
    scene("11", parts, (svg) => {
      const circle = (r, z, ci = 0, cj = 0, from = 0, to = Math.PI * 2, steps = 64) => {
        const list = [];
        for (let s = 0; s <= steps; s += 1) {
          const t = from + ((to - from) * s) / steps;
          list.push(at(ci + r * Math.cos(t), cj + r * Math.sin(t), z));
        }
        return pts(list);
      };
      svgElement("polygon", { class: "sky-garden sky-late", points: circle(2.05, 0) }, svg);
      // A smile seen from above: the curve bows towards the viewer (+i, +j).
      svgElement("polyline", { class: "sky-smile sky-late", points: circle(1.1, 0, -0.35, -0.35, Math.PI / 4 - 1.05, Math.PI / 4 + 1.05, 24) }, svg);
      svgElement("polyline", { class: "sky-ring sky-late", points: circle(radius, 10) }, svg);
    });
  }

  // Shanghai: no landmark, so a plain tower stands for the office.
  {
    const random = seeded(11);
    const parts = surroundings(random, (i, j) => Math.abs(i) <= 0.6 && Math.abs(j) <= 0.6);
    parts.push(block(-0.42, -0.42, 0.42, 0.42, 0, 170, "sky-box sky-hq", FLOOR * 3));
    scene("18", parts);
  }
})();

/* ---------- Devices: each plays the scene its beat names ---------- */
const devices = [...stage.querySelectorAll(".device")].map((device) => {
  const parts = [...device.querySelectorAll("[data-scene]")];
  const scenes = new Set(parts.filter((part) => part.classList.contains("scene")).map((part) => part.dataset.scene));
  let active = null;
  let timer = 0;
  let looping = false;

  function restart() {
    clearTimeout(timer);
    device.classList.remove("is-playing");
    void device.offsetWidth;
    device.classList.add("is-playing");
    const scene = device.querySelector(`.scene[data-scene="${active}"]`);
    scene?.querySelectorAll("[data-type-zh]").forEach((element) => typeInto(element));
    if (scene && looping && !reduceMotion.matches) timer = setTimeout(restart, Number(scene.dataset.loop) || 9000);
  }

  function show(name) {
    looping = true;
    if (name !== active) {
      active = name;
      device.dataset.active = name;
      for (const part of parts) part.classList.toggle("is-active", part.dataset.scene === name);
    }
    restart();
  }

  function rest() {
    looping = false;
    clearTimeout(timer);
  }

  return { device, scenes, show, rest };
});

// The phone opens the shopping app from its home screen, and closes it again for the desk.
const phone = (() => {
  const device = document.querySelector("#phone-device");
  const body = device.querySelector(".phone");
  const target = device.querySelector(".sb-target i");
  const tap = device.querySelector(".sb-tap");
  const controller = devices.find((item) => item.device === device);
  let timers = [];
  let open = false;

  function clear() {
    timers.forEach(clearTimeout);
    timers = [];
  }

  function launch(scene) {
    clear();
    if (open || reduceMotion.matches) {
      open = true;
      body.classList.add("app-open");
      controller.show(scene);
      return;
    }
    const screen = body.querySelector(".ph-screen").getBoundingClientRect();
    const icon = target.getBoundingClientRect();
    const ox = ((icon.left + icon.width / 2 - screen.left) / screen.width) * 100;
    const oy = ((icon.top + icon.height / 2 - screen.top) / screen.height) * 100;
    body.style.setProperty("--ox", `${ox}%`);
    body.style.setProperty("--oy", `${oy}%`);
    tap.style.left = `${ox}%`;
    tap.style.top = `${oy}%`;
    timers.push(setTimeout(() => {
      body.classList.add("tapping");
      tap.animate([{ opacity: 0.9, transform: "scale(.3)" }, { opacity: 0, transform: "scale(1.5)" }], { duration: 500, easing: "ease-out" });
    }, 900));
    timers.push(setTimeout(() => {
      body.classList.remove("tapping");
      body.classList.add("app-open");
      open = true;
    }, 1200));
    timers.push(setTimeout(() => controller.show(scene), 1450));
  }

  function close() {
    clear();
    open = false;
    body.classList.remove("app-open", "tapping");
    controller.rest();
  }

  return { device, scenes: controller.scenes, launch, close };
})();

function playScene(name) {
  for (const item of devices) {
    if (item.device === phone.device) continue;
    if (name && item.scenes.has(name)) item.show(name);
    else item.rest();
  }
  if (name && phone.scenes.has(name)) phone.launch(name);
  else phone.close();
}

/* ---------- Counters: year, cities and distance along the route ---------- */
const hud = (() => {
  // [position on 2021–2027, year label, cities, straight-line km so far]
  const STOPS = {
    1: [2021.7, "2021", 1, 0],
    2: [2025.7, "2025", 1, 0],
    3: [2026.45, "2026.06", 2, 1157],
    4: [2026.7, "2026.09", 3, 2209],
    5: [2026.95, "2026.12", 4, 2374],
    6: [2026.45, "2026.06", 2, 1157],
    11: [2026.7, "2026.09", 3, 2209],
    18: [2026.95, "2026.12", 4, 2374]
  };
  const box = stage.querySelector(".hud");
  const year = document.querySelector("#hud-year");
  const cities = document.querySelector("#hud-cities");
  const km = document.querySelector("#hud-km");
  let shown = { cities: 1, km: 0 };
  let frame = 0;

  function count(to) {
    cancelAnimationFrame(frame);
    const from = { ...shown };
    const start = performance.now();
    const duration = reduceMotion.matches ? 0 : 900;
    const step = (now) => {
      const t = duration ? Math.min(1, (now - start) / duration) : 1;
      const eased = 1 - (1 - t) ** 3;
      shown = { cities: from.cities + (to.cities - from.cities) * eased, km: from.km + (to.km - from.km) * eased };
      cities.textContent = Math.round(shown.cities);
      km.textContent = Math.round(shown.km).toLocaleString("en-US");
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
  }

  return (beat) => {
    const stop = STOPS[beat];
    if (!stop) return;
    const [position, label, cityCount, distance] = stop;
    box.style.setProperty("--hud-p", `${((position - 2021) / 6) * 100}%`);
    year.textContent = label;
    count({ cities: cityCount, km: distance });
  };
})();

/* ---------- Beats ---------- */
const story = (() => {
  const section = document.querySelector("#story");
  const beats = [...document.querySelectorAll(".beat")];
  const marked = [...stage.querySelectorAll("[data-at]")].map((element) => [element, rangeTest(element.dataset.at)]);
  const alternates = [...stage.querySelectorAll("[data-alt]")].map((element) => [element, rangeTest(element.dataset.alt)]);
  const nav = document.querySelector("#story-nav");
  const navLinks = [...nav.querySelectorAll("a")].map((link) => [link, rangeTest(link.dataset.range)]);
  const hero = beats[0];
  let current = -1;

  // Desktop reads at mid-screen. On small screens the stage sticks to the top, so the line sits
  // a little below it, in the band between the stage and the bottom of the screen.
  function readingLine() {
    if (!compactLayout.matches) return window.innerHeight * 0.5;
    const stageBottom = headerHeight() + stage.offsetHeight;
    return stageBottom + Math.max(0, window.innerHeight - stageBottom) * 0.3;
  }

  function apply(index) {
    if (index === current) return;
    current = index;
    stage.dataset.beat = index;
    beats.forEach((beat, i) => beat.classList.toggle("is-active", i === index));
    for (const [element, test] of marked) element.classList.toggle("on", test(index));
    for (const [element, test] of alternates) element.classList.toggle("alt", test(index));
    for (const [link, test] of navLinks) link.classList.toggle("is-current", test(index));
    stage.classList.toggle("has-device", Boolean(stage.querySelector(".device.on")));
    storyMap.setBeat(index);
    hud(index);
    playScene(beats[index].dataset.scene);
  }

  function update() {
    const line = readingLine();
    let index = 0;
    beats.forEach((beat, i) => { if (beat.getBoundingClientRect().top <= line) index = i; });
    apply(index);
    const box = section.getBoundingClientRect();
    nav.classList.toggle("is-shown", !compactLayout.matches && current >= 1 && box.bottom > window.innerHeight * 0.6);
  }

  // Where to scroll so a beat is the one being read.
  function beatY(beat) {
    if (compactLayout.matches) return pageTop(beat) - headerHeight() - stage.offsetHeight + 4;
    return pageTop(beat) + (beat.offsetHeight - window.innerHeight) / 2;
  }

  function go(offset) {
    const target = beats[Math.max(0, Math.min(beats.length - 1, current + offset))];
    window.scrollTo({ top: beatY(target), behavior: reduceMotion.matches ? "auto" : "smooth" });
  }
  document.querySelector("#beat-prev").addEventListener("click", () => go(-1));
  document.querySelector("#beat-next").addEventListener("click", () => go(1));

  return {
    update,
    start() {
      hero.classList.add("is-live");
      storyMap.draw();
      update();
    },
    relayout() {
      storyMap.layout();
      update();
    }
  };
})();

/* ---------- Page interactions (after unlock) ---------- */
let pageStarted = false;
function startPage() {
  if (pageStarted) return;
  pageStarted = true;

  const revealer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add("is-in");
      revealer.unobserve(entry.target);
    }
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
  document.querySelectorAll(".reveal").forEach((element) => revealer.observe(element));

  const navLinks = [...document.querySelectorAll(".nav-links a")];
  const spy = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      for (const link of navLinks) {
        if (link.hash === `#${entry.target.id}`) link.setAttribute("aria-current", "true");
        else link.removeAttribute("aria-current");
      }
    }
  }, { rootMargin: "-45% 0px -50% 0px" });
  navLinks.forEach((link) => {
    const target = document.querySelector(link.hash);
    if (target) spy.observe(target);
  });

  const progress = document.querySelector("#scroll-progress");
  let ticking = false;
  function onScroll() {
    ticking = false;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.setProperty("--progress", max > 0 ? (window.scrollY / max).toFixed(4) : 0);
    story.update();
  }
  window.addEventListener("scroll", () => {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });

  let resizeTimer = 0;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => story.relayout(), 120);
  });

  // Note titles read "Title: subtitle"; on the cards the subtitle sits on its own line.
  // The language switch rewrites the title text, so this runs again after it.
  const splitNoteTitles = () => {
    for (const title of document.querySelectorAll("#notes-latest .note-title")) {
      const match = title.textContent.match(/^(.+?)\s*[：:]\s*(.+)$/);
      if (!match) continue;
      const main = document.createElement("span");
      main.className = "note-title-main";
      main.textContent = match[1];
      const sub = document.createElement("span");
      sub.className = "note-title-sub";
      sub.textContent = match[2];
      title.replaceChildren(main, sub);
    }
  };
  splitNoteTitles();

  siteLanguage.onChange(() => {
    splitNoteTitles();
    document.querySelectorAll("[data-type-zh]").forEach((element) => {
      clearTimeout(typers.get(element));
      element.textContent = typedText(element);
    });
    storyMap.relabel();
  });

  // Copy the address, with a short confirmation; falls back to a hidden field where the Clipboard API is missing.
  const copyButton = document.querySelector("#copy-email");
  const copyLabel = copyButton.querySelector(".copy-label");
  let copyTimer = 0;
  copyButton.addEventListener("click", async () => {
    const address = copyButton.dataset.email;
    let copied = false;
    try {
      await navigator.clipboard.writeText(address);
      copied = true;
    } catch {
      const field = document.createElement("textarea");
      field.value = address;
      field.setAttribute("readonly", "");
      field.style.cssText = "position:fixed;opacity:0";
      document.body.append(field);
      field.select();
      copied = document.execCommand("copy");
      field.remove();
    }
    copyButton.classList.toggle("is-done", copied);
    copyLabel.textContent = copied ? (english() ? "Copied" : "已复制") : address;
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => {
      copyButton.classList.remove("is-done");
      copyLabel.textContent = english() ? copyLabel.dataset.en : "复制邮箱";
    }, 1800);
  });

  const clock = document.querySelector("#clock");
  const format = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Shanghai" });
  const tick = () => { clock.textContent = format.format(new Date()); };
  tick();
  setInterval(tick, 15000);

  story.start();
  onScroll();
}

/* ---------- Access gate ---------- */
accessDialog.addEventListener("cancel", (event) => event.preventDefault());

accessKey.addEventListener("input", () => {
  accessKey.removeAttribute("aria-invalid");
  accessError.textContent = "";
});

function unlock({ moveFocus = true } = {}) {
  for (const element of document.querySelectorAll("[data-requires-key]")) {
    element.hidden = false;
  }
  accessForm.reset();
  if (accessDialog.open) accessDialog.close();
  accessDialog.classList.remove("is-leaving");
  siteLanguage.apply();
  if (moveFocus) main.focus({ preventScroll: true });
  document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: "instant" });
  startPage();
}

// A notes or games page that sent the visitor here passes itself as ?next=. Only pages under notes/ and play/ are followed.
function returnTarget() {
  const next = new URLSearchParams(location.search).get("next");
  if (!next) return null;
  try {
    const target = new URL(next, location.href);
    return ["notes/", "play/"].some((folder) => target.href.startsWith(new URL(folder, location.href).href)) ? target.href : null;
  } catch {
    return null;
  }
}

function finishUnlock() {
  const target = returnTarget();
  if (target) location.replace(target);
  else unlock();
}

accessForm.addEventListener("submit", (event) => {
  event.preventDefault();

  // This static site uses a client-side gate for casual visitors.
  if (accessKey.value !== "1234") {
    accessKey.removeAttribute("aria-invalid");
    void accessKey.offsetWidth;
    accessKey.setAttribute("aria-invalid", "true");
    accessError.textContent = english() ? "Incorrect access key. Try again." : "密钥不正确，请重试。";
    accessKey.focus();
    accessKey.select();
    return;
  }

  siteAccess.grant();
  if (reduceMotion.matches) {
    finishUnlock();
    return;
  }
  accessDialog.classList.add("is-leaving");
  setTimeout(finishUnlock, 420);
});

if (siteAccess.granted()) {
  unlock({ moveFocus: false });
} else {
  accessDialog.showModal();
}
