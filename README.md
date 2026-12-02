# RecipeApp

## Local startup

Backend requires JDK 21 or newer and PostgreSQL. Create a local database owned by the application user and configure these environment variables in the terminal used to start the backend:

- `DB_URL`: JDBC URL, e.g. `jdbc:postgresql://localhost:5432/recipeapp`.
- `DB_USERNAME` and `DB_PASSWORD`: local database credentials.
- `JWT_SECRET`: Base64-encoded random secret, at least 32 bytes before encoding.

From `backend`, run `mvn spring-boot:run` (or use the Maven wrapper). From `frontend`, run `npm install` if needed, then `npm start`. Open `http://localhost:4200/home`.

Private local settings can be kept in `backend/.env.local`, which Git ignores. From `backend`, load them into the current PowerShell terminal before starting:

```powershell
Get-Content .env.local | ForEach-Object {
    if ($_ -match '^([A-Z_]+)=(.*)$') {
        [Environment]::SetEnvironmentVariable($Matches[1], $Matches[2], 'Process')
    }
}
mvn spring-boot:run "-Dspring-boot.run.profiles=home-demo"
```

## ISS-09 Home data

Public GET endpoints: `/api/home/popular` and `/api/home/latest`. `/api/home/cookable` and `/api/home/inventory` require a Bearer JWT; the user comes from that token. The Home login form reuses the existing authentication endpoint and the session token used by Profile.

Popular uses average ratings in the previous calendar month, in Europe/Belgrade by default (`HOME_ZONE` overrides it). Latest sorts by publication time. Can cook checks every required ingredient and quantity, converts g/kg and ml/l, and excludes expired stock. Each recipe is checked independently without consuming stock.

Optional local demo: from `backend`, run `mvn spring-boot:run "-Dspring-boot.run.profiles=home-demo"`. This inserts missing demo records without resetting existing data. Synthetic accounts `home_demo_marko` and `home_demo_other` use `HomeDemo123!` (override `APP_HOME_DEMO_PASSWORD` before first seed). The first has stock for Chickpea salad and Tomato pasta; the second has empty stock. Normal startup does not seed demo accounts. Demo dates remain unchanged on later restarts.

Recipe, ingredient, rating and inventory entities are the minimum needed for Home reads. Editing APIs, ingredient categories and brands belong to the other ISS cards.

## Tests

Backend: `mvn test` from `backend`. Tests use a separate H2 database and do not need local PostgreSQL credentials.

Frontend: `npm test -- --watch=false` and `npm run build` from `frontend`. For jsdom with Node 26, set `NODE_OPTIONS=--no-experimental-webstorage` if experimental webstorage causes startup errors.
