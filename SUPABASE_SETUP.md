# Supabase setup

The frontend reads VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY. The existing VITE_SUPABASE_ANON_KEY name is also supported. Keep private credentials out of frontend environment variables.

## Development setup

1. Prepare a development Supabase project with the existing application schema.
2. Review and apply the versioned migrations in supabase/migrations in order. Review player_name_duplicates before applying the unique-name index. Resolve duplicates manually without deleting history.
3. Create the arcade-audio Storage bucket in the intended development project. The audio player expects accessible public file URLs for this bucket. Upload only audio you have permission to use.
4. Configure the frontend environment for that development project and restart Vite.
5. Open /admin in development. Create a draft, add valid content, publish and enable it. Assign audio through the Music and Sound Effects page.

The new lifecycle migration adds game_id to the existing content tables. The reset migration adds ranking cutoffs without removing attempts. The audio migration creates the asset and profile tables.

Production administration remains disabled. This workspace has not deployed migrations, created the bucket or tested live writes. The existing client-submitted scores and timestamps are unverified.
