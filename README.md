# LabSlot

Laboratory and equipment reservation system. It currently supports registration, login, JWT access control, resource management and bookings.

| Part     | Stack                                        |
|----------|----------------------------------------------|
| Frontend | React, TypeScript, Vite, Tailwind CSS        |
| Backend  | Java 21, Spring Boot 4.2, Maven, Flyway      |
| Database | PostgreSQL 18 (Docker Compose)               |

## Prerequisites

- JDK 21, with `JAVA_HOME` pointing to it
- Node.js 24 (the version used to set up the project)
- Docker with Docker Compose

Maven is not required; the backend includes the Maven Wrapper.

## Run

Start the database:

```sh
docker compose up -d --wait
```

The backend needs `JWT_SECRET`, a random value of at least 32 bytes, and does not start without it. To create one for the current shell:

```sh
export JWT_SECRET="$(openssl rand -base64 48)"
```

```powershell
$b = New-Object byte[] 48; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); $env:JWT_SECRET = [Convert]::ToBase64String($b)
```

Start the backend on http://localhost:8080 (on Windows use `.\mvnw.cmd`):

```sh
cd backend
./mvnw spring-boot:run
```

Start the frontend on http://localhost:5173:

```sh
cd frontend
npm install
npm run dev
```

The frontend dev server forwards `/api` requests to port 8080.

## Check

```sh
curl http://localhost:8080/api/health
# {"status":"UP","application":"LabSlot"}
```

The health endpoint reports that the application is running. It does not check the database.

```sh
cd backend && ./mvnw verify        # needs the database running
cd frontend && npm run build && npm run lint
```

## Register a user

`POST /api/auth/register`

```json
{"fullName": "Ada Lovelace", "email": "ada@example.com", "password": "secret123", "role": "STUDENT"}
```

- `role` is `STUDENT` or `LECTURER`. `ADMIN` cannot be self-registered.
- `password` needs 8 to 72 characters (at most 72 bytes), with a letter and a digit.
- Responses: 201 with the user, 400 for invalid input, 409 if the email is already registered.

The backend tests use the configured database and roll back their data.

## Log in

`POST /api/auth/login`

```json
{"email": "ada@example.com", "password": "secret123"}
```

A successful login returns 200:

```json
{"accessToken": "<token>", "tokenType": "Bearer", "expiresIn": 3600,
 "user": {"id": 1, "fullName": "Ada Lovelace", "email": "ada@example.com", "role": "STUDENT", "createdAt": "..."}}
```

An unknown email and a wrong password both return the same 401. Invalid input returns 400.

After 5 attempts in 15 minutes without a success, for one email from one client address, further attempts return 429 with a `Retry-After` header. A successful login resets the count.

## Current user

`GET /api/auth/me` returns the signed-in user (`id`, `fullName`, `email`, `role`, `createdAt`). Without a valid token it returns 401.

## Web app

With the backend and frontend running, open http://localhost:5173. Register as a student or lecturer, or sign in.

There is no way to register an administrator. Register an ordinary account, then promote it:

```sh
docker compose exec postgres psql -U labslot -d labslot -c "UPDATE users SET role = 'ADMIN' WHERE email = 'you@example.edu';"
```

The app keeps the access token in `sessionStorage`, so it lasts until the tab closes or the token expires (60 minutes), and then asks you to sign in again. There is no refresh token and no logout endpoint: signing out discards the token in the browser.

The frontend calls relative `/api` URLs and the backend sends no CORS headers. In production, serve both from one origin, with a reverse proxy sending `/api` to the backend.

## Availability

`GET /api/availability?from=2027-03-01T00:00:00Z&to=2027-03-02T00:00:00Z&resourceId=<uuid>` returns the `APPROVED` intervals that overlap the range, for any signed-in user:

```json
[{"resourceId": "3f0c8b1e-6a4d-4c55-9a57-0f4f1f4c2b7a", "startTime": "2027-03-01T09:00:00Z", "endTime": "2027-03-01T11:00:00Z"}]
```

It says nothing about who booked or why. `from` and `to` are required and at most 31 days apart. Without `resourceId` it covers every resource. Only an `ADMIN` sees inactive resources; for others an inactive `resourceId` is a 404.

## Resources

A resource is a lab or a piece of equipment. Admins create and edit resources and switch them between `ACTIVE` and `INACTIVE`. There is no delete. All endpoints need a token.

| Endpoint                                 | Access             | Result                               |
|------------------------------------------|--------------------|--------------------------------------|
| `GET /api/resources`                     | any signed-in user | `ACTIVE` resources                   |
| `GET /api/resources/{id}`                | any signed-in user | one `ACTIVE` resource, otherwise 404 |
| `POST /api/admin/resources`              | `ADMIN`            | 201 with the new `ACTIVE` resource   |
| `PUT /api/admin/resources/{id}`          | `ADMIN`            | replaces the details, not the status |
| `PATCH /api/admin/resources/{id}/status` | `ADMIN`            | activates or deactivates             |
| `GET /api/admin/resources`               | `ADMIN`            | resources of any status              |
| `GET /api/admin/resources/{id}`          | `ADMIN`            | one resource of any status           |

Errors: 400 invalid input, 401 missing or invalid token, 403 not an admin, 404 no such resource. Names need not be unique.

### Create or update

```json
{"name": "Physics lab", "description": "Optics benches", "type": "LAB",
 "location": "Block A, Room 2", "capacity": 30, "quantity": 1}
```

| Field         | Rule                             |
|---------------|----------------------------------|
| `name`        | required, at most 100 characters |
| `description` | optional, at most 1000           |
| `type`        | `LAB` or `EQUIPMENT`             |
| `location`    | required, at most 150            |
| `capacity`    | optional, whole number above 0   |
| `quantity`    | required, whole number above 0   |

`PUT` replaces every field, so an omitted optional field is cleared.

The response:

```json
{"id": "3f0c8b1e-6a4d-4c55-9a57-0f4f1f4c2b7a", "name": "Physics lab", "description": "Optics benches",
 "type": "LAB", "location": "Block A, Room 2", "capacity": 30, "quantity": 1, "status": "ACTIVE",
 "createdAt": "2026-01-15T09:30:00Z", "updatedAt": "2026-01-15T09:30:00Z"}
```

A validation failure:

```json
{"title": "Bad Request", "status": 400, "detail": "Invalid request content.",
 "instance": "/api/admin/resources", "errors": {"quantity": "must be greater than 0"}}
```

### Change status

`PATCH /api/admin/resources/{id}/status`

```json
{"status": "INACTIVE"}
```

### List, search and filter

`GET /api/resources?type=EQUIPMENT&location=Block%20A&keyword=scope&page=0&size=20&sort=name,asc`

- `type`: `LAB` or `EQUIPMENT`.
- `location`: the whole location, ignoring case.
- `keyword`: part of the name or description, ignoring case.
- `status`: `ACTIVE` or `INACTIVE`, admin list only.
- `page` starts at 0. `size` defaults to 20, at most 100.
- `sort`: `name` (default), `type`, `location`, `capacity`, `quantity`, `status`, `createdAt` or `updatedAt`, with optional `,asc` or `,desc`.

```json
{"content": [], "page": 0, "size": 20, "totalElements": 0, "totalPages": 0}
```

## Bookings

Students and lecturers request a time slot on an `ACTIVE` resource; an admin approves or rejects it. All endpoints need a token.

| Endpoint                                  | Access                | Result                        |
|-------------------------------------------|-----------------------|-------------------------------|
| `POST /api/bookings`                      | `STUDENT`, `LECTURER` | 201 with a `PENDING` booking  |
| `GET /api/bookings/my`                    | any signed-in user    | own booking history           |
| `GET /api/bookings/{id}`                  | the owner             | one booking                   |
| `PATCH /api/bookings/{id}/cancel`         | the owner             | `CANCELLED`                   |
| `GET /api/admin/bookings`                 | `ADMIN`               | all bookings                  |
| `GET /api/admin/bookings/{id}`            | `ADMIN`               | one booking                   |
| `PATCH /api/admin/bookings/{id}/approve`  | `ADMIN`               | `APPROVED`                    |
| `PATCH /api/admin/bookings/{id}/reject`   | `ADMIN`               | `REJECTED`                    |
| `PATCH /api/admin/bookings/{id}/complete` | `ADMIN`               | `COMPLETED`                   |

Errors: 400 invalid input, 401 missing or invalid token, 403 wrong role, 404 no such booking or no such active resource, 409 overlap or action not allowed. Another user's booking is reported as 404.

### Lifecycle

```
PENDING  -> APPROVED | REJECTED | CANCELLED
APPROVED -> CANCELLED | COMPLETED
```

`REJECTED`, `CANCELLED` and `COMPLETED` are final.

- Create: the start time is in the future, the end is after the start, and the slot does not overlap an `APPROVED` booking.
- Approve: only before the start time, with the resource still `ACTIVE` and the slot still free.
- Reject: needs a reason.
- Cancel: a `PENDING` booking at any time, an `APPROVED` one only before it starts.
- Complete: only an `APPROVED` booking whose end time has passed. Completion is manual.

### Requests and responses

`POST /api/bookings`. The owner is always the token's user.

```json
{"resourceId": "3f0c8b1e-6a4d-4c55-9a57-0f4f1f4c2b7a", "startTime": "2027-03-01T09:00:00Z",
 "endTime": "2027-03-01T11:00:00Z", "purpose": "Titration practice"}
```

`purpose` needs 5 to 500 characters. Times are ISO-8601 with `Z` or an offset; responses use UTC.

```json
{"id": "9b2d6c1a-0e43-4f0e-9a3b-6d1c2f7e8a90", "reference": "BK-000001",
 "resourceId": "3f0c8b1e-6a4d-4c55-9a57-0f4f1f4c2b7a", "resourceName": "Physics lab",
 "userId": 1, "userName": "Ada Lovelace", "startTime": "2027-03-01T09:00:00Z",
 "endTime": "2027-03-01T11:00:00Z", "purpose": "Titration practice", "status": "PENDING",
 "reviewedBy": null, "reviewedAt": null, "rejectionReason": null,
 "createdAt": "2027-01-15T09:30:00Z", "updatedAt": "2027-01-15T09:30:00Z"}
```

`PATCH /api/admin/bookings/{id}/reject` takes a reason of 5 to 500 characters. Approve, cancel and complete take no body.

```json
{"reason": "Lab closed for repairs"}
```

A conflict:

```json
{"title": "Conflict", "status": 409, "detail": "The resource is already booked for this time",
 "instance": "/api/bookings"}
```

### History and filtering

`GET /api/admin/bookings?status=APPROVED&resourceId=<uuid>&userId=1&from=2027-03-01T00:00:00Z&to=2027-04-01T00:00:00Z&page=0&size=20&sort=startTime,desc`

- `status`, `from`, `to`: both lists. `resourceId`, `userId`: admin list only.
- `from` and `to` select bookings that overlap that range. Write an offset's `+` as `%2B`.
- `sort`: `startTime` (default, newest first), `endTime`, `createdAt`, `updatedAt`, `status` or `reference`.
- `size` defaults to 20, at most 100.

The response has `content`, `page`, `size`, `totalElements` and `totalPages`.

### Conflict prevention

Two `APPROVED` bookings for one resource never overlap. A booking occupies `[startTime, endTime)`, so one may start when another ends. `PENDING` bookings may overlap each other.

Every booking change runs in a `READ COMMITTED` transaction that first locks the resource row (`SELECT ... FOR NO KEY UPDATE`) and only then reads bookings. Changes for one resource therefore run one at a time, and each sees what the previous one committed. Other resources are not blocked.

The guarantee lives in the application: there is no database exclusion constraint, so SQL written directly against the table can bypass it. A resource is booked as a whole, whatever its `quantity` or `capacity`.

## Tests

With the database running:

```sh
cd backend
./mvnw test                                   # all unit and integration tests
./mvnw test -Dtest=BookingConcurrencyTests    # concurrency tests only
```

The concurrency tests commit real rows to the configured database and delete them afterwards. To use a separate database, create it and set `DB_NAME`.

### End-to-end tests

Playwright drives the built frontend against a real backend. It needs JDK 21 in `JAVA_HOME`, the database container running, and ports 8081 and 4174 free.

```sh
cd frontend
npm install
npx playwright install chromium   # once
npm run test:e2e
```

Each run drops and recreates the `labslot_e2e` database. Your development data is not touched. After a failure, `npx playwright show-report` opens the report with traces.

## Access control

| Endpoint                  | Access              |
|---------------------------|---------------------|
| `GET /api/health`         | public              |
| `POST /api/auth/register` | public              |
| `POST /api/auth/login`    | public              |
| `/api/admin/**`           | `ADMIN`             |
| everything else           | any signed-in user  |

Send the token as `Authorization: Bearer <token>`. Tokens last 60 minutes. The user's role is read from the database on each request.

## Production with Docker

`compose.prod.yaml` builds and runs the whole application: PostgreSQL, the backend, and nginx serving the frontend and forwarding `/api`. It uses its own database volume, separate from development.

```sh
cp .env.example .env.prod      # then fill in DB_PASSWORD and JWT_SECRET
docker compose --env-file .env.prod -f compose.prod.yaml up -d --build --wait
```

Open http://localhost:8088. Only that port is published, and only on this machine.

To promote a registered user to administrator:

```sh
docker compose --env-file .env.prod -f compose.prod.yaml exec postgres psql -U labslot -d labslot -c "UPDATE users SET role = 'ADMIN' WHERE email = 'you@example.edu';"
```

Stop it with `docker compose --env-file .env.prod -f compose.prod.yaml down`. Adding `-v` also deletes the data. The image build does not run tests, so run them first. There are no automated backups.

## Security

- Passwords are stored as BCrypt hashes. Login attempts are throttled (see Log in).
- Tokens are HS256, checked for signature, issuer and expiry with no clock skew. The role comes from the database, not the token.
- API responses carry `Content-Security-Policy: default-src 'none'; frame-ancestors 'none'`, `Referrer-Policy: no-referrer` and Spring Security's default headers.
- The production build of the frontend sets a Content Security Policy in a `<meta>` tag, and nginx in the Docker setup sends it as a header with `frame-ancestors 'none'`. The dev server does neither.
- No CORS origins are allowed.

Before deploying:

- Serve over HTTPS. The Docker setup speaks plain HTTP, so put a TLS proxy in front of it, with HSTS.
- Set `JWT_SECRET` and a strong `DB_PASSWORD`. The default password is for local development only.

Known limits:

- A token cannot be revoked before it expires.
- Registration answers 409 for an email that exists, and is not rate limited.
- Login throttling is held in memory by each backend process. The Docker setup passes the client address through nginx. Behind a further proxy, such as a TLS proxy, every client has that proxy's address, so it effectively limits per email, and someone can lock another person out for 15 minutes.
- There is no limit on pending bookings per user.

## Configuration

The defaults are for local development only.

| Variable      | Default     | Used by            |
|---------------|-------------|--------------------|
| `JWT_SECRET`  | none        | backend            |
| `DB_HOST`     | `localhost` | backend            |
| `DB_PORT`     | `5435`      | backend, Compose   |
| `DB_NAME`     | `labslot`   | backend, Compose   |
| `DB_USERNAME` | `labslot`   | backend, Compose   |
| `DB_PASSWORD` | `labslot`   | backend, Compose   |

`compose.prod.yaml` has no default for `JWT_SECRET` or `DB_PASSWORD` and refuses to start without them. It also reads `WEB_PORT` (default 8088).

Compose reads a `.env` file in the project root, but the backend does not. If you override a value, set it as an environment variable in your shell so that both see it.

PostgreSQL applies the database name and credentials only when it first creates its data volume.

## Layout

```
backend/src/main/java/com/labslot/
  config/   application-wide Spring configuration
  common/   code shared by features (API error handling)
  user/     User entity, roles and repository
  auth/     registration and login
  security/ JWT creation, validation and request filter
  resource/ labs and equipment
  booking/  booking requests, review and conflict prevention
  health/   GET /api/health
frontend/src/
```

Add each new feature as its own package under `com.labslot`. Database migrations go in `backend/src/main/resources/db/migration`, named like `V1__description.sql`.
