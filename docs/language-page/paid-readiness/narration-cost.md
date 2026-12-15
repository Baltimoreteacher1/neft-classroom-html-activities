# Narrate my text: cost and limits

Status: **preview only, off everywhere by default.** A signed-in adult teacher pastes a short passage on the account page and gets it read in their own approved Connect Teacher Voice. Code: `functions/_lib/workspace/narration.js`. Contract: `docs/language-page/teacher-workspace/membership.md`, "Narrate my text".

Every number below is an **assumption** for planning. None has been checked against an invoice, and no provider call was made while building this.

## What one request can cost

| Item | Value | Source |
| --- | --- | --- |
| Provider and model | ElevenLabs, `eleven_multilingual_v2`, MP3 128 kbps | `functions/_lib/connect/voice-provider.js` (unchanged; narration adds no provider and no voice) |
| Price per 1,000 characters | **$0.08 (assumption)** | Publicly listed Multilingual v2 rate on 2026-12-12, as recorded in `docs/language-page/connect-voice.md`. Re-check [ElevenLabs API pricing](https://elevenlabs.io/pricing/api) before any pilot. |
| Characters per request | 400 at most | `MAX_CHARS`. Connect's adapter refuses audio over 512 KB, about 32 seconds at 128 kbps. 400 characters is about 27 seconds at an assumed 15 characters a second. |
| Largest request | 400 × $0.08 / 1,000 = **$0.032** | |
| Audio per largest request | about 430 KB (assumption: 27 s × 16 KB/s) | |
| Cache hit (same teacher, voice, language and text) | **$0**: no provider call and no allowance used | `narration.test.mjs` |

## Monthly allowances (from `benefits.js`)

| Who | `narration_chars` a month | Worst case at $0.08 / 1,000 | Largest clips a month |
| --- | ---: | ---: | ---: |
| Free beta (entitlements off) | narration does not exist | $0 | 0 |
| Signed in, no grant | 0 | $0 | 0 |
| `teacher` | 60,000 | **$4.80** | 150 |
| `school` seat | 120,000 | **$9.60** | 300 |

Grants never add up; the largest one applies. Most teachers will use far less, and repeated passages hit the cache.

**Flag for pricing:** the school quote's preview figures are $120 a seat a year ($10 a month), or $96 ($8 a month) from 20 seats. A school seat that uses its whole narration allowance would cost about $9.60 a month in provider charges alone, which is more than the volume seat price. Lower `school.quotas.narration_chars` (for example to 30,000, about $2.40) or price narration separately before a school pilot. The teacher plan's price is not set in the repository, so its margin is unknown.

## Ceilings that hold whatever the allowances say

- `CONNECT_VOICE_MONTHLY_CHAR_LIMIT`: Connect's site-wide cap. Narration reserves against it in the same statement Connect uses, so the bill for all voice synthesis in a month cannot pass this number × the rate. Example: 1,000,000 characters is at most **$80** a month (assumption).
- `CONNECT_VOICE_TEACHER_CHAR_LIMIT`: Connect's per-teacher cap, shared by classroom directions and narration.
- 20 metered requests per account per 10 minutes (`meter.js`), and 60 narration requests per address per 10 minutes.

When either Connect cap is reached the answer is `503 narration-unavailable` with the honest message, after the workspace allowance was counted. That is the only path where characters are counted without audio, apart from a provider failure during synthesis. A provider that is down before synthesis (the voice check fails) counts nothing.

## Storage (assumption)

Audio is cached in Connect's private voice bucket (`CONNECT_VOICE_BUCKET`, R2) under the voice profile's prefix. At the largest allowance a teacher adds about 64 MB a month (150 × 430 KB). For 100 such teachers that is about 6.4 GB a month, roughly $0.10 a month in R2 Standard storage at $0.015 per GB-month, growing with retention. Writes and reads fall within R2's free operation allowances at these sizes. Agree a lifecycle rule in the retention review; withdrawing voice permission and deleting it in Connect removes the prefix, narration included. [R2 pricing](https://developers.cloudflare.com/r2/pricing/)

## Rules that limit cost and risk

- Adults only: Connect's teacher session. Signed out gets `401`, student and family sessions `403`, other teachers `404`.
- Voice: only the teacher's own Connect voice profile in state `active`, whose provider id matches `CONNECT_VOICE_PROVIDER_BINDINGS`, in a language the teacher approved in Connect. The request names a language (`en` or `es`), never a voice. Consent, approval, pause, withdrawal and deletion are Connect's, unchanged: see `docs/language-page/connect-voice.md`. Before synthesis the provider share is verified, as Connect does; a cache hit checks the profile in the database only, so a share that expires at the provider is caught on the next miss.
- Text: refused (`422 looks-personal`) when the curriculum import's identifier check (`curriculum/identifiers.js`) or the AI guard's `redactPersonal` finds an email, phone number, id, date of birth, "Student: Name" or "my name is", or when a short line reads like a full name (the lesson builder's `looksLikeFullName`). Pattern checks miss things; the page asks teachers to leave students out.
- Body: exactly `{text, locale}`; anything else is refused whole.
- Audio: private, `no-store`. Playable by the account that made it and members of a school team it belongs to (school pilot on), and only while the voice owner's profile is active. Never placed on a student page.
- Logs: one line per request with a verdict and a character count. Never the text.
- The browser's own voice on the same card is free: no server call, no allowance.

This differs from the Connect pilot, which synthesizes only fixed, reviewed catalog text. Narration sends teacher-written text to the provider. That needs the same provider review as Connect voice (terms, DPA, retention, zero-retention entitlement) before any pilot.

## H-38 and provider terms

Narration never calls Gemini or any other model; it uses only the ElevenLabs path Connect already has. H-38 (Gemini's terms bar services likely used by under-18s; counsel to confirm, see `docs/language-page/human-required.md`) stays open and is not affected or resolved by this feature. The same question applies here in another form: narration is adult-only and its audio is never placed on student pages, but a teacher could play it to a class. Counsel should confirm that use under the ElevenLabs terms and use policy alongside the Connect voice review.

## Switches

All of these, exactly:

| Variable | Value |
| --- | --- |
| `WORKSPACE_ENABLED` (and its needs) | `1` |
| `WORKSPACE_ENV` | `local` or `staging` |
| `WORKSPACE_ENTITLEMENTS` | `1` |
| `WORKSPACE_NARRATION` | `1` |
| Connect voice: `CONNECT_VOICE`, `ELEVENLABS_API_KEY`, `CONNECT_VOICE_BUCKET`, `CONNECT_VOICE_PROVIDER_BINDINGS`, both `CONNECT_VOICE_*_CHAR_LIMIT` | configured (`voiceAvailable`) |

Production can never reach the provider through this route: `WORKSPACE_ENV` other than `local` or `staging` turns it off whatever else is set.
