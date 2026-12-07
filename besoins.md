# Cahier des besoins

## Utilisateurs

- **Le photographe** veut publier une sélection entre deux prises, depuis son téléphone.
- **Le visiteur** veut voir immédiatement le contenu promis par le scan, dans le navigateur de son téléphone.

## Besoins et critères de validation

| Besoin | Critère de validation |
| --- | --- |
| Ouvrir la galerie depuis le t-shirt | Le QR ouvre une page mobile publique sans installation ni compte. |
| Choisir les images sur téléphone | Le bouton « Choisir des photos » ouvre le sélecteur d’images. Le photographe peut sélectionner plusieurs fichiers et revoir son aperçu avant de publier. Le retrait individuel dans l’atelier reste à réaliser. |
| Contrôler ce qui devient public | La galerie conserve la publication précédente tant que le photographe n’a pas confirmé la nouvelle. La confirmation indique que la publication a réussi. |
| Choisir le contenu associé au QR | La même adresse affiche une sélection de photos ou de fichiers GIF, un GIF via un lien Tenor, un texte ou un lien vers le profil Instagram professionnel. |
| Partager les photos d’un événement | Le photographe crée une galerie privée dans l’atelier. Les invités scannent le QR du t-shirt et saisissent le code de l’événement pour accéder à sa galerie. |
| Protéger la publication | Une personne sans accès à l’atelier peut consulter la galerie, mais ses demandes de modification sont refusées. |
| Conserver les publications | Le dernier contenu publié reste accessible depuis un autre téléphone et après le redémarrage du service. |
| Garder une adresse durable | Le QR cible un domaine contrôlé par le propriétaire du projet, qui reste utilisable en cas de changement d’hébergeur. |

## Contraintes de conception

- **Mobile d’abord.** L’atelier met en premier le choix des photos et affiche l’action de publication à côté de la sélection.
- **Hébergement indépendant.** La galerie et l’atelier doivent fonctionner sans compte ChatGPT côté visiteurs ou photographe.
- **Broderie noire sur coton blanc.** Le tissu constitue la partie claire du QR. Tester un échantillon du vrai motif avec plusieurs téléphones, sur tissu à plat puis porté, avant la broderie définitive.
- **Budget récurrent réduit.** Vérifier les coûts du domaine, de l’hébergement et du stockage avant le choix final.

Le transfert automatique depuis l’appareil photo et les galeries d’archives restent hors du périmètre de la première version.

## Fonctionnement vérifié en local

- La galerie affiche la première image en grand jusqu’à 10 images. À partir de 11 images, elle affiche une grille de miniatures.
- Les visiteurs peuvent télécharger une image seule ou obtenir plusieurs images dans un ZIP. Un bouton télécharge toute la sélection publiée.
- L’atelier accepte jusqu’à 50 images dans une limite de 8 Mio par publication. Chaque publication remplace le contenu précédent.
- Le serveur demande le code à chaque publication et limite les publications réussies à 1 000 par jour, avec remise à zéro à minuit UTC.

Le déploiement indépendant sur Cloudflare et le raccordement de `mr-hors-cadre.fr` restent à faire. Le QR destiné à la broderie sera généré et testé après le raccordement.
