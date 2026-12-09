# Build Bruh UI

[![Build](https://github.com/esistegalaber/build-bruh-ui/actions/workflows/build.yml/badge.svg?branch=main)](https://github.com/esistegalaber/build-bruh-ui/actions/workflows/build.yml)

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

- **GitHub Actions** (`.github/workflows/build.yml`) runs on pushes to `main`, on pull requests and when started by hand (`gh workflow run build.yml -R esistegalaber/build-bruh-ui`). The unit tests (with coverage), the production build and the security checks run as parallel jobs. The `docker` job runs only for a release tag `vX.Y.Z` and for a run started by hand on `main`: after the unit tests and the build, it builds the image, scans it with Trivy, smoke-tests it against a stub API and then publishes it to GHCR (see Docker). Pushes and PRs build no image. `ghcr-cleanup.yml` prunes old images weekly and by hand.

### Security checks

Every run (push, PR, tag and hand-started) runs three checks in the `security` job:

| Check | What | Fails the run on |
|---|---|---|
| Semgrep CE | the code in `src/` and `docker/` (free rules `p/default` and `p/typescript`), without the specs, `src/testing/` and the generated `src/app/core/api/` | a finding of severity ERROR |
| gitleaks | the commits of the run: a push's `before..after`, a PR's base to head, `origin/main` on a new branch; the checkout on tag and hand-started runs | any secret |
| Trivy `fs` | the production npm dependencies in `package-lock.json` (devDependencies are skipped) | a HIGH or CRITICAL finding that has a fix |

The `docker` job's Trivy scan (release tags and hand-started runs on `main`) covers the image's OS packages. Dependabot proposes updates for GitHub Actions, npm dependencies and the Docker base images. The coverage gate is in the `unit` job (see Coverage gate).

A false positive is suppressed only through the tool's ignore file in the repo root (`.semgrepignore`, `.gitleaksignore`, `.trivyignore`), and every entry carries a comment that says why. Run a check locally with its Docker image, for example `docker run --rm -v "$PWD:/repo" ghcr.io/gitleaks/gitleaks:v8.30.1 git /repo`.

### Coverage gate

`npm test -- --watch=false --coverage` writes the lcov report to `coverage/build-bruh-ui/lcov.info`. On every push and PR, the `unit` job then runs [diff-cover](https://github.com/Bachmann1234/diff_cover) on it and fails when **less than 80% of the changed lines** are covered. Only files in the report count: the specs and everything else in `coverageExclude` (`angular.json`, including the generated `src/app/core/api/`) don't, and a change without such lines passes. The changed lines are those of the range the run covers: a push's `before..after`, `origin/main` on a new branch or when `before` is all zeros (or unknown), a PR's base to head. Tag and hand-started runs skip the gate. The figure and each file's uncovered lines are on the run's summary page, pass or fail.

Run it locally after the tests, with your changes committed (it compares the commits against the ref):

```bash
pipx run --spec diff-cover==12.0.0 diff-cover coverage/build-bruh-ui/lcov.info \
  --compare-branch origin/main --fail-under 80
```

The version is pinned in `build.yml`; Dependabot doesn't update it, so bump it by hand (here too).

## Releases

Create a GitHub release with a new tag `vX.Y.Z` on a commit of `main`. CI tests, builds and checks that commit and
publishes the image as `X.Y.Z`, `X.Y` and `latest` (pre-releases such as `v1.0.0-rc1` don't get `latest`). The
version comes from the tag only: `package.json` stays at `1.0.0-SNAPSHOT` and is never bumped.

## License

build-bruh-ui is licensed under the [GNU Affero General Public License v3.0 only](LICENSE) (`AGPL-3.0-only`) from `v0.6.0` on. Releases up to `v0.5.0` stay under Apache 2.0.

- `api/build-bruh-api.yaml` and `api/build-bruh-user.yaml` are copies of contracts of [build-bruh-api](https://github.com/esistegalaber/build-bruh-api) and stay under Apache 2.0.
- The side nav shows "AGPL-3.0" and links to the source of build-bruh-ui and build-bruh-api. Whoever runs a modified version must point those links (`footerLinks` in `src/app/ui/nav/side.nav.ts`) to their own source.
