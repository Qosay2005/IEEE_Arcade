# Game configuration

Settings are loaded through TanStack Query and captured when a game starts. Running games retain their captured values. If loading fails or a catalog is incomplete, games use local defaults and display a notice.

- Brain Rush uses category, difficulty, options, correct index, points, seconds and optional explanation from questions. Game settings scale time, points and penalties.
- Reaction uses challenge choices, target, type, instruction, seconds and level. Time scale, completion bonus and fast-response bonuses are configurable. A completed level awards the rounded mean of its three challenge point values.
- Memory uses level pairs, cards, allowed mistakes, preview duration, time and points. Game settings scale preview time, level time and points.
- Escape Room uses ordered descriptions, hints, clues, points, optional numeric answers and clock pattern. Room settings control total time, hints, escape bonus and hint penalty. The existing five interaction mechanics and their order remain fixed.

Content records must form a complete playable catalog. Brain Rush needs all five difficulties per category, Reaction needs three challenges per level, Memory needs three consistent levels, and Escape Room needs five ordered records. Historical attempts are not recalculated.

