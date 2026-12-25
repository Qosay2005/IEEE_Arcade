# Booth Mode

Booth Mode adds a fullscreen toggle, larger controls and a hub shortcut during games.

When the Supabase settings record is available, `boothMode` enables the mode and `idleSeconds` sets its timeout. Changes are refreshed through the settings query. An active game route is never interrupted by the idle timer.

For local use, Vite also accepts:

```dotenv
VITE_BOOTH_MODE=true
VITE_BOOTH_IDLE_SECONDS=90
```

The environment flag can enable Booth Mode even if the database setting is off. The timeout accepts 10–3600 seconds and defaults to 90. Without a settings response, local values are used.

In the hub, profile and leaderboard areas, inactivity clears the current tab's local player reference and returns to the welcome screen. Fullscreen availability depends on the browser. Each tab maintains its own local session storage.

The local player reference is not an authenticated identity. Database settings and results are not verified by a trusted server.
