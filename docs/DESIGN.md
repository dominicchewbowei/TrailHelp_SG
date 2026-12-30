# TrailHelp SG — Project Design

> FED Assignment — Diploma in Full Stack Development. Deadline: Sat 16 Jan 2027.
> Status: local development (API + static UI working); production deployment planned
> (GitHub Pages + Vercel + Neon).

## Project overview

- **Concept:** Singapore hiking web app — find NParks trails (including closed ones),
  check weather and closures, get directions to the trailhead, record a hike with GPS,
  and earn a completion badge.
- **Persona:** beginner hikers in Singapore who don't know which trail suits them,
  whether it is open, or whether the weather is safe.
- **MVP scope:** interactive trail map, filters, trail detail, weather banner,
  directions to trailhead, hike log, completion badges. Accounts required (no guest
  mode). Three tracking modes: GPS, motion sensors (automatic fallback), simulation.

## Documentation index

| Document | Contents |
|---|---|
| [Architecture](ARCHITECTURE.md) | Architecture, technology stack, project structure, data model, and API endpoints |
| [Security and CORS](SECURITY.md) | Security decisions, CORS scenarios, and CORS pros and cons |
| [Tailwind CSS and build](CSS.md) | Build inputs/outputs, commands, and compiled CSS vs runtime CDN trade-offs |
| [Local setup and reproduction](SETUP.md) | Step-by-step local database, data, API, and UI setup |
| [Neon and Vercel testing](DEPLOY.md) | Neon + Vercel deployment/testing walkthrough |
| [data.gov.sg notes](data-gov-sg-nparks_2026-12-26_1933.md) | Dataset IDs, API endpoints, and download notes |
| [Wireframes](wireframes/) | v3.1 wireframe set |
| [Figma export](figma-export/) | Static HTML overview of the wireframes (reference only) |

## Roadmap / next steps

- Auth (register/login/JWT) + security checklist.
- Trail filters, weather + OneMap proxies.
- GPS tracking, sensor fallback, simulation, badges, reset.
- GitHub Pages + Neon production deploy; testing plan; README + pitch.
- Tailwind conversion and the local CSS build are complete; see [CSS.md](CSS.md).

## Known limitations (for README later)

- Sensor tracking is approximate and browser-dependent; GPS is inaccurate in forests.
- Closure data is manually curated; status may be outdated.
- Data cleanup (fragments / disconnected / blank CNR segments) deferred.
- Server-side hike verification is basic integrity checking, not tamper-proof.
