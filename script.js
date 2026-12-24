/* The homepage is hidden until the access key has been entered in this tab (see access.js). */
const main = document.querySelector("#main");
const gate = document.querySelector("#gate");
const gateForm = document.querySelector("#gate-form");
const gateKey = document.querySelector("#gate-key");
const gateError = document.querySelector("#gate-error");
const description = document.querySelector('meta[name="description"]');

// Pages that may send a visitor here for the key and get them back through ?next=.
const RETURN_TO = ["notes/"];

const profile = {
  zh: {
    title: "Whyne Guo | AI 应用开发与 Agent 工程",
    description: "Whyne Guo，Meshy AI 全栈工程师，东南大学软件工程硕士在读，做 Agent 运行时和服务端。"
  },
  en: {
    title: "Whyne Guo | AI Application & Agent Engineering",
    description: "Whyne Guo, full-stack engineer at Meshy AI and master’s student at Southeast University, building agent runtimes and backend systems."
  }
};

// Until the key is entered, the tab shows only the gate's own title.
function applyMetadata(language) {
  document.title = main.hidden ? document.querySelector("#gate-title").textContent : profile[language].title;
  description.content = main.hidden ? document.querySelector("#gate-description").textContent : profile[language].description;
}
siteLanguage.onChange(applyMetadata);

function unlock() {
  gate.hidden = true;
  for (const element of document.querySelectorAll("[data-requires-key]")) element.hidden = false;
  applyMetadata(siteLanguage.language);
  document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView();
}

function returnTarget() {
  const next = new URLSearchParams(location.search).get("next");
  if (!next) return null;
  try {
    const target = new URL(next, location.href).href;
    return RETURN_TO.some((path) => target.startsWith(new URL(path, location.href).href)) ? target : null;
  } catch {
    return null;
  }
}

gateKey.addEventListener("input", () => {
  gateKey.removeAttribute("aria-invalid");
  gateError.textContent = "";
});

gateForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (gateKey.value !== "1234") {
    gateKey.setAttribute("aria-invalid", "true");
    gateError.textContent = siteLanguage.language === "en" ? "Incorrect access key. Try again." : "密钥不正确，请重试。";
    gateKey.select();
    return;
  }
  siteAccess.grant();
  const target = returnTarget();
  if (target) {
    location.replace(target);
    return;
  }
  gateForm.reset();
  unlock();
  main.focus({ preventScroll: true });
});

if (siteAccess.granted()) {
  unlock();
} else {
  gate.hidden = false;
  applyMetadata(siteLanguage.language);
  gateKey.focus();
}
