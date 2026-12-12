# Phreddit

[![CI](https://github.com/rishrm/phreddit/actions/workflows/ci.yml/badge.svg)](https://github.com/rishrm/phreddit/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

Phreddit is a forum for community discussions. Join a community, start a thread, or follow a conversation as replies and votes come in.

[Browse Phreddit](https://phreddit.vercel.app) as a guest or create an account to participate.

## Screenshots

![Home feed with persistent navigation and flair filtering](images/screenshots/home.jpg)

![Admin profile user management](images/screenshots/admin-profile.jpg)

## Features

- **Find a discussion.** Search posts, replies, communities, people and flairs. Sort posts by date or choose Active to see threads with recent replies. Communities you join appear first in your feed.
- **Follow a thread.** Write posts and nested replies in Markdown. Sort comments by score or date. New comments, edits and votes appear without a refresh.
- **Save and vote.** Bookmark posts in your profile. Once you have 50 reputation, you can vote on other people's posts and comments, switch your vote or undo it.
- **Manage a community.** Create a community, share direct links to discussions and report posts for review. Administrators can review reports, record decisions, remove content and manage accounts.

See the [API reference](docs/API.md), [architecture notes](#architecture-notes), [performance measurements](docs/PERFORMANCE.md) and [security policy](SECURITY.md).

## Tech Stack

- **Client:** React 18, Vite, react-router-dom, socket.io-client, Lucide, marked + DOMPurify, Vitest + React Testing Library, Playwright
- **Server:** Node.js, Express 4, Socket.IO, Mongoose 9, express-session + connect-mongo 6, express-rate-limit, bcrypt, helmet
- **Database:** MongoDB (text indexes for search, compound indexes for listings)

## Project Structure

```
phreddit/
├── client/               # React app (Vite)
│   ├── src/
│   │   ├── api/          # fetch wrapper for the REST API
│   │   ├── components/   # Banner, PostCard, CommentItem, ConfirmDialog, RichText, ...
│   │   ├── pages/        # routed pages (Home, Post, Community, Profile, UserProfile, ...)
│   │   ├── realtime.js   # Socket.IO subscription helper
│   │   └── utils/        # formatting + post/comment helpers (unit tested)
│   └── e2e/              # Playwright specs
├── server/
│   ├── bench/            # dependency-free benchmark + volume seeder
│   ├── middleware/        # auth, CSRF/origin checks, rate limiting
│   ├── models/           # Mongoose schemas + indexes
│   ├── routes/           # REST endpoints
│   ├── tests/            # node:test unit + integration suites
│   ├── utils/            # voting, serialization, validation, cascade deletes
│   ├── realtime.js       # Socket.IO emit wrapper
│   └── server.js         # app factory + HTTP/Socket.IO bootstrap
├── .github/workflows/ci.yml
├── AGENTS.md             # commands + invariants for AI coding agents
├── render.yaml           # Render blueprint for the API
└── vercel.json           # Vercel config for the client
```

## Setup

Use the latest patch of Node.js 22 to match CI and the client test dependencies. Run MongoDB locally or configure an Atlas database.

```bash
# 1) Install dependencies
npm run install:all

# 2) Configure the server
cp server/.env.example server/.env   # edit values as needed

# 3) Run the API (http://localhost:8000)
npm --prefix server run dev

# 4) Run the client (http://127.0.0.1:5173) in another terminal
npm --prefix client run dev
```

The Vite dev server proxies both `/api` and the `/socket.io` WebSocket to the API, so no client env vars are needed locally.

## Sample Accounts

**Optional. The seed deletes existing forum data in the selected database.** Run it only against a disposable database. It creates one administrator and three sample users.

Set `ADMIN_PASSWORD` and `DEMO_PASSWORD` in your shell. The following command targets the default local database explicitly.

```bash
MONGO_URI=mongodb://127.0.0.1:27017/phreddit \
CONFIRM_DATABASE_RESET=phreddit node server/init.js admin@example.com adminuser
```

| Role | Email | Password |
|---|---|---|
| Admin | Value passed to `init.js` | `ADMIN_PASSWORD` |
| User | `alex@example.com` | `DEMO_PASSWORD` |
| User | `jamie@example.com` | `DEMO_PASSWORD` |
| User | `taylor@example.com` | `DEMO_PASSWORD` |

For any other database, set `MONGO_URI` in the environment and set `CONFIRM_DATABASE_RESET` to the exact database name. The default local `phreddit` database also accepts the shorthand `node server/init.js <email> <display-name> <password>` without reset confirmation. Remote databases require both password variables.

## Environment Variables

Server (`server/.env`):

| Variable | Purpose | Default |
|---|---|---|
| `MONGO_URI` | MongoDB connection string | `mongodb://127.0.0.1:27017/phreddit` |
| `PORT` | API port | `8000` |
| `SESSION_SECRET` | Session signing secret (set a long random value) | dev fallback |
| `CLIENT_ORIGIN` | Comma-separated allowed CORS origins | localhost:5173 |
| `ADMIN_EMAIL` | Existing administrator to verify at startup (never auto-promotes) | unset |
| `ADMIN_PASSWORD`, `DEMO_PASSWORD` | Passwords for the administrator and sample accounts when seeding a database | unset |
| `CONFIRM_DATABASE_RESET` | Database name required to authorize the destructive seed | unset |
| `SESSION_COOKIE_SAMESITE` | Cookie same-site policy; Vercel proxy deployments use `lax` | `lax` |
| `SESSION_COOKIE_SECURE` | `true` in production (HTTPS) | `false` |
| `SESSION_TTL_MS` | Browser/session-store lifetime in milliseconds | 7 days |
| `TRUST_PROXY` | `true` behind a reverse proxy (Render, etc.) | `false` |
| `JSON_BODY_LIMIT` | Request body size cap | `1mb` |
| `AUTH_RATE_LIMIT_*`, `API_RATE_LIMIT_*`, `DISABLE_RATE_LIMIT` | Login/register and global API rate limiting | see `.env.example` |

Client (`client/.env`):

| Variable | Purpose |
|---|---|
| `VITE_SOCKET_URL` | Render API origin used by Socket.IO in production |
| `VITE_API_BASE_URL` | Direct API base for local/non-Vercel deployments; leave unset on Vercel |
| `VITE_DIRECT_API` | Set `true` only to bypass the production same-origin `/api` proxy |

`NODE_ENV=test` (set automatically by the test scripts) enables a test-only `x-test-user-id` auth header used by the integration suite. It is inert in any other environment.

## Scripts

Root convenience scripts:

| Script | What it does |
|---|---|
| `npm run install:all` | `npm ci` in both `server/` and `client/` |
| `npm run lint` | ESLint for server and client |
| `npm run test:unit` | Server unit tests (node:test) + client unit tests (Vitest) |
| `npm run test:int` | Server integration tests (needs MongoDB; uses a disposable database) |
| `npm run test:e2e` | Playwright end-to-end tests (boots API + client; needs MongoDB) |
| `npm run build` | Production client build |

Server extras: `npm --prefix server run admin:promote` (explicit administrator promotion), `npm --prefix server run admin:reset-password` (guarded administrator recovery), `npm --prefix server run bench:seed` (seed a benchmark database), and `npm --prefix server run bench` (dependency-free HTTP load test).

## Testing

| Suite | Command | Needs MongoDB | CI job |
|---|---|---|---|
| Server unit (36 node:test tests) | `npm --prefix server run test:unit` | No | lint-and-unit |
| Client unit (42 Vitest + RTL tests) | `npm --prefix client run test:unit` | No | lint-and-unit |
| Server integration (36 supertest tests, disposable DB per data suite) | `npm run test:int` | Yes | integration |
| End-to-end (5 Playwright browser flows) | `npm run test:e2e` | Yes | e2e |

Each integration suite that uses MongoDB gets a disposable database. CI runs MongoDB as a replica set so the tests exercise transactions. The client suite covers Markdown sanitization, image privacy, keyboard navigation and feed updates.

Before the first browser run, install Chromium with `npx --prefix client playwright install chromium`. Playwright starts both servers and checks login across reloads, voting, live replies in two browsers, pagination during a new post and mobile navigation. CI fails if a test needs a retry to pass.

## Benchmarks

To measure post-listing throughput and latency against an isolated dataset:

```bash
# Terminal 1 — seed and serve a volume dataset
MONGO_URI=mongodb://127.0.0.1:27017/phreddit_bench \
CONFIRM_DATABASE_RESET=phreddit_bench npm --prefix server run bench:seed -- 2000
MONGO_URI=mongodb://127.0.0.1:27017/phreddit_bench \
DISABLE_RATE_LIMIT=true npm --prefix server start

# Terminal 2 — run the load test (50 connections, 15s by default)
npm --prefix server run bench
```

The recorded 2,000-post/6,000-comment local profile observed 947-1,000 successful req/s with 69.1-98.9 ms p99 for Active sort after replacing correlated per-post comment lookups with transactionally maintained activity metadata. The measured baseline was 40 req/s at 1,788.7 ms p99. See [docs/PERFORMANCE.md](docs/PERFORMANCE.md) for the full commands, environment, repeated results, query plan, and limitations. These are local endpoint measurements, not a claim about simultaneous production users.

## Deployment

The client and API deploy separately.

**Database — MongoDB Atlas (free M0):**
1. Create a cluster and a least-privilege database user. Restrict network access to Render egress ranges when your plan provides stable ranges; otherwise use Atlas's temporary broad allowlist with a strong generated database password.
2. Copy the connection string; this is `MONGO_URI`.

**API — Render (free):**
1. Push this repo to GitHub, then in Render choose **New → Blueprint** and select the repo (`render.yaml` configures the service).
2. Set `MONGO_URI` to the Atlas string and `CLIENT_ORIGIN` to your exact Vercel production URL. The blueprint sets HTTPS cookies, proxy trust, session lifetime, and the API rate limit. Unsafe production requests require both a session-bound CSRF token and a matching `Origin`.
3. Verify `https://<api>.onrender.com/api/health` returns `{ "ok": true }`. Register the production owner through the app, then promote it explicitly with `MONGO_URI=<atlas-uri> ADMIN_EMAIL=<email> CONFIRM_ADMIN_PROMOTION=<email> npm --prefix server run admin:promote`. Set the same `ADMIN_EMAIL` in Render and redeploy; startup verifies it but never changes privileges.
4. For a disposable Atlas database, see [Sample Accounts](#sample-accounts). Seeding deletes existing forum data, including administrator accounts.

**Administrator password recovery:**

This is an operator-only command, not a public password-reset endpoint. It only accepts an existing administrator, applies the same password rules as registration, rejects password reuse, and invalidates every stored session after success. Configure `MONGO_URI`, `ADMIN_EMAIL`, `CONFIRM_ADMIN_PASSWORD_RESET` (an exact copy of the email), and `ADMIN_NEW_PASSWORD` through a deployment secret store; then run:

```bash
npm --prefix server run admin:reset-password
```

On Render, add the two recovery-only values (`CONFIRM_ADMIN_PASSWORD_RESET` and `ADMIN_NEW_PASSWORD`) as temporary secret environment variables, run the command from the service shell, and remove both immediately afterward. Never put the URI or password in command arguments, source control, chat, or shell history.

**Client — Vercel (free):**
1. Import the repo into Vercel. `vercel.json` builds the client, preserves SPA deep links, and proxies `/api/*` to the Render API so browser sessions remain first-party and work in Safari.
2. Set `VITE_SOCKET_URL=https://<api>.onrender.com`. Socket.IO connects directly because Vercel external rewrites do not proxy WebSocket upgrades. If the Render service name changes, update both this variable and the external `/api` destination in `vercel.json`.
3. Leave `VITE_API_BASE_URL` unset (or remove an older value) and deploy. Verify `/api/health`, registration, login, logout, and a live two-window comment from the public Vercel URL.

## Architecture Notes

- **App factory:** `createApp()` builds the Express app without binding a port, so integration tests run against an in-process app with a disposable database per test file. `startServer()` wraps it in an HTTP server and attaches Socket.IO.
- **Realtime:** route handlers publish through a small `realtime.js` wrapper (`emitPostUpdated`). Clients on a post page join a `post:<id>` room and refetch on updates — an invalidation-style design that stays correct without duplicating server state on the client.
- **Voting:** vote add/remove/switch are single conditional `findOneAndUpdate` operations, so concurrent requests cannot double-count. `votedBy` is never sent to clients; each response carries only the caller's own `userVote`.
- **Comments:** fetched flat with one indexed query (`{ post: 1, createdAt: -1 }`) and assembled iteratively in memory, so nesting depth is not truncated by recursive populate. A 5,000-comment response cap prevents unbounded memory use and is surfaced to the UI.
- **Discovery:** post/comment search resolves matching ids first because `$text` cannot appear inside `$or`; a separate bounded endpoint uses weighted text indexes to return safe community, public-user, and flair matches without exposing member lists or email addresses.
- **Listings:** all three sorts and pagination boundaries are computed database-side. Versioned Base64URL cursors carry the final compound sort keys and are bound to the effective sort, filters, search, and joined-community ordering context. Lexicographic continuation predicates avoid deep `$skip`, remain stable when newer rows arrive, and use `_id` as the deterministic equal-time tie-breaker. Continuations fetch one extra key to detect another page and omit a repeated count query; `commentCount` and `latestCommentAt` are maintained with comment writes and indexed for Active ordering. A deprecated `page` fallback remains only for rolling-deploy compatibility.
- **Delivery:** all API responses are `private, no-store` and carry a validated `X-Request-ID`; 500 responses surface that reference to the UI. Route-level code splitting reduced the measured initial production JavaScript from 357.3 kB (112.3 kB gzip) to 199.2 kB (65.7 kB gzip), with Markdown and heavier pages loaded on demand.
- **Sessions:** stored in MongoDB via connect-mongo; hashes are excluded by default at the Mongoose schema boundary, session IDs regenerate on login, and missing-user login attempts perform the same bcrypt work as bad passwords. Guests do not allocate a session during read-only bootstrap; the client obtains a synchronizer token only before the first unsafe request and refreshes it once after expiration. Vercel proxies REST through same-origin `/api`, allowing `SameSite=Lax`; unsafe requests must also come from `CLIENT_ORIGIN`. Registration intentionally returns to Welcome before login. The `x-test-user-id` header is inert outside `NODE_ENV=test`.
- **Transactions and cascade deletes:** supported replica sets use MongoDB transactions for votes, reputation, ownership references, memberships, moderation, and children-first cascade deletion. Standalone local MongoDB uses the same idempotent operations without a transaction; CI forces the replica-set path.
- **Markdown** is rendered client-side with `marked` and sanitized with DOMPurify (scripts, event handlers, and `javascript:` URLs are stripped; links open in a new tab with `rel="noopener"`).

The REST surface and authorization rules are summarized in [docs/API.md](docs/API.md). Security reporting and supported-version information live in [SECURITY.md](SECURITY.md).

## Reliability and Security

Regression tests cover the following security, accessibility, and data-consistency behaviors:

- Active sorting is tested with multiple commented posts and uses the latest comment timestamp.
- Joined-community priority is part of the cursor ordering key, so pagination crosses from joined to other communities without duplicates or reordering.
- `votedBy` arrays are stripped from every post/comment response, including private profile endpoints.
- Deleting a voter reverses their reputation impact before removing vote records.
- User-content limits and Markdown hyperlink rules are enforced by both forms and the API.
- Duplicate-key races return a stable `409`, production requires a session secret, and auth limiter storage is bounded.
- A global per-IP request budget protects every API route; unsafe methods require a constant-time-validated session CSRF token and a trusted browser origin.
- Read-only guest bootstrap creates no session cookie; private API responses cannot be retained by shared browser/CDN caches.
- Database health fails closed with `503`, while request IDs connect user-visible 500 references to structured server logs.
- Destructive dialogs trap and restore focus; profile tabs support arrow, Home, and End keys.

## Maintainer

[Rishabh Mittal](https://github.com/rishrm)

## License

Released under the [MIT License](LICENSE).
