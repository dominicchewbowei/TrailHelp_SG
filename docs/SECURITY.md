# TrailHelp SG — Security and CORS

> For architecture and project context, see [ARCHITECTURE.md](ARCHITECTURE.md).

## Design decisions and security

- **Architecture option A:** separated front end / API origins → CORS with an
  origin allowlist (`http://localhost:5000`, `http://127.0.0.1:5000`;
  GitHub Pages origin to be added at deploy time).
- **Least-privilege DB role `api_user`** (DML only, no superuser); default
  privileges cover future tables.
- **Secrets only in `.env`** (gitignored); `DATABASE_URL` for Neon.
- **Parameterised queries only**; generic error messages to clients, details
  logged server-side; helmet security headers.
- **Data pipeline:** blank trail names excluded and logged; fragments and
  disconnected trails flagged in `review.csv` (cleanup deferred to later).

## Token storage options

| Option | Advantages | Disadvantages |
|---|---|---|
| **A. JWT in `Authorization` header** — in memory or `sessionStorage` | Fits the separate GitHub Pages and Vercel origins; avoids cookie/CSRF complexity. | In-memory storage is lost on refresh; `sessionStorage` persists but is readable by XSS. Requires strict CSP and safe DOM handling. Authorization headers trigger CORS preflight. |
| **B. `httpOnly`, `Secure`, `SameSite=None` cookie** | JavaScript cannot read the token; supports persistent login. | Cross-site cookie behavior needs browser testing, and CSRF protection is required. |
| **C. Same-origin Express front end and API** | Simplest same-origin cookie setup. | Conflicts with the GitHub Pages front-end deliverable unless the UI is also hosted or mirrored on Express. |

**Confirmed decision:** Option A with an **in-memory JWT** for the current
separate-origin architecture. The token will be sent in the `Authorization`
header; refreshing logs the user out. Use strict CSP and safe DOM handling.
If persistent login is required later, reconsider Option B with CSRF protection
and browser testing.

## Session expiry and logout

`scheduleAuthExpiry()` in `public/onboarding.js` reads the JWT payload's `exp`
claim and schedules a browser timer for the token's expiry time. JWT `exp`
values are seconds since the Unix epoch; the function converts them to
milliseconds for `Date.now()` and `setTimeout()`.

- After a successful login, the timer is scheduled while the token remains only
  in memory.
- Manual logout, a protected API `401`, or a new login clears the existing timer
  before authentication state is changed again.
- When the timer fires, `clearAuth()` clears the token and current user, hides
  the logout controls, clears the password field, and returns to A5 with a
  session-expired message.
- If the token cannot be decoded or has no numeric `exp`, the function leaves
  verification to the API. A protected request that returns `401` dispatches
  `auth:expired`, which performs the same cleanup.
- The timer is only a UI convenience, not a security boundary. Browsers can
  delay timers, so the API must continue to verify the token's signature and
  expiry on protected requests.

## CORS usage by scenario

CORS is configured on the **API** (`app.js`), not on the static files. What
matters is the origin of the page vs the origin of the API:

| Page served from | API served from | CORS needed? |
|---|---|---|
| `localhost:3000` (Express serving `public/`) | `localhost:3000` (same server) | No — same origin |
| `localhost:5000` (separate static server) | `localhost:3000` | Yes — allowlist `http://localhost:5000` |
| GitHub Pages | Vercel | Yes — allowlist `https://dominicchewbowei.github.io` |

The GitHub Pages origin is currently commented out in `app.js`; add it before
using that front end with the deployed API.

Notes:

- Loading HTML/CSS/JS via `<script>`/`<link>` tags doesn't need CORS; only
  `fetch()`/XHR calls to the API do.
- Simple requests send an `Origin` header and the API replies with
  `Access-Control-Allow-Origin`; non-simple requests (e.g. an `Authorization`
  header) first send an OPTIONS preflight.
- CORS is not authentication: non-browser clients (curl/Postman) are
  unaffected, and auth/CSRF protection are separate concerns.

## CORS pros and cons

### Pros

- **Supports separate hosting:** GitHub Pages can call the Vercel API, and a
  separate local static server can call the local API without changing the API.
- **Origin allowlist:** only the configured browser origins receive
  `Access-Control-Allow-Origin`; unrelated origins are not granted access by the
  browser.
- **Middleware handles preflights:** the `cors` package responds to OPTIONS
  requests, so the API does not need a separate preflight route.
- **Does not block tools:** curl, Postman, and server-to-server clients can
  still call the API without a browser CORS check.

### Cons

- **Configuration can be tricky:** the allowlist must match the exact scheme,
  host, and port (`localhost` vs `127.0.0.1`, HTTP vs HTTPS). A mismatch can
  make the browser fail even when Postman succeeds.
- **Preflight adds a request:** non-simple requests, such as those with an
  `Authorization` header, require an extra OPTIONS round trip.
- **It is not a complete security boundary:** CORS does not prevent curl,
  Postman, or server-to-server requests, and it does not replace authentication,
  authorization, CSRF protection, or input validation.
- **Misconfiguration can be risky:** using `*` or reflecting arbitrary origins
  would weaken the intended restriction, especially when credentials are
  involved. Keep the allowlist explicit and narrow.
