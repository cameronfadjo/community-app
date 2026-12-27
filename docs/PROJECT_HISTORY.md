# Community App - Project History & Changelog

A consolidated record of development phases, enhancements, and fixes applied to the Community App ecosystem.

---

## Architecture Overview

Three applications sharing a unified Firebase backend with role-based access control:

| App | Stack | Port | Role |
|-----|-------|------|------|
| Community (Consumer) | Expo + React Native | 8081 | `consumer` |
| Admin Dashboard | Next.js | 3000 | `admin` |
| Partner Dashboard | Next.js | 3001 | `partner` |

**Firebase Project:** `community-86792`

### Custom Claims Structure
- **Consumer:** `{ role: 'consumer', moderationStatus: 'approved' }`
- **Admin:** `{ role: 'admin', permissions: ['moderate_users', 'moderate_venues', ...] }`
- **Partner:** `{ role: 'partner', venueIds: [...], verified: true }`

---

## Phase 1: Foundation (Completed Jan 16, 2026)

Infrastructure and backend setup:

- Expo project with TypeScript
- Firebase SDK integration (Auth, Firestore, Storage, Functions)
- Type system: `user.ts`, `venue.ts`, `review.ts`, `social.ts`
- Firestore security rules with moderation checks
- Storage rules (images only, 5MB max)
- Cloud Functions: `onUserCreate`, `updateVenueRating`, moderation endpoints
- Services layer: `auth.ts`, `firestore.ts`, `storage.ts`, `geolocation.ts`
- API layer: `users.ts`, `venues.ts`, `reviews.ts`, `social.ts`
- Theme/constants: pride-inspired color palette, spacing, typography

---

## Phase 2: Authentication & User Management (Completed Jan 16, 2026)

Full auth system with moderation workflow:

- **State:** Zustand auth store with Firebase sync
- **Hooks:** `useAuth` with computed properties (isAuthenticated, isApproved, isPending, etc.)
- **Components:** Button, Input, LoadingSpinner (reusable)
- **Screens:** Login, Register, Password Reset, Profile Setup, Moderation Pending
- **Navigation:** Auth-state-based routing, tab bar (Explore, Favorites, Social, Profile)
- **Flow:** Register -> Email verify -> Cloud Function creates profile (pending) -> Admin approval -> App access

**Files created:** 15 | **Lines of code:** ~2,500

---

## Phase 3: Visual-First Geolocation Discovery (Completed Jan 16, 2026)

Image-driven venue discovery optimized for travelers:

- **Geolocation:** Auto-detect location, permission handling, nearby queries
- **Map:** React Native Maps with custom emoji markers per category
- **Cards:** 220px hero images, category badges, price/rating/distance at a glance
- **Filters:** Horizontal scroll filter bar with emoji icons (Resorts, Clubs, Bars, Restaurants, Events, Attractions) + price filter modal
- **Detail Screen:** Full-screen image gallery, quick actions (Directions, Call, Website, Share), check-in button
- **Map/List Toggle:** Instant switch between spatial and scrollable views
- **Sample Data:** 5 San Francisco/Palm Springs venues for testing

**Design philosophy:** "Zero reading. All visuals. Instant gratification." Large images, emoji categories, minimal text.

**Files created:** 18 | **Lines of code:** ~3,500

---

## Phase 4: Core Features (Completed Jan 2026, 95%)

All major consumer features implemented:

- **Reviews:** Write with ratings, display, helpful voting, sorting, moderation
- **Check-ins:** Flow, history, location verification
- **Favorites:** Add/remove, list view, persistent storage, toggle on cards
- **Offers:** Browse, claim, QR code redemption, time-limited, My Offers tab
- **Social:** Activity feed, friend check-ins, recent reviews

**Remaining:** Seed real venue data to Firestore, switch from sample data to live queries.

---

## Admin & Partner Dashboards (Jan 18, 2026)

### Admin Dashboard
- User registration approval/rejection
- Venue submission review and featuring
- Platform statistics
- Role-based access via Firebase custom claims

### Partner Dashboard
- User moderation (filter by status, approve/reject/revoke)
- Venue moderation (approve/reject, toggle featured)
- Review management (filter by rating, delete inappropriate)
- Analytics (7-day activity, category distribution, top 10 venues)
- Role management script (`set-partner-role.js`)

---

## Enhancements & Security Fixes (Jan 26, 2026)

### Critical Security Fixes

1. **Removed hardcoded secret fallbacks** in `setAdminClaim.ts` and `setPartnerClaim.ts`
   - Eliminated default `'CHANGE_ME_IN_PRODUCTION'` fallback
   - Returns 503 if secrets not configured
   - **Action required:** `firebase functions:config:set admin.bootstrap_secret="..." partner.bootstrap_secret="..."`

2. **Restricted CORS** on Cloud Functions
   - Replaced wildcard `*` with specific origin allowlist
   - Allowed: `localhost:3000`, `localhost:3001`, production domains
   - **Action required:** Update allowed origins for production domains

3. **Fixed timestamp mismatches** across all dashboards
   - Replaced `new Date()` with `serverTimestamp()` in all Firestore updates

### UX Enhancements

4. **Error boundaries** added to both dashboards (root + dashboard level)
5. **Toast notification system** in partner dashboard (success/error/warning/info, auto-dismiss, stacking)
6. **Loading skeletons** (CardSkeleton, TableSkeleton, DashboardSkeleton, VenueDetailSkeleton)
7. **Shared constants file** (`partner-dashboard/lib/constants.ts`) - eliminates magic numbers

### Known Remaining Issues

- `'system'` venue creation bypass still active in `firestore.rules` (remove after seeding)
- Admin email domain validation not enforced (`.env.local` has `ALLOWED_ADMIN_EMAIL_DOMAINS` but unused)
- Toast migration incomplete (venues, reviews, login pages still use `alert()`)
- No pagination on data queries
- No unit tests

### Priority Roadmap (as of Jan 26, 2026)

**Immediate:** Set Firebase secrets, remove system bypass after seeding, test fixes
**Short-term:** Email domain validation, form validation, finish toast migration
**Medium-term:** Pagination, shared types package (Zod), unit tests, Sentry
**Long-term:** Monorepo refactor, shared Firebase utilities, E2E tests, >70% coverage

---

## Activity-First Rebuild (September 2026)

The consumer app was refocused from a venue directory with a social feed to
a going-out app: pick an activity, see what's on, go.

### What changed

- **Events are the core unit.** Each event has one to three activities, a
  venue, start and end times, cover, tags, and an optional perk.
- **Activities are data.** They live in the `activities` collection and are
  managed by admins. A starting set of 26 is seeded by
  `pnpm --filter @community/admin-dashboard seed:activities`.
- **Browsing needs no account.** The app opens to What's on. Sign-in is asked
  for only when unlocking a perk at the door.
- **Partners post their own events** from the partner dashboard, with weekly
  repeat. Events publish immediately.
- **Perks unlock on arrival** (within 150 m), last 15 minutes, and are
  redeemed by staff pressing and holding a button on the person's phone.
- **New visual style:** light background, Nunito, and the six rainbow flag
  colors assigned to activities.

### What was removed

- Community feed, check-in posts, and likes
- Favorites, written reviews, and venue pages in the consumer app
- The old offers system (claim codes, QR, offer analytics)
- The approval step for new consumer accounts

Venues are still used: every event happens at one.

### Server functions

- Run on Node.js 22 with `firebase-functions` 7 (first-generation functions)
- Built automatically before each deploy
- `setAdminClaim` and `setPartnerClaim` were removed. They relied on a
  configuration feature that no longer exists, and roles are granted with
  scripts instead.

### Launch preparation (late September 2026)

- The home tab became "What's on". It shows the week when fewer than three
  events are on today.
- Events can repeat weekly, every two weeks, or monthly on a numbered
  weekday.
- Activities were refocused on going out. Support groups were retired.
- Every event is 18+ or 21+. The app asks people to confirm they are 18 or
  older the first time it opens.
- Terms and Privacy links were added, with a website to hold the pages.
- Moderation moved to the admin dashboard. Partners only manage their own
  events.
- User records became private to their owner and admins.

### Clean-up (September 27, 2026)

Removed everything left over from features the app no longer has:

- Reviews: dashboard pages, rules, Cloud Functions, indexes, and types
- Venue ratings, which came from reviews
- Venue submission by users; admins manage venues
- Unused profile fields: bio, photo, favorites, subscription tier, verified
- Photo upload helpers; storage rules are closed until a feature needs them
- The `moderateUser` and `moderateVenue` functions, which nothing called
- Old guides that described the earlier app

The partner role script moved beside the admin one. Lint now runs on both
dashboards and passes.

### Venues and events for hosts (September 27, 2026)

- Admins can add venues by form or load them from the Connecticut list.
  Every venue is verified by an admin before it can be approved.
- Admins can post an event for a host. The app shows it as not yet
  confirmed until the host says the details are right.
- The event form and the event data code are shared by both dashboards.
- A host can claim events posted for them. An admin checks the claim and
  hands the events over, with their perk totals.
- The app creates each person's profile itself, so the `onUserCreate`
  function was removed. Two functions remain.
- The app loads events once and reuses them, to cut database reads.
- Partners have an Insights page: views, directions, and the perk funnel,
  as anonymous counts. Stage 1 of the plan agreed on September 27, 2026.
- Perk records are deleted 30 days after the event.
- Venues can carry links to their social accounts.

### Security rules tests (September 27, 2026)

- Every rule now has tests, in `apps/rules-tests`, run on GitHub with each
  pull request.
- Venues approved before verifying existed are no longer offered to
  partners. There were 13 in the live project, left from the earlier
  version of the app.
- The app can now look for a perk someone hasn't unlocked yet without
  being refused.

### Looking ahead and saving (September 27, 2026)

- The home screen can show today, this week, or this month (the next 30
  days). The month is loaded only when someone asks for it.
- Lists that cover more than one day have a heading for each day.
- People can save an event. The saved list is a fourth tab, and it stays
  on the phone: nothing about who saved what reaches the server.
- A reminder comes the day before a saved event, or two hours before if it
  was saved later than that. Reminders are set on the phone.
- A repeating event is saved one date at a time.
- Hosts see how many times an event was saved, as an anonymous count.

### Look and feel pass (December 26, 2026)

Same direction as before: light, Nunito, the six flag colors, blue button.

- Events with no photo get a small poster drawn in their activity's color,
  in place of an empty block. An event always gets the same poster.
- The home screen marks which activities have something on right now.
- Buttons, tiles and cards give under the finger. Screens arrive in
  sequence. All of it is switched off for people who ask their phone for
  less motion.
- The tab bar shows which tab is open by shape as well as color, and its
  labels are no longer cut off.
- The home screen has placeholders in the shape of the page while it
  loads. The location button moved beside the list it changes.
- The event page offers to work out the distance where it used to show a
  dash. The pick screen says which pick this is, "2 of 6".
- The welcome screen opens with six posters in the flag colors.

Checked in a browser at phone width, not yet on a phone.

### Sign-in, privacy and account deletion (December 26 and 27, 2026)

- Google sign-in works in the phone app, and Sign in with Apple was added
  for iPhone. Both stay hidden on phones until they are set up.
- People stay signed in on a phone when the app closes.
- The Privacy Policy says the sign-in is kept on the phone. On Android the
  app is left out of backup to a Google account and out of the copy made
  when a new phone is set up.
- Deleting an account made with Apple also ends the link on Apple's side.

None of it has been run on a phone.

### On hold (December 27, 2026)

Work was paused on this day. Cameron's words: "The UI needs work. The
overall app needs work that I shouldn't focus on right now." Everything
is merged and there are no open branches. Start with
`docs/PICK_UP_HERE.md`.

### Still open

- Cameron has not yet said what about the look and the app needs work.
  That comes first. See `docs/PICK_UP_HERE.md`.
- Nothing has been run on a real phone or a simulator.

- Venues loaded from the Connecticut list need their addresses and map
  positions confirmed before they can be approved
- Busy level ("Filling up") is not yet calculated from real arrivals
- The Map tab is a nearest-first list; an interactive map needs native setup
- Event photo upload
- Push notifications
- Google sign-in on phones, and Sign in with Apple on iPhone, are built
  but switched off until the iOS and Android apps are registered in
  Firebase and the settings are filled in. Neither has been run on a
  phone. See "Sign in options" in `docs/STORE_LAUNCH.md`.
- Deleting an account made with Apple now ends the link on Apple's side
  too. It is built but does nothing until an Apple key is stored for the
  server functions, and it has not been run on an iPhone. See "Ending the
  link at Apple when an account is deleted" in `docs/STORE_LAUNCH.md`.

---

*Last consolidated: December 27, 2026*
*Sources: PROJECT_STATUS.md, PHASE_2_COMPLETE.md, PHASE_3_COMPLETE.md, PHASE_4_STATUS.md, ADMIN_ARCHITECTURE.md, ENHANCEMENTS_SUMMARY.md, SYSTEM_FIXES.md*
