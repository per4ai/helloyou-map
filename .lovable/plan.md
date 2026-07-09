# Senior Companion App — Build Plan

A calm, high-contrast, large-type web app that helps seniors stay connected with friends and family through a friendly map, chat, and voice calls, guided by a voice assistant.

## Design principles (pedagogic, easy UI)
- Very large touch targets (min 64px), 20–24px base font, high contrast.
- One primary action per screen; every screen has a big "Home" and "Help" button.
- Voice narration reads what's on screen and confirms actions ("Calling Anna now").
- Friendly warm palette, rounded shapes, soft shadows. No dense menus.

## Core features

### 1. Easy login
- Email + password with extra-large fields, "show password" toggle, and a big Google sign-in button.
- Password reset via email (`/reset-password` page).
- After first sign-in: a short 3-step guided onboarding (your name, your photo, add first contact).

### 2. Contacts (friends & family)
- "My people" list with big photo tiles + first name.
- Add contact: photo, name, relation, phone, email, and a home address (geocoded to lat/lng for the map pin).
- Invite link so a contact can join and optionally share live location.
- Contact roles: `owner` (senior) and `contact` (friend/relative).

### 3. Graphic map (Folium-like, Leaflet + OpenStreetMap)
- Full-screen map centered on the senior's home.
- Each contact appears as a large circular photo marker at their location.
- Tap a marker → big card with photo + name and three huge buttons: **Message**, **Call**, **Directions**.
- Pin source: fixed home address by default. If the contact opts in via their invite, their live location replaces the fixed pin (updated while their app tab is open).
- No API keys needed (OpenStreetMap tiles).

### 4. In-app text chat
- 1:1 chat per contact, realtime via Cloud (Supabase Realtime).
- Extra-large bubbles, sender photo, timestamps in plain language ("Today, 3 minutes ago").
- Mic button to dictate a message (speech-to-text) and a speaker button to read incoming messages aloud (text-to-speech).

### 5. In-app voice/video call
- WebRTC-based 1:1 audio/video call, powered by a hosted realtime provider (LiveKit recommended — needs an API key/secret the user provides).
- Incoming call screen: full-screen photo of caller, giant green Accept / red Decline.
- One-tap "Call" from map marker or contact tile.

### 6. Voice assistant (guided help)
- Persistent "Press to talk" button on every screen.
- Speech-to-text via Lovable AI (`openai/gpt-4o-transcribe`).
- Intent handling via Lovable AI chat model (Gemini): understands commands like "Call my daughter", "Send Peter a message: I'm fine", "Open the map", "Read my messages".
- Replies spoken via Lovable AI text-to-speech (`openai/gpt-4o-mini-tts`).
- Also functions as an on-screen coach: reads page titles and describes buttons on request.

## Screens
1. **Sign in / Sign up** (`/auth`) + `/reset-password`.
2. **Home** (`/`) — big tiles: People, Map, Messages, Help. Voice button pinned bottom.
3. **My People** (`/people`) — grid of photo tiles; add/edit contact.
4. **Map** (`/map`) — Leaflet map with photo markers.
5. **Chat list** (`/messages`) and **Chat thread** (`/messages/$contactId`).
6. **Call screen** (`/call/$contactId`) — incoming/outgoing/in-call states.
7. **Contact invite acceptance** (`/invite/$token`) — public route for friends/relatives to accept and optionally share live location.
8. **Settings** (`/settings`) — font size, high contrast toggle, voice on/off, sign out.

## Technical section

**Stack:** TanStack Start (existing), Tailwind v4, shadcn, Lovable Cloud (Supabase) for auth/DB/realtime, Lovable AI Gateway for STT/TTS/LLM, Leaflet + react-leaflet for map, LiveKit for calls.

**Auth:** Email/password + Google via `lovable.auth.signInWithOAuth("google")`. Managed `_authenticated` layout gates protected routes. `supabase--configure_social_auth` for Google.

**Database (Cloud, with RLS + grants):**
- `profiles` — id (fk auth.users), display_name, photo_url, home_address, home_lat, home_lng, share_live_location bool, last_lat, last_lng, last_seen_at.
- `contacts` — id, owner_id (senior), contact_user_id nullable, display_name, photo_url, relation, phone, email, address, lat, lng.
- `invites` — id, owner_id, contact_id, token, expires_at, accepted_at.
- `conversations` — id, owner_id, contact_user_id (unique pair).
- `messages` — id, conversation_id, sender_id, body, created_at.
- `user_roles` — separate table with `app_role` enum + `has_role()` security-definer function (per platform rules).
- All tables: GRANTs to `authenticated`/`service_role`, RLS policies scoped to `auth.uid()`.

**Realtime:** Supabase Realtime on `messages` and `profiles` (for live location).

**Server functions (`createServerFn` + `requireSupabaseAuth`):**
- `sendMessage`, `listMessages`, `upsertContact`, `createInvite`, `acceptInvite`, `updateLiveLocation`, `geocodeAddress` (via OSM Nominatim), `createLivekitToken` (uses LIVEKIT_API_KEY/SECRET), `transcribeAudio`, `speak`, `assistantIntent` (LLM call).

**Voice assistant pipeline:**
- Client records WAV via Web Audio API → `POST /api/public/... `? No — use a server function `transcribeAudio` that forwards multipart to Lovable AI `/v1/audio/transcriptions` (streaming SSE).
- Transcript → `assistantIntent` server fn → returns structured action (`{type:"call", contactId}` etc.) + spoken reply.
- Client executes the action and plays the TTS audio from `/v1/audio/speech`.

**Map:** react-leaflet with OpenStreetMap tiles; custom `DivIcon` rendering the contact's circular photo. Nominatim used server-side (with proper User-Agent) for geocoding addresses on contact save.

**Calls:** LiveKit Cloud. Server fn mints a room token per (caller, callee). Both clients join the room; incoming-call signal delivered via a Supabase Realtime broadcast channel per user id.

**Secrets to request from user (after Cloud enable):**
- `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`, `LIVEKIT_URL` (for voice/video calls).
- Google OAuth is configured via `supabase--configure_social_auth`.
- Lovable AI Gateway key is auto-provisioned.

**Accessibility & pedagogy:**
- Every page has a header with the page name + a "Read this page" button.
- Confirmation dialogs before calls ("Call Anna? Yes / No") with large buttons and voice prompt.
- Undo toasts kept visible 10s.

## Build order
1. Enable Lovable Cloud, configure Google sign-in, scaffold DB schema + RLS + grants.
2. Auth screens (`/auth`, `/reset-password`) with senior-friendly styling.
3. Design system: large-type theme tokens, warm palette, big-button variants.
4. Home + Settings + `_authenticated` gating.
5. Contacts CRUD + invite flow + Nominatim geocoding.
6. Map screen with photo markers and action card.
7. Chat (list + thread) with Realtime + STT dictation + TTS read-aloud.
8. Voice assistant (mic button, STT → intent → TTS + action execution).
9. LiveKit voice/video call (request keys, incoming call signaling, call screen).
10. Onboarding walkthrough + polish (voice hints, high-contrast toggle).
