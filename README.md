# LabSlot

Laboratory and equipment reservation system. This is the project skeleton; it has no business features or authentication yet.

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

## Configuration

The defaults are for local development only.

| Variable      | Default     | Used by            |
|---------------|-------------|--------------------|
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
  common/   code shared by features
  health/   GET /api/health
frontend/src/
```

Add each new feature as its own package under `com.labslot`. Database migrations go in `backend/src/main/resources/db/migration`, named like `V1__description.sql`.
