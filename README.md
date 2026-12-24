# Hautes Herbes

21 jeux de devinettes sur les 1 025 Pokémon, en français et en anglais (*Tall Grass*), avec un nouveau défi chaque jour.

> Projet de fan non officiel et gratuit, sans lien avec Nintendo, Creatures Inc., GAME FREAK ou The Pokémon Company.

## Les jeux

**Devinettes**

| Jeu | Principe |
| --- | --- |
| **Classique** | Compare types, région, couleur, stade, statut, taille et poids. Option Hardcore : 6 essais, aucun indice, points doublés. |
| **Silhouette** | Une ombre qui s'éclaire à chaque erreur. |
| **Cri** | Écoute le cri, trouve à qui il appartient. |
| **Gros plan** | Un détail zoomé 5 fois, qui recule à chaque erreur. |
| **Pixel** | Quelques gros carrés de couleur, de plus en plus fins. |
| **Description** | Une phrase du Pokédex, le nom effacé. |
| **Statistiques** | Le radar des six statistiques de base. |
| **Objets** | Un objet flou, sa famille et son prix. |
| **Fusion** | Deux Pokémon mélangés en une image : retrouve les deux. |
| **Cris mélangés** | Trois cris joués ensemble, à démêler. |

**Quiz**

| Jeu | Principe |
| --- | --- |
| **Quiz** | 10 questions sur les types, les évolutions et les records. |
| **Chromatique** | Un vrai chromatique parmi trois imposteurs repeints. |
| **Qui ment ?** | Une des affirmations est fausse. |
| **La Pesée** | Range 5 Pokémon dans l'ordre demandé. |
| **Duel de types** | Quel type est efficace contre l'autre ? La série s'arrête à la première erreur. |
| **Memory des cris** | Associe chaque cri à son Pokémon, seul ou à deux. |

**Arcade et amis**

| Jeu | Principe |
| --- | --- |
| **Survie** | 60 secondes pour nommer un maximum de Pokémon. |
| **Cueillette** | Attrape les baies qui tombent, évite les pierres. |
| **Course au fantôme** | Douze questions éclair contre ton propre record. |
| **Duel canapé** | Deux joueurs, un écran, chacun son tour. |
| **Défi entre amis** | Choisis un Pokémon et envoie le lien. |

## L'aventure

- Un compagnon de départ qui gagne de l'expérience à chaque partie, monte de niveau et évolue
- Neuf îles et 36 zones à ouvrir, avec des Pokémon sauvages propres à chacune
- Des captures à viser quand l'anneau est le plus petit
- Des combats au tour par tour contre 36 dresseurs, 9 gardiens et une Ligue de cinq adversaires
- Un élevage : les œufs éclosent en jouant, et une série de victoires attire les chromatiques
- Une fleur du jour gratuite et quatre fêtes de saison

## Le reste du site

- Pokédex complet : fiche, cri, version chromatique, statistiques, faiblesses et famille d'évolution
- Carte des neuf régions, album des Pokémon trouvés, archives des 30 derniers jours
- Le jardin : baies à planter, excursions, trois quêtes par jour et cadeau quotidien
- Neuf badges de région à gagner, puis une épreuve finale
- Un Pokémon compagnon qui se promène dans l'herbe, une météo qui change et un ciel qui suit l'heure
- Profil, 105 succès, œufs mystère, défi de la semaine, chromatiques à trouver
- Boutique : objets, 9 ambiances, cosses de capture, effets, cadres et titres, achetés avec les baies gagnées en jouant. Aucun paiement réel
- Musiques originales, sons de nature et cris, chacun avec son volume
- Sauvegarde dans un fichier et image de résultat à partager
- Graphiques de progression, tutoriel, et quelques secrets dans l'herbe

## Vie privée

Pas de compte, pas de serveur, pas de publicité ni de mesure d'audience. La progression reste dans le navigateur (`localStorage`). Le site charge seulement ses polices (Google Fonts), les images et les cris (jsDelivr) et les descriptions (PokéAPI).

## Lancer le projet

Il faut Node.js 20 ou plus récent.

```bash
npm install
npm run dev
```

Le site s'ouvre sur http://localhost:5182.

| Commande | Effet |
| --- | --- |
| `npm run build` | Vérifie les types et construit le site dans `dist/` |
| `npm run preview` | Sert la version construite |
| `node scripts/fetch-data.mjs` | Régénère les données depuis PokéAPI |

## Mise en ligne

Le workflow `.github/workflows/deploy.yml` publie le site sur GitHub Pages à chaque envoi sur `main`. Dans les réglages du dépôt, choisir **Pages → Source → GitHub Actions**.

## Technique

React 18, TypeScript, Vite, Tailwind CSS et Framer Motion. Les défis du jour sont tirés d'une graine fondée sur la date : tout le monde joue le même, sans serveur.

## Crédits

Données, images et cris : [PokéAPI](https://pokeapi.co). Pokémon et ses personnages appartiennent à Nintendo, Creatures Inc. et GAME FREAK. Le code est sous licence MIT (voir `LICENSE`), qui ne couvre pas ces contenus.
