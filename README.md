# LabSlot

Laboratory and equipment reservation system. It currently supports registration, login, JWT access control and resource management.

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

## Current user

`GET /api/auth/me` returns the signed-in user (`id`, `fullName`, `email`, `role`, `createdAt`). Without a valid token it returns 401.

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

## Access control

| Endpoint                  | Access              |
|---------------------------|---------------------|
| `GET /api/health`         | public              |
| `POST /api/auth/register` | public              |
| `POST /api/auth/login`    | public              |
| `/api/admin/**`           | `ADMIN`             |
| everything else           | any signed-in user  |

Send the token as `Authorization: Bearer <token>`. Tokens last 60 minutes. The user's role is read from the database on each request.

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
  health/   GET /api/health
frontend/src/
```

Add each new feature as its own package under `com.labslot`. Database migrations go in `backend/src/main/resources/db/migration`, named like `V1__description.sql`.
