# My Teacher Voice pilot

The connected Community Garden Language Mission can read its listening directions in an approved synthetic teacher voice. The original voicemail and its transcript remain in their existing roles. The site-wide audio adapter uses an explicit catalog entry for each supported direction. Guests keep the existing public flow.

## Teacher enrollment

1. Sign in to Connect as a teacher. Go to **My Teacher Voice** and read the permission statement.
2. Use your own ElevenLabs account to create a Professional Voice Clone. Follow ElevenLabs’ recording, quality and live voice-verification steps. Keep classroom recordings and other people’s voices out of the samples. Once verified, coordinate named private access with the site operator.
3. Save your permission in Connect. Once the operator links your approved voice, load a sample for each language you plan to use. Play it and check that it sounds like you, with clear pronunciation and natural pauses.
4. Select the eligible languages and the classrooms that may hear your directions. Confirm that you have listened and save the settings.
5. Use **Pause voice** to stop classroom playback. Use **Withdraw permission** to revoke your approval. Use **Delete this voice from The Language Page** to request removal of the site’s cache and provider import.

The provider’s script, audio requirements and duration apply. For practice before recording, use speech like these examples. [ElevenLabs recording and verification guide](https://elevenlabs.io/docs/eleven-creative/voices/voice-cloning/professional-voice-cloning)

| Speech in class | Practice line |
| --- | --- |
| Directions | Read the question. Underline the information you need. Then explain your first step to a partner. |
| Encouragement | You found an important detail. Try reading the sentence again and see what else it tells you. |
| Academic vocabulary | Evidence is a detail that helps support your idea. Find one detail you can point to in the notice. |
| Question | How does the map help explain the change? Which detail made you think that? |
| Explanation | An equal ratio compares the same amounts in the same relationship. Two cups for every three is equivalent to four cups for every six. |
| Short passage | When the garden opened, volunteers planted six rows of beans. By June, the plants had grown taller than the fence. |
| Math phrasing | Multiply the numerator and denominator by the same nonzero number. The fraction stays equivalent. |
| Conversation | Tell me more about what you noticed. Hmm, let’s look at the second example together. |

## Configuration and release

Apply `migrations-connect/0003_voice.sql` to the dedicated Connect database after the accounts migration. Keep separate Connect D1 and R2 resources, provider workspaces and credentials for any approved staging and production environments. Use the repository’s guarded release path for code and manage binding and secret changes through the approved operations process.

| Setting | Purpose |
| --- | --- |
| `CONNECT_VOICE=1` | Enables the voice routes alongside Connect’s main origin and database gate |
| `CONNECT_VOICE_BUCKET` | Dedicated private R2 binding. Keep public bucket URLs and routing disabled. |
| `ELEVENLABS_API_KEY` | A restricted workspace credential. Scope it to the required metadata, synthesis and app import removal operations. |
| `CONNECT_VOICE_PROVIDER_BINDINGS` | Protected JSON mapping Connect teacher IDs to individually approved provider import IDs |
| `CONNECT_VOICE_MONTHLY_CHAR_LIMIT` | Positive integer cap on attempted synthesis characters each UTC month across the deployment |
| `CONNECT_VOICE_TEACHER_CHAR_LIMIT` | Positive integer cap for each approved teacher each UTC month |
| `CONNECT_VOICE_ZERO_RETENTION=1` | Optional enterprise TTS logging switch. Confirm entitlement and scope first. |

For each mapping, verify the authenticated adult teacher against the provider voice owner, record approval through an approved private channel and share with named workspace recipients. Keep the share out of the public library and use a distinct app import so app removal cannot touch the teacher’s original. Never post a share URL in a Connect form, classroom, ticket or log. The adapter checks current Professional Voice Clone metadata and rejects unverified, mixed, public, unsafely shared, ambiguous-owner or expired voices. Test that the provider’s actual private import response meets those checks before enabling Connect voice. The documentation distinguishes workspace sharing for named users from external links that anyone holding the link can use. [Shared voice documentation](https://elevenlabs.io/docs/help-center/product/voices/my-voices/how-do-i-share-a-voice), [Get voice API](https://elevenlabs.io/docs/api-reference/voices/get), [Add shared voice API](https://elevenlabs.io/docs/api-reference/voices/voice-library/share)

Where a provider language is unavailable, use the standard narrator. Approval is recorded for each enabled language. Verify native pronunciation and instructional clarity with fluent reviewers before including that language in a pilot. The site resolves eligible catalog content in this order: preserve activity-specific character or assessment speech, use the permitted classroom voice for compatible directions, then use the locale’s standard device voice, with the directions always visible.

## Data and budget controls

```mermaid
flowchart LR
  Teacher -->|permission and selected classes| Connect
  Teacher -->|own recordings and verification| ElevenLabs
  Learner -->|class and catalog segment| Connect
  Connect -->|session, class grant, permission, quota| D1
  Connect -->|approved text and voice import ID| ElevenLabs
  Connect -->|private versioned audio| R2
  Connect -->|authorized no-store audio| Learner
```

The only provider synthesis inputs from Connect are fixed, reviewed curriculum directions or fixed preview instructions, locale, voice and synthesis settings. The preview-only Teacher Workspace narration (`WORKSPACE_NARRATION`, see `docs/language-page/paid-readiness/narration-cost.md`) is the exception: it sends a teacher's own short passage, screened for student details, in that teacher's own approved voice, and shares this bucket prefix and these character caps. The teacher’s recorded samples go directly to their own provider account. Connect does not upload student records, drafts, recordings or dynamically generated messages to ElevenLabs. It keeps account links, consent events, classroom and language selections, preview receipts and attempted character reservations in the dedicated D1 database. It stores generated audio in private R2 under a per-profile prefix keyed by provider, model, voice, settings, normalized text, locale and content version.

At playback the active class and learner or family grant are checked in D1. The provider share is verified before both cache hits and generation. The service checks authorization again before returning bytes. Generation claims a durable 60-second reservation and checks the teacher and deployment caps in the same SQL statement. Failed external attempts count against the site cap because provider charging can be uncertain. Concurrent requests can use the standard narrator while the first request fills the cache. There is no classroom access without a current grant. A teacher limits classroom use through the class selections.

Withdrawal immediately disables new authorized playback and cached audio access on the server. A provider response already in flight is discarded if authorization has changed. Bytes already delivered to a browser cannot be retrieved. Deletion purges the R2 prefix and attempts to remove the verified app import. An incomplete delete leaves the profile revoked and returns a retryable status. If the provider cannot confirm app import removal through the API, the operator removes the app import in the provider workspace and retries. The teacher handles the original voice and recordings with the provider. Use a private R2 lifecycle rule agreed in the retention review to clear orphaned files from failures. Removing the feature flag stops the voice routes, so complete pending deletion through approved operator access if that switch is used during an incident. [Delete voice API](https://elevenlabs.io/docs/api-reference/voices/delete), [Provider privacy and deletion](https://elevenlabs.io/privacy-policy)

Provider enrollment is optional. Requirements for voice consent, commercial or institutional use, processing, external transfers, subprocessor approval and retention need district and legal review against the proposed plan and geography. ElevenLabs requires appropriate consent and prohibits deceptive use. Its DPA sets out processor and subprocessor responsibilities. Zero-retention TTS is an enterprise capability and does not cover the recordings the teacher provides to enroll a clone. Obtain a plan-specific deletion and retention commitment before activation. [ElevenLabs Terms](https://elevenlabs.io/terms-of-use), [Prohibited Use Policy](https://elevenlabs.io/use-policy), [Data Processing Addendum](https://elevenlabs.io/dpa), [Create speech API](https://elevenlabs.io/docs/api-reference/text-to-speech/convert)

## Monthly planning ranges

USD estimates at the publicly listed December 12, 2026 Multilingual v2 rate of $0.08 per 1,000 characters. Model an expanded catalog with 100 distinct segment-and-language combinations per teacher at 180 characters each, plus 25% extra generation for changed content or retries. Model eight student playbacks a month and 100 KB per cached segment. The same cached audio can serve all authorized members of the class. The one-direction pilot will generally generate less.

| Teachers | Students | Synthesis characters | Metered value | Cached reads | New assets at 100 KB each |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 60 | 22,500 | $1.80 | 480 | 12.5 MB |
| 10 | 600 | 225,000 | $18 | 4,800 | 125 MB |
| 100 | 6,000 | 2,250,000 | $180 | 48,000 | 1.25 GB |
| 1,000 | 60,000 | 22,500,000 | $1,800 | 480,000 | 12.5 GB |

The metered value estimates usage before a subscription, bundled credits, taxes, plan minimums and provider sharing or workspace fees. The Creator plan publicly lists $22 per month and up to 275,000 Multilingual v2 characters. The $299 Scale plan lists 3,738,000 and the $990 Business plan 12,375,000. Under a single approved Business plan with metered top-ups at $0.08 per 1,000, the largest scenario is approximately $1,800 before workspace, voice-slot and onboarding charges. These plans illustrate capacity and do not establish the contract needed for named sharing, a particular voice count or Enterprise retention. If each teacher needed an independent $22 Creator account for clone creation, that alone would add $22, $220, $2,200 or $22,000 monthly at these cohort sizes. Confirm eligibility and seats before budgeting. [ElevenLabs API pricing](https://elevenlabs.io/pricing/api), [Professional Voice Clone](https://elevenlabs.io/docs/help-center/product/voices/my-voices/what-is-my-voices)

Projected R2 reads and writes fit within the published monthly Standard free allowances while those allowances are available to the account. At 1,000 teachers, one month of 12.5 GB exceeds 10 GB-month free, costing roughly $0.05–$0.06 for that storage under current and announced rates, with further storage accumulation depending on retention and object replacement. D1 and Pages Functions use the account’s included quotas and plan rates. Measure actual rows and requests with synthetic load before accepting a shared-infrastructure estimate. No spending or service activation was performed. [R2 pricing](https://developers.cloudflare.com/r2/pricing/), [D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/), [Workers and Pages Functions pricing](https://developers.cloudflare.com/workers/platform/pricing/)

## Verification and outstanding work

Run `node --test tools/lp/connect/voice.test.mjs` for the SQLite and synthetic provider/cache tests, and `node tools/lp/connect/voice-browser.mjs` for the Chromium teacher voice flow with synthetic responses and an audio test fixture. Pilot activation still requires an approved provider contract and credentials, suitable private R2, a real adult verification lifecycle against the agreed provider plan, reviewed consequential translations, multilingual listening review and deletion evidence. Smoke test that turning voice off preserves the standard learning flow. No real teacher voice samples, actual student records or live provider calls were used in development.

The Community Garden listening-directions segment is the reference. An activity adopts the adapter by keeping approved text and locale versions in its source, adding an exact catalog match, and mounting `mountInstructionalAudio` with the verified Connect context. Keep permanent text directions. This pilot has no wider activity catalog, dynamic synthesis, pronunciation dictionary, SSML or async batch pre-generation. Connect voice does not apply to official assessments.
