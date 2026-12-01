# Sprint Three: administration, listing edits, and reports

## Delivered

### System administration and permissions

- Added the `system_administrator` account role and `can_post` / `can_claim` permission flags to the PostgreSQL schema.
- Added an existing-database migration at [`backend/migrations/002_system_administrator_permissions.sql`](./backend/migrations/002_system_administrator_permissions.sql), with account provisioning instructions in [`SCHEMA_CHANGES.md`](./SCHEMA_CHANGES.md).
- Added administrator-only APIs to list and retrieve users and update roles and permissions. Role checks read the current database state; users cannot change their own administrator role or demote the last system administrator.
- Added the System Administration Console at `/admin`, including user selection, an Edit Permissions flow, role selection, and posting/claiming controls.
- Added an administrator-only reports view at `/admin/reports`. It requires a report type, summarizes active listings by type, status, and location, displays the result, and exports it as CSV. The API also rejects missing or unsupported report types.

### Community listing edits and access handling

- Added owner-scoped edits for active listings through `PATCH /api/items/:id`. Community members can edit their own listing details but cannot change listing status; security staff retain their existing ability to edit any active listing.
- Added the listing detail/edit flow under My Activity (`/submissions/:itemId`) with an Edit Listing action.
- Enforced `can_post` for creating and editing listings and `can_claim` for submitting claims. The frontend hides unavailable navigation actions and explains disabled capabilities.
- Added a dedicated 401 Unauthorized page. System administrators and other signed-in non-community users who navigate to My Activity are redirected there. Unknown administrator user IDs display a 404 not-found state.
- Public registration still creates community accounts only. To establish the first system administrator, register an account and promote it using the SQL in [`SCHEMA_CHANGES.md`](./SCHEMA_CHANGES.md).

### UI refresh and documentation

- Updated the global typography, colors, focus treatment, controls, navigation, home page, browse cards, forms, and administration screens with a responsive blue-and-white design that preserves WayBack's existing visual character.
- Updated [`WAYBACK_INTEGRATION.md`](./WAYBACK_INTEGRATION.md) with the added API contracts, authorization rules, and setup steps.

## Database rollout

- For a new database, create the tables from [`backend/schema.sql`](./backend/schema.sql).
- For an existing database, apply [`backend/migrations/002_system_administrator_permissions.sql`](./backend/migrations/002_system_administrator_permissions.sql) before starting the updated backend.
- Provision a system administrator using the account-promotion SQL in [`SCHEMA_CHANGES.md`](./SCHEMA_CHANGES.md), then sign in again to refresh the session's role and permissions.

## Verification

- `npm.cmd run build` in `frontend`: passed.
- `npm.cmd run lint` in `frontend`: passed.
- `node --check` across backend JavaScript files: passed.
- `git diff --check`: passed.
- Vite development server returned HTTP 200 for `/`.
- Runtime probes for `/api/admin/users`, `/api/admin/reports`, and `/api/items/mine` returned the expected 401 without authentication.
- Browser-driven smoke testing could not run because the machine does not have the Playwright Chromium executable installed. The PostgreSQL-backed API flows were not exercised against a live database in this check.

# Sprint Three follow-up: automatic matching and claim uploads

## Implemented user stories

### Security staff automatic matching

- Added staff-only `POST /api/items/:id/match` automatic matching.
- Added scoring for matching category, color, brand, exact location, event date, and shared title/description words.
- Matches require a score of at least 30 and are persisted in `item_matches`.
- Running matching again updates a match score and restores a dismissed match to suggested.
- Both lost and found poster accounts receive persisted notifications.
- Added staff match review data at `GET /api/items/matches/staff`.
- Added community match data at `GET /api/items/matches/mine`.
- The Staff Dashboard now shows match suggestions and a "Run automatic match" action for each open, active listing.

### Community ownership proof

- Replaced the claim evidence requirement's link-only submission path with support for both actual file uploads and optional HTTPS cloud links.
- Claim uploads accept JPEG, PNG, WebP, and PDF files, with a 5 MB limit per file and five-file maximum.
- The backend validates MIME type and upload limits and stores uploaded evidence under `backend/uploads`.
- Uploaded files are served by the API under `/uploads` and remain links in claim evidence records.
- The claim form now clearly separates uploaded proof from optional cloud evidence.
- Staff and My Claims views can open uploaded evidence and existing cloud links.

### Notifications

- Added `GET /api/notifications/mine` for community users.
- Added `PATCH /api/notifications/:id/read` to mark a notification read.
- Added a Notifications page and header link for community accounts.

## Database changes

- Added `item_matches` and `notifications` tables to `backend/schema.sql`.
- Added `backend/migrations/003_item_matches_notifications.sql` for existing databases.
- Added the matching, notifications, and user indexes required by the new API routes.
- Added `backend/uploads/*` to the backend `.gitignore`.

## Files changed

- `backend/routes/items.js`: automatic matching and notification APIs.
- `backend/routes/claims.js`: multipart evidence upload support and validation.
- `backend/server.js`: static upload serving and Multer error responses.
- `backend/schema.sql`: match and notification tables.
- `backend/migrations/003_item_matches_notifications.sql`: existing-database migration.
- `frontend/src/api.js`: matching, notification, and multipart claim API functions.
- `frontend/src/Pages/StaffDashboard.jsx` and its CSS: matching action and match suggestions.
- `frontend/src/Pages/Request.jsx` and its CSS: file upload and link evidence form.
- `frontend/src/Pages/Notifications.jsx` and its CSS: user notification view.
- `frontend/src/Pages/Header.jsx` and `frontend/src/App.jsx`: notifications navigation and route.
- `frontend/src/Pages/MyClaims.jsx` and `frontend/src/Pages/StaffDashboard.jsx`: uploaded evidence URLs.
- `SCHEMA_CHANGES.md`, `WAYBACK_INTEGRATION.md`: migration and API documentation.

## Verification performed

- Frontend production build: passed.
- Frontend ESLint: passed.
- Backend JavaScript syntax checks: passed for all non-dependency JavaScript files.
- `git diff --check`: passed.
- `multer` was installed in `backend/package.json` and `backend/package-lock.json`.

## Not exercised in this environment

- No live PostgreSQL database was available for applying migration 003 or end-to-end matching and claim transactions.
- Browser/Playwright screenshots and live file uploads were not exercised because this environment did not provide a running database and browser setup.

# Sprint Three follow-up: CI and containerization

## Step 6: GitHub Actions CI

- Added `.github/workflows/ci.yml`, triggered on pushes and pull requests.
- The workflow checks out the project, sets up Node.js 22, and installs frontend/backend dependencies using their lockfiles.
- CI runs the backend notification-route smoke test, frontend ESLint, and frontend production build.
- CI also builds both container images to catch Dockerfile and packaging regressions.
- The backend test confirms the mounted `/api/notifications/mine` endpoint requires authentication and responds with the expected `401` JSON response.

## Step 7: Docker containerization

- Added a production backend image using Node.js 22 Alpine, installing only production dependencies and running as the unprivileged `node` user.
- Added a multistage frontend image that compiles the Vite app and serves the static build with Nginx.
- Nginx proxies `/api/` and `/uploads/` to the backend and falls back to `index.html` for SPA routes.
- Added `docker-compose.yml` with PostgreSQL, backend, and frontend services; PostgreSQL health-check gating; persistent database and uploaded-evidence volumes; and initialization from `backend/schema.sql`.
- Added `.dockerignore` files for the backend and frontend and `.env.docker.example` for local Compose configuration.

### Run the containerized app

1. Copy `.env.docker.example` to `.env` in the repository root.
2. Replace the sample `DB_PASSWORD` and `JWT_SECRET` values with local secrets.
3. Run `docker compose up --build`.
4. Open `http://localhost:5173`; the API health endpoint is at `http://localhost:3000/api/health`.
5. Stop the services with `docker compose down`. The named database and upload volumes remain available.

The database container runs `backend/schema.sql` only when its data volume is initialized for the first time. Existing databases must use the documented SQL migrations. Do not commit the root `.env` file.

### AI-assisted design and implementation evaluation

- Prompt used: "Set up GitHub Actions CI and Docker containerization for this repository. It has separate Vite React and Express/PostgreSQL projects; run tests, lint, build, and make the app runnable with Docker."
- Suggested direction: install Node dependencies in CI, build the frontend, and use containers for the web app and API.
- Review: a single frontend container would not provide the PostgreSQL service, uploaded claim evidence needs persistent storage, and the SPA needs history fallback and a way to reach the API from inside the container.
- Team changes: used a three-service Compose stack; added persistent database and upload volumes; made Nginx proxy the API and evidence paths; and retained a standalone `VITE_API_URL` build argument.
- Final validation: the workflow runs frontend lint/build, a backend route smoke test, and both Docker builds. The backend test was added because the prior package test command was a placeholder that always failed.

### Verification and evidence status

- Local GitHub Actions execution cannot create a GitHub run or screenshot; the workflow result and screenshot still need to be captured from the repository's Actions tab after push.
- `docker compose config --quiet` passed with temporary validation environment variables.
- The Docker CLI and Compose plugin are installed, but the Docker Engine is not running (`dockerDesktopLinuxEngine` pipe unavailable), so image builds, application startup, and container screenshots could not be produced here.
- Local substitutes passed: backend notification smoke test, frontend lint, frontend production build, backend syntax check, and `git diff --check`.
