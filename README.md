# Hors Cadre

Un t-shirt brodé qui donne accès au travail d’un photographe. Le QR code au dos ouvre une galerie mobile dont le photographe peut changer le contenu depuis son téléphone.

![Maquette du t-shirt blanc avec les carrés noirs du QR brodés dans le dos](t-shirt-blanc-qr-noir.png)

## Le concept

Hors Cadre est né d’une idée de cadeau pour un photographe. Pendant une séance, il peut récupérer ses clichés sur son téléphone, sélectionner ceux qu’il souhaite montrer et les publier. Les personnes qui scannent le t-shirt découvrent alors la sélection. La même adresse peut afficher un texte, une photo, un GIF ou un lien vers son Instagram professionnel.

## Choisir l’affichage public

Dans **Atelier**, choisis une carte puis renseigne le contenu. **Voir l’aperçu** permet de vérifier le brouillon avant de publier.

- **Photos** propose la disposition automatique ou les miniatures, même avec une petite sélection.
- **GIF** accepte un fichier GIF ou un lien Tenor.
- **Texte** affiche un message.
- **Vidéo** intègre un lien YouTube ou Vimeo si la vidéo autorise l’intégration.
- **Site externe** accepte une adresse HTTPS. Choisis un bouton, une redirection après cinq secondes ou un départ immédiat. Pendant une redirection immédiate, le QR ouvre le site externe sans laisser le temps de choisir un événement.
- **Instagram** affiche le lien vers le profil professionnel.

## Galeries privées d’événements

1. Dans **Atelier → Événements**, saisis le code de publication et choisis **Créer un événement**.
2. Donne un nom à l’événement, ajoute les images et choisis si les boutons de téléchargement seront visibles. Chaque événement accepte jusqu’à 50 images et 8 Mio.
3. Enregistre l’événement et partage le code généré avec les invités. Tu peux rouvrir l’événement dans l’atelier pour ajouter ou retirer des images.
4. Les invités scannent le QR du t-shirt, choisissent **Accéder à un événement** et saisissent leur code. Leur navigateur garde l’accès pendant 24 heures. **Quitter l’événement** permet de saisir un autre code.

Le code est partagé entre les invités du même événement. Toute personne qui le reçoit peut ouvrir cette galerie. Le Worker contrôle l’accès à chaque demande des photos et conserve les galeries dans le bucket R2 privé, sous `events/`. La liste et la modification des événements demandent le code de publication. Les galeries restent stockées séparément, ce qui augmente le stockage R2 à mesure que des événements sont créés.

## Deux parcours mobiles

| Après le scan | Dans l’atelier du photographe |
| --- | --- |
| Ouvrir la galerie dans le navigateur, découvrir les images puis accéder à Instagram. | Choisir des images dans le téléphone, vérifier la sélection et la publier. |
| <img src="galerie-visiteur.png" alt="Maquette mobile de la galerie visiteur" width="270"> | <img src="atelier-publication.png" alt="Maquette de l’atelier avant et après le choix des photos" width="480"> |

## État du projet

Ce dépôt présente la définition du produit et ses maquettes. Les besoins et critères de validation sont détaillés dans [le cahier des besoins](besoins.md).

Les visuels sont des maquettes générées avec ImageGen. Le motif QR du t-shirt illustre le placement et le rendu de la broderie. Le fichier destiné au brodeur sera généré à partir de l’adresse définitive.

## Essayer en local

Depuis le dossier du projet, avec Node.js 24 et PowerShell.

```powershell
$env:EDITOR_CODE = 'demo-locale-hors-cadre-2026'
$env:PORT = '3100'
node server.mjs
```

Ouvre [la galerie](http://127.0.0.1:3100/) et [l’atelier](http://127.0.0.1:3100/atelier). La galerie est vide au premier démarrage. Publie une première sélection avec le code de test ci-dessus, puis actualise la galerie. Pour tester la grille, publie au moins 11 images. Le fichier local `publication.json` se trouve par défaut dans `.hors-cadre-data/`. Le code d’exemple est réservé aux essais locaux.

## Où modifier le code

| Si tu veux changer… | Ouvre… |
| --- | --- |
| Le seuil des miniatures, la taille et le nombre maximal d’images ou le quota quotidien | [worker/config.mjs](worker/config.mjs) |
| Les couleurs, les tailles et les grilles | [worker/pages/styles.mjs](worker/pages/styles.mjs) |
| Ce que voit le visiteur ou les boutons de téléchargement | [worker/pages/gallery.mjs](worker/pages/gallery.mjs) |
| Le formulaire, la compression des images ou l’aperçu | [worker/pages/studio.mjs](worker/pages/studio.mjs) |
| La validation du code et l’enregistrement de la publication | [worker/publication.mjs](worker/publication.mjs) |
| Les routes de la galerie publique | [worker/index.mjs](worker/index.mjs) |
| Les codes invités et le stockage des événements | [worker/events.mjs](worker/events.mjs) |

Quand le visiteur scanne le QR, le navigateur demande `GET /`. Le serveur renvoie la galerie avec le lien vers les événements. En mode Instagram, la galerie affiche un bouton vers le profil. Le JavaScript de la galerie appelle ensuite `GET /publication` pour afficher le contenu. Quand le photographe clique sur **Publier**, l’atelier envoie `PUT /publication` avec son code. Le serveur vérifie le code, la sélection et le quota, puis remplace la publication stockée. Les fichiers téléchargés sont les images publiées. Les JPEG sont redimensionnés à 1 500 pixels maximum sur le côté le plus long. Dans l’atelier, **Autoriser le téléchargement des images** active les boutons de téléchargement pour la publication. Le réglage est coché pour les anciennes publications. Le téléchargement de plusieurs fichiers produit un ZIP. Décocher la case masque les boutons. Les images restent visibles et peuvent être enregistrées depuis le navigateur. Un GIF Tenor s’affiche via le lecteur Tenor.

Pour un premier changement, modifie `thumbnailThreshold` dans `worker/config.mjs`, arrête le serveur avec `Ctrl+C`, relance-le et actualise la galerie. Le même seuil est lu par la galerie et affiché dans l’atelier.

## Hébergement indépendant

### Cloudflare Workers et R2

Depuis le dossier qui contient `wrangler.toml`, avec Node.js et npm. L’activation de R2 passe par la configuration de la facturation. Les dépassements du quota R2 sont payants. Garde Workers sur l’offre Free et le bucket en stockage Standard.

1. Connecte Wrangler à ton compte avec `npx wrangler login`.
2. Crée le bucket avec `npx wrangler r2 bucket create mr-hors-cadre-publications`. Laisse l’accès public au bucket désactivé.
3. Configure un nouveau code de publication avec `npx wrangler secret put EDITOR_CODE`. Saisis un secret aléatoire dédié à la production. Si Wrangler propose de créer le Worker pour ajouter le secret, accepte.
4. Déploie avec `npx wrangler deploy`. Le fichier `wrangler.toml` relie le Worker au stockage R2 et limite les tentatives de publication par adresse IP. Cette limite est approximative et s’applique par point de présence Cloudflare. Le quota applicatif de 1 000 publications réussies reste distinct.
5. Teste la galerie et l’atelier sur l’URL `workers.dev` renvoyée par Wrangler. Vérifie depuis un autre téléphone que la publication est visible, que le téléchargement fonctionne et qu’un mauvais code ne permet aucune modification.
6. Quand le domaine OVHcloud est réservé, ajoute-le comme zone dans Cloudflare. Chez OVHcloud, indique les serveurs DNS fournis par Cloudflare, puis ajoute `mr-hors-cadre.fr` comme domaine personnalisé du Worker. Génère le QR après avoir vérifié l’adresse publique en HTTPS.

[Déployer avec R2](https://developers.cloudflare.com/r2/api/workers/workers-api-usage/) · [Domaine personnalisé](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/)

### Autre hébergeur avec Node.js

Pour l’exécution sur Node.js 24, copier `server.mjs` et le dossier `worker/` complet en préservant leur arborescence. Sur Cloudflare, l’entrée est `worker/index.mjs` avec ses modules, une liaison vers un bucket R2 privé nommé `BUCKET` dans la configuration du Worker et le secret `EDITOR_CODE`. Le déploiement Cloudflare reste à vérifier.

1. Définir `EDITOR_CODE` dans les secrets de l’hébergeur avec un nouveau code aléatoire. Par exemple, la commande `node -e "console.log(require('node:crypto').randomBytes(24).toString('base64url'))"` génère un code.
2. Définir `HORS_CADRE_DATA_DIR` sur un répertoire privé inscriptible et persistant. Le fichier `publication.json` contient la publication en cours et peut être sauvegardé.
3. Démarrer avec `node server.mjs`. Définir `HOST` et `PORT` selon le routage de l’hébergeur. Par défaut, le serveur écoute sur `127.0.0.1:3000`.
4. Configurer HTTPS sur l’adresse publique via l’hébergeur ou le proxy inverse. Servir uniquement les réponses du serveur HTTP et garder le répertoire de données hors de la racine publique.
5. Publier une sélection d’essai depuis `/atelier`, puis contrôler la page `/` depuis un autre téléphone avant de générer le QR définitif.

Le déploiement démarre avec une galerie vide si aucun fichier de publication n’est présent. Une publication existante peut être récupérée depuis la route `/publication` du site précédent avec un accès autorisé, puis enregistrée comme `publication.json` dans le répertoire de données du nouveau serveur.
