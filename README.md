# 📚 Ma BDThèque

Application légère pour référencer les BD de votre bibliothèque, accessible depuis un navigateur (Firefox, Chrome, téléphone…).

- **Backend** : [PocketBase](https://pocketbase.io/) (un seul binaire, base SQLite embarquée, aucune dépendance à installer).
- **Frontend** : HTML/CSS/JS vanilla, responsive (ordinateur et mobile), servi directement par PocketBase.
- **Remplissage automatique** des informations depuis l'API gratuite de la BnF via l'ISBN.
- **Aucune dépendance npm/pip** : tout tient dans ce dépôt.

## Fonctionnalités

- Catalogue des albums avec couverture, titre, style, tome, date d'édition.
- Fiche détaillée : ISBN, dessinateur, scénariste, coloriste, éditeur, collection, numéro dans la série, date d'édition, nombre de pages, résumé, couverture et 4ᵉ de couverture.
- Ajout d'une BD depuis le navigateur (photos de couverture incluses).
- **Saisie de l'ISBN → interrogation automatique de l'API BnF** (si le réseau est disponible) et remplissage des champs vides : titre, scénariste, dessinateur, éditeur, collection, tome, date d'édition, nombre de pages, résumé.
- Recherche instantanée par titre, ISBN, style, auteur, éditeur ou collection.
- Modification / suppression via l'admin PocketBase (voir plus bas).

## Démarrage rapide

Prérequis : `curl` et `unzip` (pour télécharger PocketBase au premier lancement).

```bash
bash run.sh
```

Puis ouvrez **http://127.0.0.1:8090** dans votre navigateur.

Au premier lancement, `run.sh` télécharge PocketBase `0.40.6` à la racine du projet (fichier `pocketbase`, ignoré par git).

### Compte administrateur

Pour modifier ou supprimer des fiches (ou adapter la base), créez un compte superutilisateur :

```bash
./pocketbase superuser create vous@exemple.fr 'MotDePasseSecure'
```

Puis connectez-vous à l'admin sur **http://127.0.0.1:8090/_/**.

## Accéder depuis votre téléphone

Sur le même réseau que le serveur :

```bash
./pocketbase serve --http=0.0.0.0:8090
```

Puis ouvrez `http://IP-DU-SERVEUR:8090` sur le téléphone.

> La recherche BnF automatique nécessite que **le serveur** ait accès à Internet (l'appel API part de PocketBase, pas du navigateur).

## Remplissage automatique via la BnF

Dans le formulaire d'ajout, saisissez l'ISBN puis quittez le champ (ou validez) : le serveur interroge l'API SRU de la BnF (`catalogue.bnf.fr`) et remplit les champs.

- Seuls les **champs vides** sont remplis ; une nouvelle recherche remplace les valeurs précédemment rempllies automatiquement, jamais vos saisies manuelles.
- Le **scénariste** et le **dessinateur** sont déduits des rôles BnF (codes UNIMARC 070 = texte, 440 = dessin). Le **coloriste** n'est pas déduit : à renseigner manuellement.
- Le **résumé** correspond au résumé Electre de la notice BnF (champ 330), le **numéro dans la série** au numéro de tome (champ 200 $h), le **nombre de pages** à la description matérielle (champ 215).
- Messages d'erreur gérés : ISBN invalide, ISBN introuvable dans le catalogue BnF, API BnF en erreur ou injoignable (réseau coupé) — la saisie manuelle reste possible dans tous les cas.
- Un lien vers la notice BnF est affiché après chaque recherche.

Le point d'accès est le hook `pb_hooks/isbn.pb.js` : `GET /api/bdtheque/isbn/{isbn}`.

## Structure

```
pb_migrations/   Migrations qui créent/met à jour la collection « albums » (automatique au démarrage)
pb_hooks/        Hooks JavaScript PocketBase
  isbn.pb.js     Route de recherche BnF par ISBN (API SRU)
pb_public/       Frontend web servi par PocketBase
  index.html     Pages et fenêtres (fiche, formulaire)
  app.js         Logique frontend (appels API REST, aucun framework)
  style.css      Style responsive mobile-first
run.sh           Télécharge PocketBase si absent puis lance le serveur
```

## Champs de la collection `albums`

| Champ | Type | Description |
|---|---|---|
| `titre` | texte (obligatoire) | Titre de la BD |
| `isbn` | texte (10 à 17 car.) | ISBN **unique** (doublons refusés, tirets/espaces ignorés), clé de recherche BnF |
| `style` | liste | Franco-belge, Manga, Comic US, Superhéros… |
| `dessinateur` | texte | Dessinateur (rôle BnF 440) |
| `scenariste` | texte | Scénariste (rôle BnF 070) |
| `coloriste` | texte | Coloriste |
| `editeur` | texte | Éditeur |
| `collection` | texte | Collection / série de l'éditeur |
| `tome` | texte | Numéro dans la série |
| `date_edition` | texte | Date d'édition (ex. `2012`, `DL 2012-`) |
| `nb_pages` | nombre | Nombre de pages |
| `synopsis` | éditeur | Résumé / raccourci du contenu |
| `couverture` | image (max 5 Mo) | Couverture, vignette 300×450 |
| `quatrieme_couverture` | image (max 5 Mo) | Dos de la BD (4ᵉ de couverture) |

## Droits d'accès (règles API)

- Lecture (liste/fiche) : **public**.
- Création : **publique** (le formulaire du site fonctionne sans compte).
- Modification / suppression : **superutilisateur uniquement** (admin PocketBase).

> ⚠️ Si vous exposez l'application sur Internet, pensez à restreindre la règle `create` de la collection `albums` dans l'admin (`/_/` → Collections → albums → API rules), et à servir le site en HTTPS via un reverse proxy.

## Données

Tout est stocké dans `pb_data/` (SQLite + images), ignoré par git. Sauvegardez ce dossier pour sauvegarder votre bibliothèque.

## Mise à jour de PocketBase

Éditez `PB_VERSION` dans `run.sh` et supprimez le binaire `pocketbase` pour réinstaller.
