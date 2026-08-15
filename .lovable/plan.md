# Update: Pupsen prompt style, Events calendar, app icon

## 1. Roles as natural instructions (yes)

Today the five roles are injected as five labelled blocks ("THE COMPANION: ...", "THE MOTIVATOR: ..."), which reads like a menu of modes and makes the dog sound like it is switching personas.

Change: rewrite the prompt so the enabled roles become one flowing description of who Pupsen is and what he likes to help with, in plain language, e.g. "You love suggesting little walks and local happenings nearby" instead of "THE MOTIVATOR: ...". The model then decides on its own what the person needs right now.

- Keep the settings page and the five toggles exactly as they are — only the wording sent to the AI changes.
- Each module keeps its label/subtitle for the UI, plus a new short natural-language trait sentence used in the prompt.
- The "Show the full instructions Pupsen receives" preview updates automatically.

## 2. Events calendar on the home page

New tile on `/home` with a calendar icon, "What's on", leading to `/events`.

The page shows:
- A simple month view with large tap targets; days that have something on are marked with a dot.
- A list under the calendar of the selected day's entries (time, title, place, short note).
- "Add something" — a big form with title, date, time, place, note.
- Each entry can be marked "I'm going" and deleted.
- "Read aloud" button, consistent with the rest of the app.

Entries are personal (the signed-in user's own list), stored in the backend so they survive across devices.

## 3. App icon

`public/pupsen.png` becomes the app icon: a square, downscaled copy is placed at `public/favicon.png`, referenced from the root route, and the old `favicon.ico` is removed.

## Technical notes

- `src/lib/pupsen.ts`: add a `trait` field per module; `buildSystemPrompt` composes traits into prose instead of labelled blocks.
- New table `public.events` (id, user_id, title, starts_on date, starts_at time null, place, note, attending bool, timestamps) with GRANTs for `authenticated`/`service_role`, RLS enabled and owner-only policies on select/insert/update/delete.
- New route `src/routes/_authenticated/events.tsx` with its own `head()` metadata; data via `src/lib/events.functions.ts` (`createServerFn` + `requireSupabaseAuth`), read through `useQuery`/`useServerFn`.
- Calendar rendered with the existing shadcn `calendar` component if present, otherwise a small custom month grid sized for large fingers.
- Home tile added to the `tiles` array in `src/routes/_authenticated/home.tsx`.
- Favicon: `magick public/pupsen.png -resize 64x64 -background none -gravity center -extent 64x64 public/favicon.png`, update `links` in `src/routes/__root.tsx`, `rm public/favicon.ico`.
