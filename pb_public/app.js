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
const isbnStatus = document.getElementById("isbn-status");

let records = [];
// Champs remplis automatiquement par la BnF : on les écrase lors d'une
// nouvelle recherche, mais jamais une valeur saisie manuellement.
let bnfFilled = new Set();
let lastIsbnQuery = "";

const BNF_FIELDS = ["titre", "tome", "scenariste", "dessinateur", "editeur", "date_edition", "nb_pages", "collection", "synopsis"];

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
        [r.titre, r.style, r.dessinateur, r.scenariste, r.editeur, r.collection, r.isbn]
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
        <p class="meta">${[r.tome, r.date_edition].filter(Boolean).map(esc).join(" · ")}</p>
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
      ${person("ISBN", r.isbn)}
      ${person("Style", r.style)}
      ${person("Dessinateur", r.dessinateur)}
      ${person("Scénariste", r.scenariste)}
      ${person("Coloriste", r.coloriste)}
      ${person("Éditeur", r.editeur)}
      ${person("Collection", r.collection)}
      ${person("N° dans la série", r.tome)}
      ${person("Date d'édition", r.date_edition)}
      ${person("Pages", r.nb_pages ? `${r.nb_pages} p.` : "")}
    </dl>
    ${r.synopsis ? `<h3>Résumé</h3><div class="synopsis">${r.synopsis}</div>` : ""}`;
  detail.showModal();
}

function showIsbnStatus(html, isError = false) {
  isbnStatus.innerHTML = html;
  isbnStatus.classList.toggle("error", isError);
  isbnStatus.hidden = false;
}

function applyBnf(data) {
  for (const key of BNF_FIELDS) {
    const value = data[key];
    if (value === undefined || value === null || value === "") continue;
    const field = form.elements[key];
    if (!field) continue;
    if (field.value === "" || bnfFilled.has(key)) {
      field.value = value;
      bnfFilled.add(key);
    }
  }
  if (data.isbn) form.elements.isbn.value = data.isbn;
}

async function lookupIsbn() {
  const raw = form.elements.isbn.value;
  const isbn = raw.replace(/[-\s]/g, "").toUpperCase();
  if (!isbn || isbn === lastIsbnQuery) return;
  if (!/^(?:\d{9}[\dX]|\d{13})$/.test(isbn)) {
    showIsbnStatus("ISBN invalide : 10 ou 13 chiffres attendus.", true);
    return;
  }
  lastIsbnQuery = isbn;
  showIsbnStatus("Interrogation de la BnF…");
  try {
    const res = await fetch(`/api/bdtheque/isbn/${isbn}`);
    const data = await res.json();
    if (!res.ok) {
      showIsbnStatus(esc(data.error || `Erreur BnF (HTTP ${res.status}).`), true);
      return;
    }
    applyBnf(data);
    const parts = [data.titre ? esc(data.titre) : esc(isbn)];
    if (data.scenariste) parts.push(`scénario ${esc(data.scenariste)}`);
    if (data.dessinateur) parts.push(`dessin ${esc(data.dessinateur)}`);
    let msg = `Notice BnF trouvée : ${parts.join(" — ")}.`;
    if (data.url) msg += ` <a href="${esc(data.url)}" target="_blank" rel="noopener">Voir la notice</a>`;
    showIsbnStatus(msg);
  } catch (err) {
    showIsbnStatus("Réseau indisponible : impossible de joindre la BnF. Saisie manuelle toujours possible.", true);
  }
}

document.getElementById("btn-add").addEventListener("click", () => {
  form.reset();
  bnfFilled = new Set();
  lastIsbnQuery = "";
  isbnStatus.hidden = true;
  formError.hidden = true;
  formDialog.showModal();
});

search.addEventListener("input", renderGrid);

form.elements.isbn.addEventListener("change", lookupIsbn);
form.elements.isbn.addEventListener("input", () => bnfFilled.delete("isbn"));
for (const key of BNF_FIELDS) {
  form.elements[key].addEventListener("input", () => bnfFilled.delete(key));
}

document.querySelectorAll("[data-close]").forEach((btn) =>
  btn.addEventListener("click", () => btn.closest("dialog").close()));

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  formError.hidden = true;
  const isbnInput = form.elements.isbn;
  if (isbnInput.value) isbnInput.value = isbnInput.value.replace(/[-\s]/g, "").toUpperCase();
  const data = new FormData(form);
  for (const key of ["style", "isbn", "dessinateur", "scenariste", "coloriste", "editeur", "collection", "tome", "date_edition", "nb_pages", "synopsis"]) {
    if (!data.get(key)) data.delete(key);
  }
  for (const key of ["couverture", "quatrieme_couverture"]) {
    if (!data.get(key) || data.get(key).size === 0) data.delete(key);
  }
  try {
    const res = await fetch(API, { method: "POST", body: data });
    if (!res.ok) {
      const err = await res.json();
      const messages = Object.values(err.data || {}).map((d) => d.message).join(" ");
      throw new Error(messages || (res.status === 400
        ? "ISBN déjà présent dans la bibliothèque ou donnée invalide."
        : res.statusText));
    }
    formDialog.close();
    await loadRecords();
  } catch (err) {
    formError.textContent = `Erreur : ${err.message}`;
    formError.hidden = false;
  }
});

loadRecords();
