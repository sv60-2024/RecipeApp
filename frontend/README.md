# RecipeApp

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 21.2.30.

## Development server

To start a local development server, run:

```bash
ng serve
```

Once the server is running, open your browser and navigate to `http://localhost:4200/`. The application will automatically reload whenever you modify any of the source files.

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the project run:

```bash
ng build
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

## Running unit tests

To execute unit tests with the [Vitest](https://vitest.dev/) test runner, use the following command:

```bash
ng test
```

## Running end-to-end tests

For end-to-end (e2e) testing, run:

```bash
ng e2e
```

Angular CLI does not come with an end-to-end testing framework by default. You can choose one that suits your needs.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.

## Home: IKS-24A, IKS-24B and ISS-09

The Home page has three views: Popular, Latest and Can cook. Popular is selected initially. The IKS tasks introduced the page with temporary data; ISS-09 connects it to the backend and PostgreSQL.

- Popular shows recipes ranked by their average rating in the previous calendar month. Recipes without ratings in that period are excluded. Equal averages are ordered by rating count, recipe name and ID.
- Latest shows published recipes, newest first. Future publication dates are excluded.
- Can cook shows recipes for which the signed-in user has every required ingredient in sufficient quantity for the listed servings. The backend converts g/kg and ml/l, sums repeated entries and excludes expired stock. Each recipe is checked independently without consuming stock.

`RecipeService` requests the selected list from `/api/home/popular`, `/api/home/latest` or `/api/home/cookable`. `InventoryService` requests available stock from `/api/home/inventory`. Selection and ranking run on the backend; the frontend displays the returned results.

Popular and Latest are public. Can cook requires a valid session token. Its sign-in form uses the existing `/api/auth/login` endpoint and stores the token in the same session key used by Profile. The temporary navigation role selector does not authenticate backend requests.

Home handles loading, empty results, failed requests and sign-in errors. Inventory editing and recipe detail pages belong to other tasks.

### Run and verify

Start the backend and configure the local database as described in the repository's main README. For optional sample records, use the `home-demo` Spring profile. Then run `npm start` from `frontend` and open `http://localhost:4200/home`.

On a fresh demo seed:

1. Popular shows Apple and cinnamon pancakes (4.5), Tomato pasta (4.0), Vegetable risotto (3.0).
2. Latest shows Chickpea salad, Tomato pasta, Apple and cinnamon pancakes, Vegetable risotto.
3. Can cook prompts a guest to sign in. Use the synthetic account `home_demo_marko` with password `HomeDemo123!`: salad and pasta are shown, with six available stock entries.
4. Sign out and sign in as `home_demo_other` with the same demo password: inventory and matching recipes are empty.
5. Home and Profile remain available from the main navigation; the Admin link follows the existing role setting.

The demo seeder adds missing records without resetting existing data or changing existing dates on restart.

Run `npm run build` and `npm test -- --watch=false`. Home tests cover API view selection, loading and empty states, request failures, login and cancellation when leaving the page. HTTP service tests verify endpoint URLs and token headers. Calendar boundaries, ordering, stock matching and access control are tested in the backend.

With Node 26, jsdom tests may require disabling Node's experimental native Web Storage in the test terminal:

```powershell
$env:NODE_OPTIONS = '--no-experimental-webstorage'
npm test -- --watch=false
```

### Appearance

Home follows the green profile controls with matching button colors, spacing and rounded corners. Recipe cards use a responsive grid. These styles apply to Home and do not replace the application's shared theme.
