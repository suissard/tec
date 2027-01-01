# ✏️ Modifier les textes du site

Tous les textes du site (pages, boutons, formulaires, messages) sont regroupés dans **un seul fichier** :
[`src/data/content.json`](../src/data/content.json).

Le fichier est intégré au site **au moment du build** : une modification est en
ligne au prochain déploiement (push sur `main` → workflow *Deploy*). En local,
`npm run dev` recharge la page dès la sauvegarde.

> Les listes d'**associations**, d'**événements** et d'**actualités** sont dans le
> même dossier [`src/data/`](../src/data/) : `associations.json`,
> `evenements.json` et `news.json`.

---

## Organisation du fichier

| Clé | Contenu |
|---|---|
| `site` | Langue (`locale`), nom, titre et description par défaut (SEO), réseaux sociaux |
| `navigation` | Menu de l'en-tête (desktop et mobile), bouton Discord |
| `layout` | Bandeau des chiffres clés, appel à l'adhésion, pied de page, bannière cookies |
| `ui` | Textes des composants : boutons, statuts, notifications, libellés d'accessibilité |
| `forms` | Formulaires : champs, aides, listes d'options, messages d'erreur (`forms.validation`) |
| `pages.<page>` | Textes de chaque page : `home`, `about`, `events`, `associations`, `contact`, `legal`, `volunteer`, `adhesion`, `notFound` |

Chaque page possède un bloc `meta` : `title` (titre de l'onglet, suivi de
`| TEC`) et `description` (résumé affiché par les moteurs de recherche).

## Règles d'écriture

- **Titres en deux couleurs** : le **dernier mot** d'un titre (`hero.title`,
  `events.title`…) s'affiche en rouge. Pour mettre en rouge plusieurs mots,
  ajoutez `"highlight": "fin du titre"`.
- **Retour à la ligne** : `\n` dans le texte.
- **Lien** : syntaxe Markdown `[texte du lien](cible)` :
  - page du site : `[nos mentions légales](/mentions-legales)` ;
  - ancre de la page courante : `[Cookies](#cookies)` ;
  - email : `[contact@toulouse-esport-connect.fr](mailto:contact@toulouse-esport-connect.fr)` ;
  - site externe (nouvel onglet) : `[Discord](https://discord.gg/…)`.
- **Texte à trous** : `{name}`, `{count}`… sont remplacés à l'affichage. On peut les
  déplacer dans la phrase, jamais les supprimer ni les traduire.
- **Singulier / pluriel** : `{ "one": "{count} résultat", "other": "{count} résultats" }`.
- Le HTML n'est **pas** interprété (il s'affiche tel quel).
- **Boutons et liens de menu** : `{ "label": "…", "route": "Events" }`. Valeurs
  de `route` possibles : `Home`, `About`, `Services`, `Events`, `Associations`,
  `Contact`, `Legal`, `Volunteer`, `Adhesion`. Ancre facultative :
  `"hash": "rgpd"`.
- Les listes (FAQ, jalons, membres du bureau, partenaires, sections des mentions
  légales, formules d'adhésion…) acceptent l'ajout, la suppression et le
  réordonnancement d'éléments.

## Contrôle automatique

Le fichier est vérifié par le schéma
[`src/utils/contentSchema.ts`](../src/utils/contentSchema.ts). En cas d'erreur
(texte vide, clé mal orthographiée, route inconnue, JSON mal formé), **le build
échoue** et liste les champs à corriger, par exemple :

```
[content] src/data/content.json contient 2 erreur(s) :
  - pages.home.hero.primaryButton.route : Option invalide : une valeur parmi "Home"|… attendue
  - pages.about.mission : Clé non reconnue : "titre"
```

Le site en ligne n'est donc jamais remplacé par une version cassée. Pour vérifier
avant de pousser : `npm run build` (ou `npm run test:unit`).

## Hors du fichier

- Associations, événements et actualités : `associations.json`, `evenements.json`,
  `news.json`.
- Les messages techniques destinés aux développeurs (`src/services/api.ts`).

## Ajouter une langue

Le site est aujourd'hui en français uniquement. La structure est prête :

1. copier `content.json` (ex. `content.en.json`), traduire les textes et passer
   `site.locale` à `en-GB` (dates, nombres, tris et pluriels suivent) ;
2. ne pas traduire les clés, les `route`, `id`, `icon` ni les `{variables}` ;
3. reste à développer : le choix de la langue dans `src/utils/content.ts`, un
   sélecteur dans l'en-tête, et la traduction des trois fichiers de données.

Les options `interests` du formulaire bénévole sont enregistrées
avec leur libellé : prévoir des identifiants stables avant d'ouvrir une 2ᵉ langue.

## Dans le code

```ts
import { format, forms, plural, ui } from '@/utils/content';

ui.common.close; // 'Fermer'
format(ui.pagination.page, { page: 2 }); // 'Page 2'
plural(3, ui.associations.resultsCount); // '3 résultats'
```

Une nouvelle clé se déclare dans `content.json` **et** dans `contentSchema.ts`.

## Ajouter une actualité

1. Déposer l'image dans `public/media/actualites/` (format 16:9, 1200 × 675, `.webp`).
2. Ajouter un bloc dans `src/data/news.json` : `id`, `title`, `date`, `image`,
   `imageAlt`, `excerpt` (200 caractères maximum) et `content` (un texte par paragraphe).

L'accueil met en avant la plus récente et place les deux précédentes dans la
petite colonne. Les plus anciennes restent dans le fichier sans être affichées.
