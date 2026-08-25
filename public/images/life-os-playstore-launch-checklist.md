# Life OS — Play Store Launch Checklist

This is a roadmap for later, once the Data Resilience module is built and you're ready to publish. It's not pure code — publishing to the Play Store is part engineering, part paperwork. Each item is marked:

- 🤖 **Coding agent** — hand this to a coding agent, same as the other modules.
- 🧑 **You** — a decision, account, or piece of content only you can provide.

Do these roughly in order; several later steps depend on earlier ones (you can't set up Digital Asset Links before you have a real domain, can't submit to Play Console before you have store assets, etc.).

---

## 1. Hosting on a real domain 🧑

Netlify Drop's random URLs won't work for a published app — the Play Store listing needs to point at a stable, permanent HTTPS domain you control.

- Buy a domain (or use a subdomain of one you already own) and deploy the built app there via Netlify, Vercel, or similar, connected to your GitHub repo for auto-deploy on updates (the README already recommends this path for ongoing updates).
- Once this is live, update the Supabase Auth settings' allowed redirect URLs to this domain (currently likely set to `localhost` for development).

## 2. Package as a TWA (Trusted Web Activity) 🤖 with your input on a few values

A TWA is how a PWA becomes an installable Android app without rewriting it natively — it wraps your existing site in a thin native shell that Play Store can distribute. Hand a coding agent:

> Package this PWA as a TWA using Google's Bubblewrap CLI, targeting [your domain]. Generate the Android project, configure `twa-manifest.json` (app name, package ID — reverse-domain style like `com.yourname.lifeos`, theme color matching the app's `#10141C`/parchment palette, icon and splash screen from the existing `public/icons/` assets), and produce a signed release AAB. Also generate the `assetlinks.json` file and tell me exactly where to host it (`/.well-known/assetlinks.json` on the domain) so Android verifies the app owns the site and hides the browser UI.

You'll need to supply: the app's package ID (pick one now, it can't change later), and a keystore for signing (Bubblewrap can generate one — **back it up somewhere safe**, losing it means you can never update the app under the same listing again).

## 3. Legal pages 🤖 draft, 🧑 review

Play Console won't accept the listing without a live Privacy Policy URL, and a personal-finance-plus-health-data app makes this more than a formality.

- Have a coding agent draft a **Privacy Policy** and **Terms of Service** based on what the app actually does: what data is collected (email for auth, tasks, water/workout logs, transaction amounts and categories), where it's stored (Supabase, hosted in [region]), that it's not shared with third parties beyond the processor (Supabase) needed to run the sync feature, and that users can export or delete their data at any time (link to the Settings page features from Part 3/Part 5 of the resilience module).
- 🧑 **Have a real person read it before publishing** — I'm not a lawyer and neither is a coding agent; for an app touching financial and health-adjacent data, a quick review (even just a knowledgeable friend or a low-cost online legal service) is worth it before it's live for the public.
- Host both pages somewhere permanent (a simple page on the same domain, or even a GitHub Pages doc) and keep the URLs stable — Play Console links to them and revisits them on updates.

## 4. Play Console account & setup 🧑

- Create a Google Play Developer account (one-time $25 fee).
- Fill out the **Data Safety** section honestly: declares what data is collected (auth email, financial and fitness entries), whether it's shared with third parties (Supabase, as your backend processor — this generally counts as "processed by a service provider," not "shared/sold," but read Google's current definitions when you fill this in since policy wording changes), and whether users can request deletion (yes, per Part 5).
- Set a content rating via Google's questionnaire (a personal tracker app should rate low/no concerns, but the questionnaire still needs to be completed).
- Pick a pricing model (almost certainly free, given the app's nature) and target countries.

## 5. Store listing assets 🤖 can generate drafts, 🧑 picks final versions

Play Store requires, at minimum: a 512×512 hi-res icon, a feature graphic (1024×500), and at least 2 phone screenshots (recommended: 4–8, showing Dashboard, Tasks, Water, Workouts, Finances). A coding agent can:
- Generate properly-sized icon variants from the existing pixel-art icon set in `public/icons/`.
- Take/format screenshots by running the built app and capturing each main screen at the required resolution.
- Draft the store listing copy (short description, full description) based on the README's module list — but write this in your own voice/review it, since it's public-facing marketing text, not internal docs.

## 6. Testing tracks before going public 🧑 process, 🤖 can help set up

- Use Play Console's **Internal Testing** track first (up to 100 testers, near-instant review) to install the TWA on a few real devices and confirm the Digital Asset Links verification works (no browser address bar showing — if it shows, verification failed) and that Supabase sign-in redirect URLs work correctly on-device.
- Move to **Closed Testing** with a slightly wider group before requesting **Production** review.
- Double-check on testing: sign-in/sign-out flow, cloud sync across two real devices, account deletion actually removing data (verify in the Supabase dashboard), and offline behavior (airplane mode, then reconnect — does a pending change sync?).

## 7. Supabase scaling check 🧑

Before opening this up beyond a handful of testers, check Supabase's current free-tier limits (database size, monthly active users, bandwidth, Edge Function invocations for the account-deletion function) against how many users you actually expect. If you're expecting real public uptake, budget for their paid tier rather than discovering a cap mid-launch.

## 8. Submit for review 🧑

Play Store review typically takes a few days for a new app. Once approved, updates to an already-approved app usually review faster. Remember: every update means rebuilding the TWA (Bubblewrap) and re-signing with the same keystore from step 2 — the web app itself (hosted on your domain) can update instantly without a new Play Store release, but the native shell only needs updating if the manifest/icons/package config changes, not for ordinary web content updates.

---

## Suggested order of operations

1. Finish the Data Resilience module (already in progress).
2. Domain + hosting (#1) — do this early, several other steps depend on a stable URL.
3. Legal pages (#3) — can happen in parallel with development, start the draft early since review takes time.
4. TWA packaging (#2) once the domain is live.
5. Play Console account + Data Safety form (#4) and store assets (#5).
6. Internal testing → closed testing (#6), fixing anything real-device testing surfaces.
7. Scaling check (#7), then submit (#8).
