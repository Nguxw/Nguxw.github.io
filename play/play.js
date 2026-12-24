/* Games: draws the homepage section, the list at /play/ and the play page at /play/<slug>/ from
   games.js. GitHub Pages answers /play/<slug>/ with 404.html, which holds the play page, so a new
   game needs no page of its own. Load this before i18n.js, which picks up the data-en texts. */
(() => {
  const games = (window.GAMES ?? [])
    .filter((game) => game?.slug && game.title)
    .sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""));

  const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  // Attributes and content for a text field with an optional English version.
  const text = (item, field) => ` data-en="${escapeHtml(item[`${field}_en`] ?? item[field])}">${escapeHtml(item[field])}`;
  const coverUrl = (game, base) => `${base}covers/${encodeURIComponent(game.cover)}`;

  /* ---------- Homepage section and list page ---------- */
  function gameRow(game, base, heading) {
    return `<li class="game-row">
  <a class="game-link" href="${base}${escapeHtml(game.slug)}/">
    <span class="game-cover">${game.cover ? `<img src="${escapeHtml(coverUrl(game, base))}" alt="" width="1280" height="720" loading="lazy">` : ""}</span>
    <div class="game-main">
      ${game.date ? `<time class="date" datetime="${escapeHtml(game.date)}">${escapeHtml(game.date.replaceAll("-", "."))}</time>` : ""}
      <${heading} class="game-title"${text(game, "title")}</${heading}>
      ${game.summary ? `<p class="game-summary"${text(game, "summary")}</p>` : ""}
    </div>
    <span class="game-start"><span data-en="Play">开始玩</span><svg class="icon" aria-hidden="true"><use href="#icon-play"/></svg></span>
  </a>
</li>`;
  }

  for (const list of document.querySelectorAll("[data-games]")) {
    const shown = games.slice(0, Number(list.dataset.limit) || games.length);
    list.innerHTML = shown.map((game) => gameRow(game, list.dataset.games, list.dataset.heading)).join("\n");
    (shown.length ? list : list.nextElementSibling).hidden = false;
  }
  const count = document.querySelector("#games-count");
  if (count && games.length) count.innerHTML = `${games.length} <span data-en="${games.length > 1 ? "games" : "game"} · updated as I go">个 · 持续更新</span>`;

  /* ---------- Play page ---------- */
  const page = document.querySelector("#game");
  if (!page) return;

  const path = location.pathname.match(/^\/play\/([^/]+)/);
  const slug = path ? path[1] : new URLSearchParams(location.search).get("game");
  const game = games.find((item) => item.slug === slug);
  if (slug) document.querySelector('.nav-links a[href="/play/"]').setAttribute("aria-current", "page");
  if (!game) {
    if (slug) document.querySelector("#missing-game").hidden = false;
    else document.querySelector("#missing-page").hidden = false;
    return;
  }

  const stage = page.querySelector("#game-stage");
  const frame = page.querySelector("#game-frame");
  const poster = page.querySelector("#game-poster");
  const start = page.querySelector("#game-start");
  const source = `/${game.slug}/`;
  const touch = window.matchMedia("(hover: none) and (pointer: coarse)");

  const fill = (element, item, field) => {
    element.textContent = item[field];
    element.dataset.en = item[`${field}_en`] ?? item[field];
  };
  fill(page.querySelector("#game-title"), game, "title");
  fill(page.querySelector("#game-about"), game, game.about ? "about" : "summary");
  const titles = { name: `${game.title} | Whyne Guo`, name_en: `${game.title_en ?? game.title} | Whyne Guo` };
  fill(document.querySelector("title"), titles, "name");
  document.querySelector('meta[name="description"]').content = game.summary ?? game.title;
  frame.title = game.title;
  if (game.cover) poster.querySelector("img").src = coverUrl(game, "/play/");

  for (const [id, rows] of [["#game-controls", game.controls], ["#game-touch", game.touch]]) {
    if (!rows?.length) continue;
    const list = page.querySelector(id);
    list.querySelector("dl").innerHTML = rows.map((row) => `<div><dt${text(row, "key")}</dt><dd${text(row, "action")}</dd></div>`).join("");
    list.hidden = false;
  }

  const [ratioWidth, ratioHeight] = (game.ratio ?? "").split("/").map(Number);
  if (ratioWidth > 0 && ratioHeight > 0) {
    page.style.setProperty("--ratio", `${ratioWidth} / ${ratioHeight}`);
    stage.classList.add(ratioWidth > ratioHeight ? "is-landscape" : "is-portrait");
  }

  // The game's own handlers run first. What they leave alone must not scroll this page:
  // dragging on the game, or pressing the arrow keys and space.
  const SCROLL_KEYS = new Set(["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " ", "PageUp", "PageDown", "Home", "End"]);
  function keepInputInside() {
    const view = frame.contentWindow;
    frame.style.touchAction = view.document.documentElement.style.touchAction = "none";
    view.addEventListener("keydown", (event) => {
      if (SCROLL_KEYS.has(event.key) && !event.target.closest?.("a, button, input, select, textarea, summary, [contenteditable]")) event.preventDefault();
    });
  }

  function load() {
    stage.classList.add("is-loading");
    const reachable = fetch(source, { method: "HEAD" }).then((response) => response.ok, () => false);
    frame.addEventListener("load", async () => {
      if (!await reachable) {
        stage.classList.remove("is-loading");
        stage.classList.add("is-failed");
        frame.remove();
        return;
      }
      if (!game.scroll) keepInputInside();
      stage.classList.replace("is-loading", "is-ready");
      if (document.activeElement === document.body || document.activeElement === start) frame.focus();
    });
    frame.src = source;
  }

  /* Fullscreen. iPhone Safari cannot put an element in fullscreen and iPad Safari leaves it on a
     downward swipe, so there the stage covers the page instead, with a history entry that lets the
     back swipe close it rather than leave the game. The rail holds the way out. */
  const appleTouch = CSS.supports("-webkit-touch-callout", "none");
  stage.classList.toggle("has-rail", touch.matches);
  const covering = () => stage.classList.contains("is-full") && !document.fullscreenElement;
  function cover() {
    history.pushState({ game: "full" }, "");
    stage.classList.add("is-full", "has-rail");
    frame.focus();
  }
  async function enterFull() {
    if (appleTouch || !stage.requestFullscreen) return cover();
    try {
      await stage.requestFullscreen({ navigationUI: "hide" });
    } catch {
      return cover();
    }
    // Android can also turn the screen to suit the game.
    if (touch.matches && game.ratio) screen.orientation?.lock?.(ratioWidth > ratioHeight ? "landscape" : "portrait").catch(() => {});
  }
  document.addEventListener("fullscreenchange", () => {
    stage.classList.toggle("is-full", document.fullscreenElement === stage);
    if (document.fullscreenElement) frame.focus();
  });
  window.addEventListener("popstate", () => { if (covering()) stage.classList.remove("is-full"); });
  page.querySelector("#game-full").addEventListener("click", () => {
    if (!frame.src) load();
    enterFull();
  });
  page.querySelector("#game-exit").addEventListener("click", () => {
    if (covering()) history.back();
    else document.exitFullscreen();
  });

  // On a phone the game starts on a tap and takes the whole screen; elsewhere it starts by itself.
  start.addEventListener("click", () => {
    load();
    enterFull();
  });
  page.hidden = false;
  if (!touch.matches) load();
})();
