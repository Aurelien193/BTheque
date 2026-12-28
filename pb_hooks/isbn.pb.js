// Remplissage automatique depuis l'API SRU de la BnF (catalogue.bnf.fr).
// GET /api/bdtheque/isbn/{isbn} -> notice UNIMARC convertie en JSON pour le formulaire.
// NB : le handler doit être autonome (pas de dépendances au scope du fichier).

routerAdd("GET", "/api/bdtheque/isbn/{isbn}", function (e) {
  function utf8Decode(bytes) {
    var out = [];
    var i = 0;
    while (i < bytes.length) {
      var b = bytes[i];
      var code;
      if (b < 0x80) {
        code = b;
        i += 1;
      } else if (b < 0xE0) {
        code = ((b & 0x1F) << 6) | (bytes[i + 1] & 0x3F);
        i += 2;
      } else if (b < 0xF0) {
        code = ((b & 0x0F) << 12) | ((bytes[i + 1] & 0x3F) << 6) | (bytes[i + 2] & 0x3F);
        i += 3;
      } else {
        code = ((b & 0x07) << 18) | ((bytes[i + 1] & 0x3F) << 12) | ((bytes[i + 2] & 0x3F) << 6) | (bytes[i + 3] & 0x3F);
        i += 4;
      }
      if (code > 0xFFFF) {
        code -= 0x10000;
        out.push(String.fromCharCode(0xD800 + (code >> 10), 0xDC00 + (code & 0x3FF)));
      } else {
        out.push(String.fromCharCode(code));
      }
    }
    return out.join("").replace(/^﻿/, "");
  }

  function decodeEntities(s) {
    return s.replace(/&(#x?[0-9a-fA-F]+|\w+);/g, function (m, code) {
      if (code === "amp") return "&";
      if (code === "lt") return "<";
      if (code === "gt") return ">";
      if (code === "quot") return '"';
      if (code === "apos") return "'";
      if (code.charAt(0) === "#") {
        var num = (code.charAt(1) === "x" || code.charAt(1) === "X")
          ? parseInt(code.slice(2), 16)
          : parseInt(code.slice(1), 10);
        return String.fromCharCode(num);
      }
      return m;
    });
  }

  function subfields(rec, tag) {
    var out = [];
    var re = new RegExp('<mxc:datafield tag="' + tag + '"[^>]*>([\\s\\S]*?)</mxc:datafield>', "g");
    var m;
    while ((m = re.exec(rec)) !== null) {
      var subs = {};
      var subRe = /<mxc:subfield code="(.)">([\s\S]*?)<\/mxc:subfield>/g;
      var s;
      while ((s = subRe.exec(m[1])) !== null) {
        var code = s[1];
        var val = decodeEntities(s[2].replace(/^\s+|\s+$/g, ""));
        if (subs[code] === undefined) subs[code] = [];
        subs[code].push(val);
      }
      out.push(subs);
    }
    return out;
  }

  function first(list, code) {
    if (!list || !list[code] || !list[code].length) return "";
    return list[code][0];
  }

  try {
    var isbn = (e.request.pathValue("isbn") || "").replace(/[-\s]/g, "").toUpperCase();
    if (!/^(?:\d{9}[\dX]|\d{13})$/.test(isbn)) {
      return e.json(400, { error: "ISBN invalide : 10 ou 13 chiffres attendus." });
    }

    var url = "https://catalogue.bnf.fr/api/SRU?version=1.2&operation=searchRetrieve&maximumRecords=1"
      + "&query=bib.isbn%20all%20%22" + isbn + "%22";

    var res;
    try {
      res = $http.send({ url: url, method: "GET", timeout: 30 });
    } catch (err) {
      return e.json(503, { error: "API BnF injoignable : réseau indisponible ou délai dépassé." });
    }
    if (res.statusCode !== 200) {
      return e.json(502, { error: "L'API BnF a renvoyé une erreur (HTTP " + res.statusCode + ")." });
    }

    var xml = utf8Decode(res.body);
    var totalMatch = xml.match(/<srw:numberOfRecords>(\d+)<\/srw:numberOfRecords>/);
    if (!totalMatch || parseInt(totalMatch[1], 10) === 0) {
      return e.json(404, { error: "Aucune notice BnF pour l'ISBN " + isbn + "." });
    }
    var recMatch = xml.match(/<srw:recordData>([\s\S]*?)<\/srw:recordData>/);
    if (!recMatch) {
      return e.json(502, { error: "Réponse BnF inexploitable." });
    }
    var rec = recMatch[1];

    var f200 = subfields(rec, "200")[0] || {};
    var f210 = subfields(rec, "210")[0] || {};
    var f215 = subfields(rec, "215")[0] || {};
    var f225 = subfields(rec, "225")[0] || {};
    var f330 = subfields(rec, "330")[0] || {};
    var f073 = subfields(rec, "073")[0] || {};
    var f010 = subfields(rec, "010")[0] || {};

    var titre = first(f200, "a");
    var sousTitre = first(f200, "e");
    if (sousTitre) titre += " : " + sousTitre;

    var nbPages = 0;
    var pagesMatch = first(f215, "a").match(/(\d+)\s*p\b/);
    if (pagesMatch) nbPages = parseInt(pagesMatch[1], 10);

    var scenaristes = [];
    var dessinateurs = [];
    ["700", "701", "702"].forEach(function (tag) {
      subfields(rec, tag).forEach(function (f) {
        var nom = [first(f, "b"), first(f, "a")].filter(Boolean).join(" ");
        if (!nom) return;
        var role = first(f, "4");
        if (role === "070") scenaristes.push(nom);
        if (role === "440") dessinateurs.push(nom);
      });
    });

    var urlMatch = rec.match(/<mxc:controlfield tag="003">([^<]+)<\/mxc:controlfield>/);

    var out = {
      isbn: first(f073, "a") || first(f010, "a").replace(/-/g, "") || isbn,
      titre: titre,
      tome: first(f200, "h"),
      scenariste: scenaristes.join(", "),
      dessinateur: dessinateurs.join(", "),
      editeur: first(f210, "c"),
      date_edition: first(f210, "d"),
      nb_pages: nbPages,
      collection: first(f225, "a"),
      synopsis: first(f330, "a"),
      url: urlMatch ? decodeEntities(urlMatch[1]) : "",
    };
    return e.json(200, out);
  } catch (err) {
    return e.json(500, { error: "Erreur lors du traitement de la notice BnF.", detail: String(err), stack: err && err.stack ? String(err.stack).slice(0, 600) : "" });
  }
});
