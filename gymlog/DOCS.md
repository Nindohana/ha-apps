# GymLog

Suivi de musculation dans Home Assistant : séances, temps de repos, charges et historique.

## Données
- Tout est enregistré dans `/data/gymlog.json`, inclus dans les sauvegardes Home Assistant de l'add-on.
- Réglages > Données permet de copier tout le carnet en texte et de le restaurer, par exemple dans une autre installation.
- Tous les utilisateurs de ce Home Assistant partagent le même carnet.
- Désinstaller l'add-on peut supprimer ses données : fais une sauvegarde avant.

## Hors ligne
Si le réseau coupe pendant que la page est ouverte, les séries restent sur le téléphone et sont envoyées au retour de la connexion.
Pour ouvrir la page hors de chez toi, Home Assistant doit être accessible à distance.

## Accès salle
Dans l'app Home Assistant pour Android, le bouton ouvre directement l'app Fitness Park. Dans un navigateur, il ouvre sa fiche Play Store.

## Mise à jour
Remplace le dossier `gymlog`, puis recherche les mises à jour dans la boutique. Les données sont conservées.
