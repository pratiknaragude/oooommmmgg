# SurveyLens AI

A responsive, original marine survey reporting landing page. React, TypeScript and Vite; native CSS and SVG. This is a **pre-launch concept**, not a working reporting platform. No deployment has been performed.

## Run and build

Use Node 22.12+ or a supported newer release.

```sh
npm ci
npm run dev
npm run build
npm run preview
```

Vite prints the local address. Development uses port 5173 by default. Deploy the generated `dist/` directory to static hosting after completing the prelaunch checks. Set the production site URL and an absolute `og:image` URL before publishing. The 1200×630 social preview is rendered from the live hero.

## Visual design

The hero uses locally hosted Barlow Condensed for the headline, with a serif italic accent. Archivo and DM Sans handle the rest of the page. Eight original photographic-style concept images cover the gallery, offline capture, memory-card import, the sample report, the fictional finding and the surveyor section. They do not depict customers or actual survey evidence.

The static WebP ship poster is preloaded. The eight-second muted MP4 is attached after window load, poster decode, fonts, a paint opportunity and idle time, and only while the hero is visible. Phones get a 768 px version. Reduced motion, Save-Data and slow 2G connections retain the poster. A visitor can pause the loop, and switching scenes, hiding the tab or scrolling away pauses decoding. The ocean and wake are rendered offline. The browser ships no WebGL renderer. On desktop, the two early-access link surfaces react to pointer proximity with a damped spring while their anchor positions stay fixed.

The four-step walkthrough can be stepped through, paused and replayed. Reduced-motion preferences disable its automatic start from the hero.

The initial research included [Linear](https://linear.app/), [Samsara](https://www.samsara.com/) and the [Awwwards industrial collection](https://www.awwwards.com/websites/industrial/).

## Form and backend status

**No backend is configured. No data is sent, persisted or collected.** The form validates a local preview only and never reports successful signup. There are no secrets or runtime environment variables. `.env.example` records this deliberately disabled state. Form entries and fictional demo state are held in page memory, discarded on reload, and never written to browser storage. Do not enter client evidence, vessel identifiers or real confidential material. Test with synthetic `example.test` emails only.

The brief permits a disabled preview when no backend is available. Connecting a backend is a launch dependency, not an existing feature. Before enabling submission:

1. Configure an actual server endpoint and private database or reputable form service. Never place service credentials in `VITE_*` variables or browser code.
2. Validate allowed role, survey type, time range, numeric report volume, email and length limits server-side. Trim values and normalize email before applying a unique constraint; define the deduplication response without revealing other users' data.
3. Store UUID, UTC created time, explicit consent, source, sanitized UTM fields and referrer. Add per-client rate limits, request-size limits, a honeypot check and abuse monitoring at the server boundary.
4. Deny public lead reads and updates. Use authenticated server-side admin access for CSV export; no browser lead list. Establish deletion and retention procedures.
5. Add operator identity, a real contact route and an accurate privacy/retention policy. Decide applicable consent requirements with the operator. Keep marketing consent optional and separate.
6. Replace the preview action with real loading/error/success states. Only claim success after confirmed persistence. Handle retries and duplicates idempotently. Add endpoint tests for validation, persistence failures, duplicate email, rate limiting and access isolation.

There is no authenticated export procedure yet because no lead store exists. Once configured, document the actual provider's private dashboard or authenticated export endpoint here. No email, subscription, scheduling or payment flow is configured.

## Analytics

Local custom events are dispatched on `window` as `surveylens:analytics` with `{event}` only: `hero_cta_click`, `workflow_view` (once), `demo_interact`, `form_start` (once per mount), and `form_error`. Nothing is transmitted. No sensitive field contents are included. A privacy-reviewed adapter can subscribe to these events. `lead_submitted` must only be added after successful backend persistence. Attribution and channel conversion analysis are intentionally deferred until that backend and privacy configuration exist.

## Verification

```sh
npx playwright install chromium
npm test
```

Tests exercise widths 360/390/768/1024/1440, overflow, JS errors, navigation, keyboard entry, reduced motion, the no-WebGL scene, FAQ expansion, severity/approval transitions, form validation and preview-only behavior. Desktop and mobile screenshots are written to `qa/`. No real leads are used. Live persistence, duplicate handling and submission analytics cannot be tested until a backend exists. Build checks TypeScript before bundling. No Lighthouse score or real-world speed guarantee is claimed.

## Prelaunch checklist

- Connect and verify backend, data isolation, deduplication, rate limiting, success/error/loading states and private admin export.
- Finalize operator contact, privacy, consent, retention, deletion, processing and pilot ownership terms.
- Verify wording, unvalidated time hypotheses, supported hardware and export roadmap with the founder.
- Set canonical URL, absolute social image URL and verify the included raster social image; validate social previews.
- Review keyboard and screen-reader behavior, contrast, mobile screenshots and supported browser devices.
- Run representative Lighthouse performance/accessibility audits; target 90+ and practical LCP ≤2.5s without presenting those as verified today.
- Configure privacy-respecting analytics and attribution only after policy review; test persistence-gated `lead_submitted`.
- Publish only after separate authorization and confirmation that live collection/privacy/contact settings are ready.

## Local QA

On Windows with Google Chrome installed, use the following PowerShell commands to test and refresh the previews while the dev server is running on port 5173.

```powershell
$env:PLAYWRIGHT_CHANNEL = 'chrome'
npm test
node scripts/capture.mjs
```

The suite includes an automated accessibility scan and interactive walkthrough, gallery, editing and approval checks. Automated coverage does not certify accessibility. Screenshots are in `qa/` and the social image is in `public/og.png`. Live persistence remains unconfigured and untested.

## Art and motion

Optimized assets are in `public/`. Recreate both silent tracking-shot clips with Chrome, FFmpeg and a running dev server on port 5173 using `node scripts/render-passage.mjs`. The offline renderer uses the poster, a traced rigid vessel silhouette, a moving wave height field and a bow-and-stern wake. The last second blends into the first for continuous playback.

The opening comparison is in `qa/opening-performance.json`. To repeat it, build the current site and run `node scripts/measure-opening.mjs <path-to-previous-dist>`. Local lab timings depend on the machine and connection and do not establish field performance.
