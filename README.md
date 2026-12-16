# Space Reactor

Restore a space station by solving ten visual puzzles. Count the cyan cells and violet chips on a Three.js reactor, collect four code digits, and bring the core back online.

## Play

Tap a component to mark it. Type a number and the game checks it after a short pause. A wrong answer or timeout costs one life and resets your streak. Three correct answers in a row award extra time on the next puzzle.

| Mode | Lives | Puzzle timer | Streak bonus | Questions |
| --- | ---: | ---: | ---: | --- |
| Beginner | 2 | 50 s | +5 s | Count cells or chips |
| Advanced | 3 | 30 s | +10 s | Counts, totals and differences |

Power Core and Cooling System have two puzzles each. Energy Grid and Main Reactor have three each. Each puzzle restores 10% power. The leaderboard ranks each player's fastest win per mode. Select the latest reactor code to see the player's history.

## Run a local demo

Install Node.js 22.12+ or 24 LTS with npm. Run these commands from the repository root.

```sh
npm --prefix frontend ci
npm --prefix frontend run dev
```

Open [the standalone demo](http://localhost:5173/demo.html) on the port printed by Vite. It runs without a database or account. Use a WebGL 2 browser for the 3D scene. The demo does not save scores.

## Run the full game

The frontend uses React, Vite and Three.js. The Express API stores accounts and scores in MySQL.

1. Start MySQL and create the database.

   ```sql
   CREATE DATABASE IF NOT EXISTS space_reactor CHARACTER SET utf8mb4;
   ```

   Give the application account CREATE, ALTER, SELECT, INSERT and UPDATE privileges on `space_reactor.*`. The API initializes the tables at startup.

2. Install the backend dependencies and create local configuration files. These PowerShell commands preserve existing settings.

   ```powershell
   npm.cmd --prefix backend ci
   if (!(Test-Path backend/.env)) { Copy-Item backend/.env.example backend/.env }
   if (!(Test-Path frontend/.env)) { Copy-Item frontend/.env.example frontend/.env }
   ```

3. Set `DB_HOST`, `DB_USER`, `DB_PASSWORD` and `DB_NAME` in `backend/.env`. Generate a private value for `JWT_SECRET` and paste it into that file.

   ```sh
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

4. Start the API in a second terminal with `npm --prefix backend run dev`. Open [the game](http://localhost:5173/) and register an account. If the API port changes, update `VITE_API_URL` in `frontend/.env` and restart Vite.

## Build and deploy

```sh
npm --prefix frontend run lint
npm --prefix frontend run build
npm --prefix frontend run preview
```

The build creates `frontend/dist/index.html` and `frontend/dist/demo.html`. GitHub Pages can serve the built files. Link directly to `demo.html` for standalone play. For accounts and leaderboards, host the API and database separately and set `VITE_API_URL` to the hosted HTTPS API URL ending in `/api` before building.

Keep credentials on the server. All `VITE_` variables are visible in the browser. Git ignores real environment files, dependencies, build output, uploads and the root `demo/` directory.

## Music

Menu music by fictionvfxstudio, [Heroic (The Entry of Actor) BGM](https://pixabay.com/music/dubstep-heroic-the-entry-of-actor-bgm-199887/).
