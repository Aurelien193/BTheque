migrate((app) => {
  const albums = new Collection({
    name: "albums",
    type: "base",
    listRule: "",
    viewRule: "",
    createRule: "",
    updateRule: null,
    deleteRule: null,
    fields: [
      {
        name: "titre",
        type: "text",
        required: true,
        max: 255,
      },
      {
        name: "style",
        type: "select",
        maxSelect: 1,
        values: [
          "Franco-belge",
          "Manga",
          "Comic US",
          "Superhéros",
          "Aventure",
          "Fantasy",
          "Science-fiction",
          "Polar",
          "Humour",
          "Historique",
          "Autre",
        ],
      },
      {
        name: "dessinateur",
        type: "text",
        max: 255,
      },
      {
        name: "scenariste",
        type: "text",
        max: 255,
      },
      {
        name: "coloriste",
        type: "text",
        max: 255,
      },
      {
        name: "editeur",
        type: "text",
        max: 255,
      },
      {
        name: "collection",
        type: "text",
        max: 255,
      },
      {
        name: "tome",
        type: "text",
        max: 50,
      },
      {
        name: "annee",
        type: "number",
        onlyInt: true,
        min: 1900,
        max: 2100,
      },
      {
        name: "synopsis",
        type: "editor",
      },
      {
        name: "couverture",
        type: "file",
        maxSelect: 1,
        maxSize: 5242880,
        mimeTypes: ["image/jpeg", "image/png", "image/webp", "image/gif"],
        thumbs: ["300x450"],
      },
      {
        name: "quatrieme_couverture",
        type: "file",
        maxSelect: 1,
        maxSize: 5242880,
        mimeTypes: ["image/jpeg", "image/png", "image/webp", "image/gif"],
        thumbs: ["300x450"],
      },
    ],
  });
  return app.save(albums);
}, (app) => {
  const albums = app.findCollectionByNameOrId("albums");
  return app.delete(albums);
});
