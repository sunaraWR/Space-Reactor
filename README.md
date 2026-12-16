# GameDSA

The React frontend runs on Vite. The Express API stores accounts and high scores in MySQL.

## Local installation

Install Node.js 22.12+ (22 LTS or 24 LTS), npm and MySQL 8. Start MySQL.

1. In MySQL, create the database with `CREATE DATABASE IF NOT EXISTS gamedsa;`. Give your application user CREATE, SELECT, INSERT, UPDATE and DELETE privileges on `gamedsa.*`. The API creates the users and highscores tables on startup.

2. From the repository root in PowerShell, install dependencies and create any missing local configuration files.

   ```powershell
   npm.cmd --prefix backend ci
   npm.cmd --prefix frontend ci
   if (!(Test-Path backend/.env)) { Copy-Item backend/.env.example backend/.env }
   if (!(Test-Path frontend/.env)) { Copy-Item frontend/.env.example frontend/.env }
   ```

3. In `backend/.env`, set the MySQL connection values and supply a unique JWT_SECRET. Generate one locally with the following command.

   ```powershell
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

4. Start the API with `npm.cmd --prefix backend run dev`. In another terminal at the repository root, run `npm.cmd --prefix frontend run dev`. Open the URL Vite prints, usually http://localhost:5173.

The API defaults to http://localhost:5000/api. If you change PORT, update VITE_API_URL in `frontend/.env` and restart Vite. All VITE_ values are public in the browser. Keep secrets in the backend environment.

## Frontend checks

Run `npm.cmd --prefix frontend run lint` and `npm.cmd --prefix frontend run build` from the root. The build goes to `frontend/dist`.

Git excludes local environment files, dependencies, uploads and the root demo directory.
