# Game management

1. Open Games and choose Add Game.
2. Enter a unique lowercase slug, names and description. Choose a template and create a draft.
3. Edit metadata, availability, icon, optional cover URL and template settings.
4. Open Content to populate the game. Save and publish after the editor confirms sufficient valid content. Enable the game and make it visible to list it in the hub.
5. Archive with the confirmation action to remove a game from selection while retaining its attempts and content. Restore by changing its lifecycle and availability.

Supported templates are Brain Rush, Reaction, Memory, Escape Room, multiple-choice quiz and true/false. The first four reuse their existing interaction mechanics and have separately scoped content. Quiz and true/false allow configurable question counts. A custom draft cannot be published without an implementation.

To add a code-backed template, extend the template identifiers, labels and content mapping in `src/games/registry.ts`, register its lazy component in `src/games/GameRoute.tsx`, add configuration validation and an editor, and connect its session and audio events. Add tests before publishing it.

