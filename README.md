# 📚 Ma BDThèque

Application légère pour référencer les BD de votre bibliothèque, accessible depuis un navigateur (Firefox, Chrome, téléphone…).

- **Backend** : [PocketBase](https://pocketbase.io/) (un seul binaire, base SQLite embarquée, aucune dépendance à installer).
- **Frontend** : HTML/CSS/JS vanilla, responsive (ordinateur et mobile), servi directement par PocketBase.
- **Aucune dépendance npm/pip** : tout tient dans ce dépôt.

## Fonctionnalités

- Catalogue des albums avec couverture, titre, style, tome, année.
- Fiche détaillée : dessinateur, scénariste, coloriste, éditeur, collection, synopsis, couverture et 4ᵉ de couverture.
- Ajout d'une BD depuis le navigateur (photos de couverture incluses).
- Recherche instantanée par titre, style, auteur, éditeur ou collection.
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

## Structure

```
pb_migrations/   Migration qui crée la collection « albums » (automatique au démarrage)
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
| `style` | liste | Franco-belge, Manga, Comic US, Superhéros… |
| `dessinateur` | texte | Dessinateur |
| `scenariste` | texte | Scénariste |
| `coloriste` | texte | Coloriste |
| `editeur` | texte | Éditeur |
| `collection` | texte | Collection de l'éditeur |
| `tome` | texte | Tome / numéro / intégrale |
| `annee` | nombre | Année de publication |
| `synopsis` | éditeur | Raccourci du contenu |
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
