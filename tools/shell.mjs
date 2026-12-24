/* The page frame shared by the whole site: <head>, masthead, footer.
   build-notes.mjs uses page() for everything under notes/ and writes masthead() into index.html,
   so a new entry in NAV shows up on every page after one build. Any later section
   can call page() the same way; `base` is the path from the page back to the site root. */
export const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
export const indent = (text, spaces) => text.split("\n").map((line) => (line ? " ".repeat(spaces) + line : line)).join("\n");

// href is relative to the site root. A link starting with # is a section of the homepage.
const NAV = [
  { id: "projects", href: "#projects", zh: "项目", en: "Projects" },
  { id: "experience", href: "#experience", zh: "经历", en: "Experience" },
  { id: "notes", href: "notes/index.html", zh: "随笔", en: "Notes" },
  { id: "contact", href: "#contact", zh: "联系", en: "Contact" }
];

export function masthead({ base = "", current = "" } = {}) {
  const home = base === "";
  const link = ({ id, href, zh, en }) => {
    const target = href.startsWith("#") && !home ? `${base}index.html${href}` : base + href;
    return `    <a href="${target}"${id === current ? ` aria-current="true"` : ""} data-en="${en}">${zh}</a>`;
  };
  const name = home
    ? `<h1 class="name" lang="en">Whyne Guo</h1>`
    : `<p class="name" lang="en"><a href="${base}index.html">Whyne Guo</a></p>`;
  return `<header class="masthead"${home ? " data-requires-key hidden" : ""}>
  ${name}
  <nav aria-label="主导航" data-en-label="Main navigation">
${NAV.map(link).join("\n")}
    <button class="lang-toggle" id="langToggle" type="button" lang="en" hidden>English</button>
  </nav>
</header>`;
}

export function page({ title, titleEn = title, description, base, current, main, scripts = [], marker }) {
  return `<!DOCTYPE html>
${marker}
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="${escapeHtml(description)}">
  <meta name="robots" content="noindex">
  <meta name="color-scheme" content="light dark">
  <meta name="theme-color" content="#f5f6f2" media="(prefers-color-scheme: light)">
  <meta name="theme-color" content="#171a18" media="(prefers-color-scheme: dark)">
  <title data-en="${escapeHtml(titleEn)}">${escapeHtml(title)}</title>
  <script src="${base}access.js"></script>
  <script>siteAccess.guard("${base}index.html");</script>
  <link rel="icon" href="${base}assets/mark.svg" type="image/svg+xml">
  <link rel="stylesheet" href="${base}style.css">
  <script src="${base}i18n.js" defer></script>${scripts.map((src) => `\n  <script src="${base}${src}" defer></script>`).join("")}
</head>
<body>
  <a class="skip-link" href="#main" data-en="Skip to content">跳到正文</a>
${indent(masthead({ base, current }), 2)}

  <main id="main" tabindex="-1">
${indent(main, 4)}
  </main>

  <footer class="colophon">
    <a href="${base}index.html" data-en="Back to the homepage">回到主页</a>
  </footer>
</body>
</html>
`;
}
