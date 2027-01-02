# Meanwhile

Une appli privée pour deux. Elle est en anglais ; cette page et les réglages sont en français.

## Installer

1. Démarre l'add-on. Le journal doit afficher « Appli prête sur le port 8100 ».
2. Sur le NAS Synology, crée la règle de reverse proxy : **Panneau de configuration > Portail de connexion > Avancé > Proxy inversé > Créer**.
   - Source : `HTTPS`, nom d'hôte `meanwhile.TON-DOMAINE.synology.me`, port `443`.
   - Destination : `HTTP`, adresse IP de Home Assistant, port `8100`.
3. Dans **Panneau de configuration > Sécurité > Certificat > Paramètres**, choisis pour ce nom d'hôte un certificat qui le couvre, comme pour tes autres services.
4. Ouvre `https://meanwhile.TON-DOMAINE.synology.me` : la page « This place is private » doit s'afficher, sans alerte de certificat.
5. Ouvre **Meanwhile** dans la barre latérale de Home Assistant, indique les deux prénoms et l'adresse, puis enregistre. Les deux liens personnels apparaissent.

## Sur les téléphones

Chacun ouvre **son** lien, puis ajoute l'appli à l'écran d'accueil :

- **Android** : menu du navigateur, puis « Installer l'application » ou « Ajouter à l'écran d'accueil ».
- **iPhone** : dans Safari, bouton Partager, puis « Sur l'écran d'accueil ».

Ouvre ensuite Meanwhile depuis l'écran d'accueil et touche **Turn on notifications**. Sur iPhone, les notifications ne marchent que depuis l'appli ajoutée à l'écran d'accueil.

## Sécurité

- Le port 8100 ne donne accès qu'à Meanwhile. Sans lien personnel, il ne montre rien.
- Un lien vaut une clé. S'il a fuité ou si un téléphone est perdu, crée un **Nouveau lien** dans les réglages : l'ancien cesse aussitôt de marcher, et les notifications sont à réactiver.
- N'ouvre pas le port 8100 sur le routeur : passe toujours par le reverse proxy en HTTPS. Les notifications et l'installation demandent HTTPS.
- Ne place pas l'adresse derrière un portail de connexion, sinon il faudra y créer un compte pour chaque personne.
- Les notifications disent qui a joué, jamais les réponses.

## Heure et météo

- L'heure de chacun vient du fuseau de son téléphone, mis à jour quand il ouvre l'appli.
- La météo est facultative : dans l'appli, ouvre les réglages (à droite du menu) et touche **Use my position**. **Stop** efface la position.
- La position est arrondie à une dizaine de kilomètres avant de quitter le téléphone. Elle est gardée dans l'add-on, et l'autre personne n'en voit que la météo.
- L'add-on envoie cette position arrondie à [Open-Meteo](https://open-meteo.com/) toutes les 30 minutes au plus, quand l'appli est ouverte. Le service est gratuit pour un usage privé et ne demande pas de clé.

## Données

- Tout est dans les données de l'add-on : `meanwhile.json` (réponses, scores, dessins), `settings.json` (liens, clés) et `photos/`. C'est inclus dans les sauvegardes Home Assistant.
- **Désinstaller l'add-on peut effacer ces données** : fais une sauvegarde avant.
- Qui administre Home Assistant peut lire ces fichiers, y compris les réponses encore scellées.

## Bon à savoir

- La nouvelle journée commence à la même seconde pour les deux personnes. L'heure se règle dans le fuseau de Home Assistant.
- « Drawing for two » : on ne voit le début de l'autre qu'après avoir envoyé le sien, et le résultat qu'une fois les deux dessins terminés.
- « Two halves » : les indices de l'autre personne ne quittent jamais l'add-on avant la fin de l'énigme.
- Un jeu passe au suivant le lendemain du jour où les deux personnes l'ont terminé.
- Ce qui est commencé (réponses, grilles, photos non envoyées) reste sur le téléphone jusqu'à l'envoi.

## Le widget pour iPhone

Une appli web ne peut pas avoir de widget : celui-ci passe par [Scriptable](https://apps.apple.com/app/scriptable/id1405459188), une appli gratuite. Sur l'iPhone, dans Meanwhile, ouvre **Settings** et touche **Copy the script**, puis colle-le dans un nouveau script de Scriptable. Ajoute ensuite un widget Scriptable de taille moyenne à l'écran d'accueil et choisis ce script.

- L'heure et la météo de chacun, puis ce qu'il lui reste à faire aujourd'hui : une bulle pour les questions, un appareil photo pour la photo, ou « All done ». En bas, le nombre de jours d'affilée, et les mots que vous vous êtes laissés, jusqu'à la nouvelle journée.
- Dans **Edit Widget**, laisse **Parameter** vide. Cette case servira à choisir entre plusieurs widgets quand il y en aura d'autres.
- iOS décide quand le widget se met à jour : il peut avoir du retard, les heures affichées aussi.
- Le script contient une clé qui montre seulement les prénoms, les heures, la météo, ce qui est fait et les mots que vous vous êtes laissés. Un nouveau lien personnel la rend inutilisable : il faut alors copier le script à nouveau.
