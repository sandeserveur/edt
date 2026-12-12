# EDT

A personal web app for Université Côte d'Azur students: ADE timetable, PRONOTE grades, exams and phone notifications.

- **Timetable** synced with ADE: 1, 3, 5 or 7-day views and a month view, swipe between weeks, current class pinned at the top.
- **Change detection** (class added, cancelled, moved, room change) with notifications.
- **Exams, quizzes, orals**: flag them from a class's details, with a countdown and reminders.
- **PRONOTE grades** fetched automatically, with averages per subject and per teaching unit (UE).
- **Your own events**: long-press an empty slot to add an oral, an appointment, a missing class…
- **Notes** on every class, days off, editable subject colors and names.

Everyone hosts their own copy, so your credentials stay with you.

## Installation

You need [Docker](https://docs.docker.com/get-docker/) (Docker Desktop on Windows or Mac).

1. Create an `edt` folder and download [`docker-compose.yml`](docker-compose.yml) and [`.env.example`](.env.example) into it.
2. Rename `.env.example` to `.env` and fill it in (every setting is explained inside).
3. In that folder, run:

   ```sh
   docker compose up -d
   ```

4. Open http://localhost:8700, choose your password, then enter your **student number** in **Settings**.

The app then updates its data on its own. To get a new version:

```sh
docker compose pull && docker compose up -d
```

## Phone notifications

1. Install the **ntfy** app (Android or iOS).
2. In `.env`, set `NTFY_URL=https://ntfy.sh/` followed by a long, unguessable topic name, for example `https://ntfy.sh/edt-marie-8f3k2q`.
3. In ntfy, subscribe to that same topic.

## Access from your phone

The app runs on your machine. To open it elsewhere, the simplest option is [Tailscale](https://tailscale.com/) (free) on your computer and phone, then go to `http://<your-machine-name>:8700`. Remember to put that address in `URL_APP`.

In your phone's browser, **Add to Home Screen** installs it like an app.

## Other programs or schools

- `FILIERE`: your program code as it appears in ADE (`SI4`, `MAM4`…).
- `URL_PRONOTE` and `ADE_PROJET`: only if your PRONOTE or ADE instance isn't Polytech Nice's.

## Development

```sh
npm install
npm run dev
```

To build the image yourself instead of pulling it: `docker compose up -d --build`.

## License

MIT, see [LICENSE](LICENSE).
