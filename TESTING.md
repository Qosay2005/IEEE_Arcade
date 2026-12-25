# Testing

## Local checks

```sh
npm run typecheck
npm run test:data
npm run build
```

The data tests exercise local catalog conversions and provisional achievement calculations. They do not test a database.

```sh
npm run data:check
```

The connection check performs a read of the games catalog. During this work it returned HTTP 404 / PGRST205. No values from the environment are printed.

## Browser walkthrough

1. Run `npm run dev` and open the printed URL.
2. Check the welcome screen, hub and all four games. With no database configuration, results are explicitly local and unverified.
3. Open the profile and leaderboard. Check loading, empty and error states.
4. In development, open `/admin` to inspect the data workspace. It has no access control and is not a production administration interface.
5. With a separately prepared local database, check result history, provisional achievements, catalog edits, settings and pagination. These live writes were not tested in this work.
6. Check Booth Mode in desktop and mobile layouts using the settings in BOOTH_MODE.md.

## Verification performed

TypeScript, production build and local data tests were run. Browser checks covered the four local games, profile empty state, leaderboard loading/error state and the development workspace error state. Live data writes and migration execution were not tested.
