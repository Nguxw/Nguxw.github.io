/* Notes index: ?tag=Agent narrows the list. The tag links are ordinary links to that address,
   and without this script the page simply shows every note. */
(() => {
  const tag = new URLSearchParams(location.search).get("tag");
  const rows = [...document.querySelectorAll("#notes-all > li")];
  const matches = (row) => (row.dataset.tags ?? "").split("|").includes(tag);
  if (!tag || !rows.some(matches)) return;
  for (const row of rows) row.hidden = !matches(row);
  const filter = document.querySelector("#notes-filter");
  filter.querySelector("b").textContent = tag;
  filter.hidden = false;
})();
