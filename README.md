# EDT

Appli web perso pour les étudiants de l'Université Côte d'Azur : emploi du temps ADE, notes PRONOTE, partiels et notifications sur le téléphone.

- **Emploi du temps** synchronisé avec ADE : vue 1, 3, 5 ou 7 jours et vue mois, glissement entre les semaines, cours du moment en haut.
- **Changements détectés** (cours ajouté, annulé, déplacé, changement de salle) avec notification.
- **Partiels, QCM, oraux** : à marquer depuis la fiche d'un cours, avec compte à rebours et rappels.
- **Notes PRONOTE** récupérées automatiquement, moyennes par matière et par UE.
- **Événements à toi** : appui long sur un créneau vide pour ajouter un oral, un rendez-vous, un cours manquant…
- **Mémos** sur chaque cours, jours de congé, couleurs et noms de matières modifiables.

Chacun héberge sa propre copie : tes identifiants restent chez toi.

## Installation

Il faut [Docker](https://docs.docker.com/get-docker/) (Docker Desktop sur Windows ou Mac).

1. Crée un dossier `edt` et télécharge dedans [`docker-compose.yml`](docker-compose.yml) et [`.env.example`](.env.example).
2. Renomme `.env.example` en `.env` et remplis-le (tout est expliqué dedans).
3. Dans ce dossier, lance :

   ```sh
   docker compose up -d
   ```

4. Ouvre http://localhost:8700, choisis ton mot de passe, puis renseigne ton **numéro étudiant** dans **Réglages**.

L'appli se met ensuite à jour toute seule. Pour récupérer une nouvelle version :

```sh
docker compose pull && docker compose up -d
```

## Notifications sur le téléphone

1. Installe l'appli **ntfy** (Android ou iOS).
2. Dans `.env`, mets `NTFY_URL=https://ntfy.sh/` suivi d'un nom de sujet long et impossible à deviner, par exemple `https://ntfy.sh/edt-marie-8f3k2q`.
3. Dans ntfy, abonne-toi à ce même sujet.

## Y accéder depuis ton téléphone

L'appli tourne sur ta machine. Pour l'ouvrir ailleurs, le plus simple est [Tailscale](https://tailscale.com/) (gratuit) sur ton ordinateur et ton téléphone, puis l'adresse `http://<nom-de-ta-machine>:8700`. Pense à mettre cette adresse dans `URL_APP`.

Depuis le navigateur du téléphone, **Ajouter à l'écran d'accueil** l'installe comme une appli.

## Autre filière ou autre établissement

- `FILIERE` : le code de ta filière tel qu'il apparaît dans ADE (`SI4`, `MAM4`…).
- `URL_PRONOTE` et `ADE_PROJET` : seulement si ton PRONOTE ou ton ADE ne sont pas ceux de Polytech Nice.

## Développement

```sh
npm install
npm run dev
```

Pour construire l'image toi-même au lieu de la télécharger : `docker compose up -d --build`.
