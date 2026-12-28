migrate((app) => {
  const collection = app.findCollectionByNameOrId("albums");
  collection.fields.add(new TextField({ name: "isbn", min: 10, max: 17 }));
  collection.fields.add(new TextField({ name: "date_edition", max: 50 }));
  collection.fields.add(new NumberField({ name: "nb_pages", onlyInt: true, min: 0, max: 100000 }));
  collection.fields.removeByName("annee");
  // ISBN unique (hors tirets/espaces/casse), mais plusieurs fiches sans ISBN restent autorisées.
  collection.indexes.push("CREATE UNIQUE INDEX idx_albums_isbn_unique ON albums (upper(replace(replace(isbn, '-', ''), ' ', ''))) WHERE isbn != ''");
  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("albums");
  collection.fields.removeByName("isbn");
  collection.fields.removeByName("date_edition");
  collection.fields.removeByName("nb_pages");
  collection.fields.add(new NumberField({ name: "annee", onlyInt: true, min: 1900, max: 2100 }));
  for (let i = collection.indexes.length - 1; i >= 0; i--) {
    if (collection.indexes[i].indexOf("idx_albums_isbn_unique") !== -1) {
      collection.indexes.splice(i, 1);
    }
  }
  return app.save(collection);
});
