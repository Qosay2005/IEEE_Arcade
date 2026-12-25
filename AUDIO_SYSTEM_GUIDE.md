# Audio system

The workspace contains no audio files. Supply original or appropriately licensed MP3, WAV, OGG or M4A files through the development audio manager. Uploads are limited to 10 MiB.

Create the `arcade-audio` Supabase Storage bucket in the intended development project and apply the audio migration before using uploads. Playback uses the bucket's public file URLs. The database stores references and configuration, not audio binaries. The app reports upload and playback failures.

In Music and Sound Effects, select Home, Hub, Global or a game. Assign a track, configure volume, looping, fades and menu/results behavior, then save. Assign effects to events in the same editor. Global volume is multiplied by the scope and listener volumes. Listener preferences are stored locally.

The centralized Howler player fades out and stops the previous track before starting the next. Browsers may require a user gesture. The Sound control can retry playback and adjust local preferences. Preview stops background music until preview ends or is stopped.

Unused assets can be deleted with confirmation. Remove assignments first. No tracks or effects are bundled, so playback requires supplied assets and an available storage bucket.

