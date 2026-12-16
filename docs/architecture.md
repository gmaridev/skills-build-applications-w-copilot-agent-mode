# OctoFit Tracker architecture

OctoFit Tracker is a three-tier application for a school fitness program. The starter code includes API contracts and intentionally incomplete implementation points so you can use GitHub Copilot agent mode in a test-driven loop.

![Three-tier OctoFit architecture](../.github/images/octofit-architecture.svg)

## Tier boundaries

- **Presentation tier**: React 19, Vite, React Router, Bootstrap, and a shared API client in `octofit-tracker/frontend/src`.
- **Logic tier**: Express and TypeScript routes/services in `octofit-tracker/backend/src` expose `/api/*` behavior on port `8000`.
- **Data tier**: Mongoose models and seed data in `octofit-tracker/backend/src/models` and `src/scripts/seed.ts` persist to MongoDB on port `27017`.

## Ports and environment rules

- MongoDB: `27017`
- Express API: `8000`
- Vite frontend: `5173`
- The browser calls relative `/api` paths. Vite proxies them to `http://localhost:8000`, so the unauthenticated API port stays private in Codespaces. `VITE_API_BASE_URL` can override the base URL.

## API contract

| Capability | Method and path | Expected behavior |
| --- | --- | --- |
| Activity tracking | `GET /api/activities`, `POST /api/activities` | List and create valid activity records. POST accepts `userId`, `teamId`, `type`, and `minutes`; `userId` and `teamId` must be well-formed IDs for an existing user and team; otherwise respond with a deliberate 4xx (never a 500 from a cast error). A created activity stores the submitted `user`, `team`, `type`, and `minutes` plus computed `points` and `occurredAt`. |
| Teams | `GET /api/teams`, `POST /api/teams` | List and create teams with members. Created and listed teams keep the submitted `name` and `mascot`. Reject a team without a name with `400`. |
| Leaderboard | `GET /api/leaderboard` | Return teams ordered by the sum of their activity points, highest first. Each entry has `teamName`, `totalPoints`, and a 1-based `rank`. |
| Workout suggestions | `GET /api/workouts/suggestions/:userEmail` | Recommend workouts from recent activity patterns for the matching seeded user's email address. The first suggestion's `focus` matches that user's goal or recent activity, with a `reason` explaining why. An email with no matching user returns a deliberate 4xx (for example, `404`). |

## Implementation decisions

- Presentation tier decision: Keep route-level React components responsible for presenting each capability, with API requests centralized in the shared client. Each view will expose accessible loading, empty, success, and error states.
- Logic tier decision: Keep HTTP handling in Express routes and capability behavior in service functions. Validate request shape and ObjectId syntax before database lookups, and return deliberate 4xx responses for invalid or missing resources.
- Data tier decision: Use Mongoose schemas to validate users, teams, activities, and workouts, including references and defaults. Seed stable demo records with upserts and preserve unrelated data.
- Activity tracking approach: The service will validate the requested user and team, create an activity with the submitted values, and compute its points and occurrence time before returning it. Invalid IDs and unknown references must not produce cast-error 500 responses.
- Team management approach: Persist and list team names, mascots, and member references through the team service; reject a missing name with `400`.
- Leaderboard approach: Aggregate activity points by team, sort totals descending, and return each team name, total, and 1-based rank.
- Workout suggestions approach: Find the requested user by email and use the user's fitness goal and recent activity to select and explain relevant workout suggestions. Return a deliberate 4xx response when no user matches.

### Smallest safe implementation order

1. Implement and test Mongoose model constraints and idempotent demo seeding, preserving unrelated records and reconciling a seeded user's team membership.
2. Implement service behavior and API routes for activities and teams, including invalid-input and missing-reference responses.
3. Implement leaderboard aggregation and personalized workout suggestions, then run the backend contract suites.
4. Implement the shared frontend API behavior and capability views with accessible loading, empty, success, and error states; run the frontend contract suite.
5. Run both tier builds and the full test suites to verify the contracts together.

## Test plan

Baseline commands run before implementation:

- `npm test --prefix octofit-tracker/backend` — **red**: 8 failed, 1 passed across the API and data suites. The data suite's schema-validation cases fail for users, teams, activities, and workouts; its seed/idempotency case passes. All four API cases fail: invalid activity/team input currently returns `501`, leaderboard results are empty, and workout suggestions omit the required explanation.
- `npm test --prefix octofit-tracker/frontend` — **red**: all 15 presentation tests fail. The views do not render API data or request workout suggestions, and all four routes lack the required accessible loading, empty, and API-error states.

Implementation and final verification commands:

- `npm run test:data --prefix octofit-tracker/backend` — checks schema validation and safe, repeatable fixture seeding; failures indicate data-layer contract regressions.
- `npm run test:api --prefix octofit-tracker/backend` — checks API validation, persistence, leaderboard ordering, and workout recommendations; failures indicate route/service contract regressions.
- `npm test --prefix octofit-tracker/backend` — runs both backend contract suites together.
- `npm test --prefix octofit-tracker/frontend` — checks API-driven rendering and accessible UI states for each capability.
- `npm run build --prefix octofit-tracker/backend` — checks backend TypeScript types.
- `npm run build --prefix octofit-tracker/frontend` — checks frontend TypeScript types and the Vite production build.
