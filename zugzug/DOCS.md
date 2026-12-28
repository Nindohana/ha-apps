# Zugzug

## Démarrer

1. Démarre l'add-on. Le journal doit afficher « Connecté à Home Assistant ».
2. Importe le blueprint **Zugzug - notifications** depuis la page d'accueil du dépôt, crée une automatisation et choisis ton téléphone.
3. Pour tester, ajoute une tâche pour aujourd'hui, avec un rappel deux minutes plus tard.

## Exporter et importer

En bas de l'app, **Exporter** télécharge toutes les tâches dans un fichier. **Importer** les ajoute : une tâche déjà présente est remplacée, aucune n'est supprimée.

## Bon à savoir

- Un rappel revient chaque jour à son heure tant que la tâche n'est pas faite.
- Si HA est arrêté à l'heure du rappel, il part environ une minute après son retour.
- Hors de chez toi, les notifications arrivent, mais les boutons et l'app demandent que HA soit joignable de l'extérieur.
- Si tu renommes ton téléphone dans l'app compagnon et que les notifications s'arrêtent, redémarre HA.
- Les tâches sont dans les données de l'add-on, donc incluses dans les sauvegardes HA. **Désinstaller l'add-on peut les effacer** : exporte-les avant.

## Événements

| Événement | Sens | Données |
| --- | --- | --- |
| `zugzug_rappel` | add-on vers HA | id, nom, piece, note, echeance, retard, lien |
| `zugzug_traitee` | add-on vers HA | id, nom |
| `zugzug_commande` | HA vers add-on | commande (`fait`, `demain`, `1h`, `notifiee`, `rappeler`), id, relance_minutes |
