# NewVision Insight — Park Hyatt Istanbul – Maçka Palas

Projet Vercel autonome, destiné à Jules. **Ne pas transmettre ce ZIP au client.** Seuls l'URL de production et la clé d'accès doivent être communiqués au destinataire, idéalement par deux canaux différents.

## Déploiement recommandé (interface Vercel + dépôt Git privé)

1. Décompresser le ZIP dans un nouveau dossier. Importer **tous** les fichiers de ce dossier dans un dépôt Git privé (y compris `api`, `lib`, `private`, `public`, `vercel.json` et `package.json`). Ne jamais rendre le dépôt public : il contient le portail.
2. Dans Vercel : Add New → Project → importer ce dépôt. Choisir le Framework Preset **Other** et la racine du dossier où se trouve `vercel.json`. Laisser les paramètres définis par ce fichier : pas de commande de build, Output Directory `public`, fonctions Node.js (22.x). Ne pas déplacer `private/portal.html` dans `public`.
3. Dans Environment Variables, ajouter **NVI_ACCESS_KEY** avec la clé choisie par Jules, pour l'environnement **Production**. Utiliser une clé aléatoire unique de 24 caractères ou plus (minimum imposé : 16). La clé est sensible à la casse. Ne pas l'inscrire dans le code ou dans le dépôt. On peut en générer une dans un terminal Mac avec `openssl rand -hex 16`.
4. Déployer. Si la clé a été ajoutée ou changée après un déploiement, relancer un déploiement de production. Vérifier que le lien de production est accessible au prospect sans compte Vercel (la protection NVI doit rester active).
5. Réaliser les contrôles ci-dessous dans une fenêtre de navigation privée avant d'envoyer le lien au client.

## Alternative : Vercel CLI

Depuis le dossier décompressé, avec Node.js et un compte Vercel :

```sh
npx vercel login
npx vercel link
npx vercel env add NVI_ACCESS_KEY production
npx vercel --prod
```

Saisir la clé au prompt de `env add`. Si un projet existant est sélectionné, vérifier qu'il s'agit bien d'un projet distinct de Cape Bodrum. Ne pas utiliser un déploiement statique seul : les deux fonctions serveur sont indispensables. Le ZIP n'est pas à servir directement sur une URL publique.

## Contrôles de réception

- Ouvrir la racine de l'URL : page d'accès nominative Park Hyatt Istanbul – Maçka Palas, en anglais par défaut, bouton TR disponible.
- Ouvrir `/study` et `/api/study` sans connexion : retour à la page d'accès. `/private/portal.html` doit répondre 404 (ou être inaccessible).
- Essayer une mauvaise clé, puis une bonne clé sans cocher la confidentialité : accès refusé.
- Entrer la bonne clé et accepter les conditions : accès au portail client et à ses cinq vues. Vérifier EN/TR, cartographie, médias et les 150 critères. Aucun bouton d'édition ne doit être visible.
- Vérifier l’absence du bouton Sign out / Çıkış et la présence du crédit Hyatt sur les photographies officielles. La session expire après 12 h. Pour tester un nouvel accès, utiliser une nouvelle fenêtre privée après avoir fermé les précédentes.
- Vérifier le rendu sur mobile et la lecture des médias distants avec une connexion internet. Les contenus déjà intégrés dans le fichier sont conservés.

## Architecture et confidentialité

- `public/index.html` : seule page publique, écran d'accès EN/TR, conditions de confidentialité et identité de l'établissement.
- `private/portal.html` : version client non modifiable dans l'interface, EN/TR, issue du dernier portail fourni. Aucun fichier de version éditable n'est inclus. Le choix initial de langue est conservé. Le bouton de déconnexion a été retiré et les photographies officielles Hyatt portent leur crédit.
- `api/access.js` : validation côté serveur de la clé et de la case de confidentialité. Émet un cookie de session signé, HttpOnly, Secure et SameSite=Lax. Session valable 12 h ; le mécanisme serveur de déconnexion reste disponible mais aucun bouton n’est affiché dans le portail.
- `api/study.js` : contrôle de session avant chaque accès à la page. Le portail (environ 9,6 Mo) est servi en streaming pour éviter la limite de réponse non streamée des fonctions Vercel.
- `lib/auth.js` : vérification du cookie, refus si clé absente ou trop courte, réponses sans cache. La rotation de la clé invalide les cookies des anciens déploiements qui utilisent la nouvelle clé ; vérifier et supprimer/protéger les anciens déploiements encore accessibles si nécessaire.

La clé n'est pas incluse dans le HTML, ni dans le ZIP. Les textes de confidentialité ont été rédigés à partir du principe de l'écran Cape Bodrum fourni : **à valider par NVI avant envoi**, notamment si des conditions contractuelles précises existent. La case d'acceptation est vérifiée par le serveur mais aucun registre nominatif d'acceptation n'est conservé. Une clé partagée ne constitue pas un compte nominatif. Un visiteur authentifié peut copier les éléments reçus ; la version client signifie que les commandes d'édition ne sont pas proposées, pas une protection DRM. Pas de limite persistante de tentatives intégrée : choisir une clé aléatoire forte et, si disponible, ajouter une règle de limitation de débit Vercel Firewall sur POST `/api/access`. Les pages privées ne doivent pas être mises en cache ou publiées dans un dépôt public.

## Tests

`npm test` (Node.js 22, sans dépendance) exécute les tests de la passerelle HTTP locale : absence de clé, mauvais mot de passe, consentement, requête cross-origin, jeton altéré, transmission du fichier complet, déconnexion, rotation de clé et absence de fichier privé dans `public`. La clé factice dans le test est uniquement utilisée par le test local, jamais comme clé de production.

Les tests locaux de la passerelle et les contrôles de rendu HTML dans Chromium ont réussi. L'accès navigateur direct au serveur local est bloqué dans l'environnement de préparation ; le test visuel a donc chargé les fichiers HTML directement. Le déploiement réel Vercel n'a pas été effectué : les contrôles de réception restent obligatoires sur l'URL de production.

Documentation officielle :
- https://vercel.com/docs/project-configuration/vercel-json
- https://vercel.com/docs/functions/runtimes/node-js
- https://vercel.com/kb/guide/how-to-bypass-vercel-body-size-limit-serverless-functions
- https://vercel.com/docs/environment-variables
