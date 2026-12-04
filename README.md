# Build Bruh UI

[![Build](https://github.com/esistegalaber/build-bruh-ui/actions/workflows/build.yml/badge.svg?branch=main)](https://github.com/esistegalaber/build-bruh-ui/actions/workflows/build.yml) [![Quality Gate Status](https://sonarcloud.io/api/project_badges/measure?project=esistegalaber_build-bruh-ui&metric=alert_status)](https://sonarcloud.io/summary/overall?id=esistegalaber_build-bruh-ui) [![Coverage](https://sonarcloud.io/api/project_badges/measure?project=esistegalaber_build-bruh-ui&metric=coverage)](https://sonarcloud.io/summary/overall?id=esistegalaber_build-bruh-ui) [![Maintainability Rating](https://sonarcloud.io/api/project_badges/measure?project=esistegalaber_build-bruh-ui&metric=sqale_rating)](https://sonarcloud.io/summary/overall?id=esistegalaber_build-bruh-ui) [![Reliability Rating](https://sonarcloud.io/api/project_badges/measure?project=esistegalaber_build-bruh-ui&metric=reliability_rating)](https://sonarcloud.io/summary/overall?id=esistegalaber_build-bruh-ui) [![Security Rating](https://sonarcloud.io/api/project_badges/measure?project=esistegalaber_build-bruh-ui&metric=security_rating)](https://sonarcloud.io/summary/overall?id=esistegalaber_build-bruh-ui) [![Bugs](https://sonarcloud.io/api/project_badges/measure?project=esistegalaber_build-bruh-ui&metric=bugs)](https://sonarcloud.io/summary/overall?id=esistegalaber_build-bruh-ui) [![Vulnerabilities](https://sonarcloud.io/api/project_badges/measure?project=esistegalaber_build-bruh-ui&metric=vulnerabilities)](https://sonarcloud.io/summary/overall?id=esistegalaber_build-bruh-ui) [![Code Smells](https://sonarcloud.io/api/project_badges/measure?project=esistegalaber_build-bruh-ui&metric=code_smells)](https://sonarcloud.io/summary/overall?id=esistegalaber_build-bruh-ui) [![Technical Debt](https://sonarcloud.io/api/project_badges/measure?project=esistegalaber_build-bruh-ui&metric=sqale_index)](https://sonarcloud.io/summary/overall?id=esistegalaber_build-bruh-ui) [![Duplicated Lines (%)](https://sonarcloud.io/api/project_badges/measure?project=esistegalaber_build-bruh-ui&metric=duplicated_lines_density)](https://sonarcloud.io/summary/overall?id=esistegalaber_build-bruh-ui) [![Lines of Code](https://sonarcloud.io/api/project_badges/measure?project=esistegalaber_build-bruh-ui&metric=ncloc)](https://sonarcloud.io/summary/overall?id=esistegalaber_build-bruh-ui)

The web frontend for the [Build Bruh API](https://github.com/esistegalaber/build-bruh-api). It lets you browse builds and deployments, put builds together into build sets, and manage projects, branches and servers.

Built with Angular 22, NgRx 22, TypeScript 6, Tailwind CSS 4 and daisyUI 5.

## Requirements

- **Node 26** (the Angular 22 CLI also accepts ^22.22.3 and ^24.15; builds and tests are verified on 26). `.nvmrc` pins it, so `nvm use` picks it.
- **Docker**, to build the production image
- To use the app: the Build Bruh API on port 8080, with its GitHub OAuth app configured: every page except the login page needs a GitHub sign-in (see "Sign in with GitHub" in the API's README)

## Getting started

```bash
npm ci
npm start     # dev server on http://localhost:4200, proxies /api to http://localhost:8080
```

Every page except `/login` needs a signed-in user, so the API needs its GitHub OAuth app configured (see "Sign in with GitHub" in the [API's README](https://github.com/esistegalaber/build-bruh-api#readme)); without it you can't get past the login page.

`npm run start-iso` starts the dev server without the API proxy.

## Build

```bash
npm run build   # production build in dist/build-bruh-ui/browser
npm run watch   # development build in watch mode
```

## Tests

**Unit tests** (Vitest) cover the app's logic: reducers, selectors, effects, guards, pipes and services. They run in a few seconds without a browser or backend:

```bash
npm test                                  # watch mode
npm test -- --watch=false --coverage      # once, with a coverage report in coverage/
```

Run a subset with `npx ng test --watch=false --include='src/app/builds/**/*.spec.ts'`.

**End-to-end tests** live in [build-bruh-acceptance](https://github.com/esistegalaber/build-bruh-acceptance): Playwright drives this UI against the live API and database, the way a user would.

## API types

The API types are generated from two copies of contracts of [build-bruh-api](https://github.com/esistegalaber/build-bruh-api): the public API contract in `api/build-bruh-api.yaml`, and the user contract (who is signed in, for the UI only) in `api/build-bruh-user.yaml`:

```bash
npm run api:generate   # regenerate the types from the copies, without network access
npm run api:check      # fail if the generated types don't match the copies (runs in CI)
```

## Docker

Published images are on GHCR, public, no login needed:

```bash
docker pull ghcr.io/esistegalaber/build-bruh-ui:latest   # the newest release (also X.Y.Z and X.Y)
docker pull ghcr.io/esistegalaber/build-bruh-ui:main     # the commit of main last published by hand (also sha-<7>)
```

Images are published for a release tag `vX.Y.Z` and by a run started by hand on `main`
(`gh workflow run build.yml -R esistegalaber/build-bruh-ui`); pushes and PRs publish none. Only images whose CI
passed (unit tests, build, Trivy scan, smoke test) are published. The images are amd64 only.

To build it yourself: the image builds the app itself, so a clean checkout is enough; no `npm run build` first:

```bash
docker build -t build-bruh-ui .
docker run -d --read-only --tmpfs /tmp -p 4200:8080 -e BUILDZ_API=<api host> build-bruh-ui
```

- **`BUILDZ_API`** (default `api`) is the API's host name; nginx passes `/api/...` on to `http://${BUILDZ_API}:8080/api/...` and serves the app for every other route.
- **Starts without the API:** the host is looked up per request, so the UI starts even when the API isn't there yet. `/api/...` answers `502` until it is reachable, then works without a restart.
- **Kubernetes:** nginx ignores DNS search domains, so give the full name: `BUILDZ_API=api.<namespace>.svc.cluster.local`.
- **Runs as non-root** (user `101`) on port `8080`, and works with a read-only root filesystem when `/tmp` is writable (`--tmpfs /tmp`).
- **Headers:** a strict Content-Security-Policy (no inline scripts; inline styles are allowed for Angular's component styles), `nosniff`, `Referrer-Policy`, `X-Frame-Options` and `Permissions-Policy`. Text is gzipped; hashed files are cached for a year, `index.html` is always revalidated.

### Local image from your own build

For local development only: `local.Dockerfile` serves the app you built instead of building it from source, for your
machine's architecture, with the same nginx setup. `npm run docker:local` builds the app and then the image, tagged
`ghcr.io/esistegalaber/build-bruh-ui:local`; `local.Dockerfile.dockerignore` lets only `dist/` and `docker/` into its
build context (the normal `.dockerignore` leaves out `dist/`).

## CI

- **GitHub Actions** (`.github/workflows/build.yml`) runs on pushes to `main`, on pull requests and when started by hand (`gh workflow run build.yml -R esistegalaber/build-bruh-ui`). The unit tests (with coverage) and the production build run as parallel jobs. A third job runs a SonarCloud scan as soon as the unit tests are done, including their coverage (project `esistegalaber_build-bruh-ui`, configured in `sonar-project.properties`; needs the `SONAR_TOKEN` repository secret), but only while the repo is public. The `docker` job runs only for a release tag `vX.Y.Z` (without SonarCloud) and for a run started by hand on `main`: after the unit tests and the build, it builds the image, scans it with Trivy, smoke-tests it against a stub API and then publishes it to GHCR (see Docker). Pushes and PRs build no image. `ghcr-cleanup.yml` prunes old images weekly and by hand.

## Releases

Create a GitHub release with a new tag `vX.Y.Z` on a commit of `main`. CI tests, builds and checks that commit and
publishes the image as `X.Y.Z`, `X.Y` and `latest` (pre-releases such as `v1.0.0-rc1` don't get `latest`). The
version comes from the tag only: `package.json` stays at `1.0.0-SNAPSHOT` and is never bumped.

## License

build-bruh-ui is licensed under the [GNU Affero General Public License v3.0 only](LICENSE) (`AGPL-3.0-only`) from `v0.6.0` on. Releases up to `v0.5.0` stay under Apache 2.0.

- `api/build-bruh-api.yaml` and `api/build-bruh-user.yaml` are copies of contracts of [build-bruh-api](https://github.com/esistegalaber/build-bruh-api) and stay under Apache 2.0.
- The side nav shows "AGPL-3.0" and links to the source of build-bruh-ui and build-bruh-api. Whoever runs a modified version must point those links (`footerLinks` in `src/app/ui/nav/side.nav.ts`) to their own source.
