const API = "/api/collections/albums/records";

const grid = document.getElementById("grid");
const empty = document.getElementById("empty");
const count = document.getElementById("count");
const search = document.getElementById("search");
const detail = document.getElementById("detail");
const detailContent = document.getElementById("detail-content");
const formDialog = document.getElementById("form-dialog");
const form = document.getElementById("album-form");
const formError = document.getElementById("form-error");

let records = [];

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
}[c]));

const fileUrl = (record, field, thumb = false) => {
  const name = record[field];
  if (!name) return null;
  const base = `/api/files/albums/${record.id}/${name}`;
  return thumb ? `${base}?thumb=300x450` : base;
};

async function loadRecords() {
  const res = await fetch(`${API}?perPage=200&sort=titre`);
  if (!res.ok) {
    count.textContent = "Erreur de chargement de la bibliothèque.";
    return;
  }
  records = (await res.json()).items;
  renderGrid();
}

function renderGrid() {
  const q = search.value.trim().toLowerCase();
  const filtered = q
    ? records.filter((r) =>
        [r.titre, r.style, r.dessinateur, r.scenariste, r.editeur, r.collection]
          .join(" ").toLowerCase().includes(q))
    : records;

  count.textContent = `${filtered.length} BD${filtered.length > 1 ? "s" : ""}`;
  empty.hidden = filtered.length > 0;
  grid.innerHTML = "";

  for (const r of filtered) {
    const cover = fileUrl(r, "couverture", true);
    const card = document.createElement("article");
    card.className = "card";
    card.innerHTML = `
      <div class="cover">
        ${cover
          ? `<img src="${esc(cover)}" alt="Couverture de ${esc(r.titre)}" loading="lazy">`
          : `<span class="placeholder">📖</span>`}
      </div>
      <div class="card-body">
        <h2>${esc(r.titre)}</h2>
        <p class="meta">${[r.tome, r.annee].filter(Boolean).map(esc).join(" · ")}</p>
        ${r.style ? `<span class="badge">${esc(r.style)}</span>` : ""}
      </div>`;
    card.addEventListener("click", () => openDetail(r));
    grid.appendChild(card);
  }
}

function openDetail(r) {
  const cover = fileUrl(r, "couverture");
  const back = fileUrl(r, "quatrieme_couverture");
  const person = (label, value) => value
    ? `<div class="field"><dt>${label}</dt><dd>${esc(value)}</dd></div>` : "";

  detailContent.innerHTML = `
    <div class="covers">
      ${cover ? `<figure><img src="${esc(cover)}" alt="Couverture"><figcaption>Couverture</figcaption></figure>` : ""}
      ${back ? `<figure><img src="${esc(back)}" alt="Quatrième de couverture"><figcaption>4<sup>e</sup> de couverture</figcaption></figure>` : ""}
      ${!cover && !back ? `<p class="empty">Pas d'image.</p>` : ""}
    </div>
    <h2>${esc(r.titre)}</h2>
    <dl class="fields">
      ${person("Style", r.style)}
      ${person("Dessinateur", r.dessinateur)}
      ${person("Scénariste", r.scenariste)}
      ${person("Coloriste", r.coloriste)}
      ${person("Éditeur", r.editeur)}
      ${person("Collection", r.collection)}
      ${person("Tome", r.tome)}
      ${person("Année", r.annee)}
    </dl>
    ${r.synopsis ? `<h3>Synopsis</h3><div class="synopsis">${r.synopsis}</div>` : ""}`;
  detail.showModal();
}

document.getElementById("btn-add").addEventListener("click", () => {
  form.reset();
  formError.hidden = true;
  formDialog.showModal();
});

search.addEventListener("input", renderGrid);

document.querySelectorAll("[data-close]").forEach((btn) =>
  btn.addEventListener("click", () => btn.closest("dialog").close()));

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  formError.hidden = true;
  const data = new FormData(form);
  for (const key of ["style", "dessinateur", "scenariste", "coloriste", "editeur", "collection", "tome", "annee", "synopsis"]) {
    if (!data.get(key)) data.delete(key);
  }
  for (const key of ["couverture", "quatrieme_couverture"]) {
    if (!data.get(key) || data.get(key).size === 0) data.delete(key);
  }
  try {
    const res = await fetch(API, { method: "POST", body: data });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(Object.values(err.data || {}).map((d) => d.message).join(" ") || res.statusText);
    }
    formDialog.close();
    await loadRecords();
  } catch (err) {
    formError.textContent = `Erreur : ${err.message}`;
    formError.hidden = false;
  }
});

loadRecords();
