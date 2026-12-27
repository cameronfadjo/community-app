# Pick up here

Work on this app was put on hold on December 27, 2026. This page is the
place to start when it resumes. It says where things stand, what to do
first, and where the detail is kept.

Each item is marked with who does it:

- **Cameron**: needs a person, an account, money, or a decision.
- **In the repo**: code or config work.

## Why it was paused

Cameron's words on December 27, 2026: "The UI needs work. The overall app
needs work that I shouldn't focus on right now."

No detail was given about what in the look or the app falls short. That
is the first thing to settle on return. See "First steps" below.

## Where things stand

- **Everything is on `main`.** Every pull request is merged. The last is
  number 20, which added this page. Once it is merged there are no open
  pull requests and no other branches, here or on GitHub.
- **All checks pass.** Tests, type checks, the security rules tests and
  the server functions build were green on the last pull request.
- **Nothing has ever run on a real phone or a simulator.** Everything was
  checked in tests, in local emulators, or in a browser at phone width.
- **Nothing in this repo shows what is live.** Whether the rules, the
  server functions or the website were ever deployed has to be read in
  the Firebase console, project `community-86792`.
- **The app shows sample events** in the development version, because no
  real events are posted. A store build never shows samples.

### What works today

- Browsing by activity without an account: tonight, this week, this month.
- An event page, saving an event on the phone, and reminders.
- A first-open check that the person is 18 or older.
- Accounts with email and password, and deleting an account in the app.
- Perks unlocked by arriving at the venue, checked on the phone.
- A partner dashboard where venues post events, and an admin dashboard.
- A small website with the Terms, Privacy, support and delete-account
  pages. It is built but not published, and its settings are blank.

### Built, but switched off until it is set up

| What | What it waits for | Where the steps are |
| --- | --- | --- |
| Google sign-in on phones | The iPhone and Android apps registered in Firebase, and the Google client IDs filled in | `STORE_LAUNCH.md`, "Switching it on for phones" |
| Sign in with Apple on iPhone | An Apple developer account, and the setting switched on | `STORE_LAUNCH.md`, "Sign in with Apple" |
| Ending the link at Apple when an account is deleted | An Apple key stored for the server functions | `STORE_LAUNCH.md`, "Ending the link at Apple when an account is deleted" |
| Terms and Privacy links in the app | The website published, and its two addresses set | `STORE_LAUNCH.md`, phase 2 |

## First steps on return

1. **Cameron**: Say what about the look and the app needs work. Open the
   app (see "How to run it"), go through each screen, and write down
   what feels wrong. Even a rough list changes what gets built next.
   The December 2026 look and feel pass is described in
   `PROJECT_HISTORY.md`; it is the starting point, not a finished design.
2. **Cameron**: Decide whether the plan is still the same: Connecticut
   first, venues pay and people never do, activity first, nothing social.
3. **Cameron**: Make the decisions that block a store build. They are
   listed in `STORE_LAUNCH.md` under "What Cameron needs to decide this
   week": store name, domain, bundle identifier and Android package,
   individual or organization, sign-in options, iPad, a lawyer, crash
   reporting.
4. **In the repo**: Check what has gone out of date during the pause. See
   the next section.
5. **Cameron**: Run the app on a real phone before anything else is
   built on top. The test script is phase 9 of `STORE_LAUNCH.md`.

## What goes out of date while this sits

- **Expo and React Native.** The app is on Expo 54 and React Native
  0.81.5. Both stores raise their minimum each year, and Expo drops old
  versions. Expect an update before the first store build.
- **Firebase and the server functions.** The functions run on Node 22.
  Check that it is still supported before deploying.
- **Store rules, fees and forms.** `STORE_LAUNCH.md` was checked against
  the code on December 27, 2026, but the store facts in it are older.
  Confirm each one on the official page.
- **The Connecticut lists.** The venues and events in
  `docs/launch-connecticut/` came from a directory last updated in
  February 2026. Treat every row as a lead to confirm.
- **Anything already paid for or live.** **Cameron**: check the Firebase
  console for running services and billing, and any developer account
  that renews.

## Small code jobs left open

- The browser version prints the person's coordinates to its console
  (`apps/community/src/utils/location.ts`). Remove or guard it.
- The message shown when location is denied still says "nearby LGBTQ+
  venues and experiences". Match it to the purpose wording in `app.json`.
- Android has no notification icon, so it shows a default one.
- The name "Community" is written into several messages and settings.
  Replace it once the store name is chosen.
- A way for store reviewers to unlock a perk without being at a venue.
- The bundle identifier and Android package, once Cameron chooses them.

## Not needed for launch

- The busy level ("Filling up") worked out from real arrivals.
- An interactive map. The Map tab is a nearest-first list.
- Event photo upload.
- Push notifications. Reminders are scheduled on the phone.

## How to run it

Install once, from the top folder:

```bash
pnpm install
```

See the app in a browser at http://localhost:8081. Make the window
narrow, or use the browser's phone view:

```bash
pnpm --filter @community/mobile exec expo start --web --port 8081
```

Run every test and type check:

```bash
pnpm turbo test type-check
```

Run the server functions' tests, from `apps/community/functions`:

```bash
npm test
```

The security rules tests need Java, which is not set up on Cameron's Mac
by default. The copy inside Android Studio works. From `apps/rules-tests`:

```bash
JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home" PATH="$JAVA_HOME/bin:$PATH" firebase emulators:exec --only firestore --project demo-community --config ../community/firebase.json "pnpm --filter @community/rules-tests exec vitest run"
```

The shared rules in `packages/types` must be rebuilt with `pnpm build`
before the apps see a change to them.

## Rules that have held so far

These were decided along the way. Change them on purpose, not by drift.

- People never pay. Venues do.
- Nothing social: no profiles, no friends, no shared plans.
- The saved list stays on the phone. Partners see anonymous totals only.
- Browsing never needs an account.
- The look: light, the Nunito typeface, the six flag colors as pastels,
  a blue main button.
- New rules are written test first, and a database rule is preferred to
  a server function where either would do.
- Docs are in plain language and say what was not checked.

## Where the detail is

| Page | What it holds |
| --- | --- |
| `STORE_LAUNCH.md` | Every step to the two stores, with who does it |
| `PROJECT_HISTORY.md` | What was built and when, and what is still open |
| `OPERATIONS.md` | Deploying, roles, troubleshooting |
| `OUTREACH.md` | The plan for signing venues |
| `TICKETING.md` | Thinking on ticket sales |
| `PARTNER_INSIGHTS.md` | What partners can and cannot see |
| `legal/` | Draft Privacy Policy and Terms of Use |
| `store-listing/` | Draft store text and the screenshot plan |
| `launch-connecticut/` | Venue and event lists for the first market |
