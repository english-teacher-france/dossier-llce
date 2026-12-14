# Le Carnet LLCE — Terminale anglais

Site statique de méthode pour construire et préparer la présentation du dossier personnel en spécialité LLCER anglais, classe de Terminale.

## Fichiers

- `index.html` : page unique et ses sections pédagogiques.
- `styles.css` : identité éditoriale responsive, affichage mobile et styles d’impression.
- `app.js` : filtres/recherche, checklist sauvegardée localement, menu mobile et fiche imprimable.
- `data/guide.json` : thématiques, pistes de problématiques et checklist éditables.
- `favicon.svg` : icône du site.

## Prévisualiser localement

L’application charge `data/guide.json` via `fetch`. Depuis ce dossier, lance un serveur statique :

```sh
python3 -m http.server 8000
```

Puis visite `http://localhost:8000`.

## Déployer

Téléverse tous les fichiers et le dossier `data/` à la racine d’un hébergement statique, par exemple GitHub Pages ou Netlify. Aucune compilation, dépendance ou étape de build n’est nécessaire. Une connexion est nécessaire pour afficher les polices Google ; des polices de repli sont prévues.

## Contenus et références

Le contenu reprend les trois thématiques de Terminale LLCER anglais et les modalités de composition/oral indiquées dans la note de service publiée au Bulletin officiel spécial n° 2 du 13 février 2020. Il s’agit d’un support de méthode, pas d’un document officiel ni d’une grille de notation exhaustive. Vérifie les consignes applicables à ta session avec ton professeur et les pages officielles citées dans le site.
