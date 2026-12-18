# Build Bruh UI

[![Check](https://github.com/esistegalaber/build-bruh-ui/actions/workflows/check.yml/badge.svg?branch=main)](https://github.com/esistegalaber/build-bruh-ui/actions/workflows/check.yml)
[![Quality Gate Status](https://sonarcloud.io/api/project_badges/measure?project=esistegalaber_build-bruh-ui&metric=alert_status)](https://sonarcloud.io/summary/new_code?id=esistegalaber_build-bruh-ui)
[![Coverage](https://sonarcloud.io/api/project_badges/measure?project=esistegalaber_build-bruh-ui&metric=coverage)](https://sonarcloud.io/summary/new_code?id=esistegalaber_build-bruh-ui)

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

The API types come from the package `@esistegalaber/build-bruh-contract` of [build-bruh-contract](https://github.com/esistegalaber/build-bruh-contract), a dev dependency pinned to an exact version in `package.json`: `/api` is the public API contract, `/user` the user contract (who is signed in, for the UI only). Nothing is generated here; `core/state/model.ts` imports the types. A new contract release is taken over by hand: change the pin and run `npm install`. Dependabot never proposes it.

The package is on GitHub Packages, which needs a token even to read. Once, add a personal access token (classic) with `read:packages` to `~/.npmrc`; the committed `.npmrc` already points the `@esistegalaber` scope at the registry:

```
//npm.pkg.github.com/:_authToken=<PAT with read:packages>
```

To try a contract that isn't released yet:

- **A local build:** run `./install-local.sh` in build-bruh-contract, then `npm install --no-save <the tarball it prints>`. `package.json` and the lockfile stay untouched; `npm ci` returns to the pin.
- **A release candidate:** pin `X.Y.Z-rc.N` in the PR and move to `X.Y.Z` before it is merged.

## Docker

Published images are on GHCR, public, no login needed:

```bash
docker pull ghcr.io/esistegalaber/build-bruh-ui:latest   # the newest release (also X.Y.Z and X.Y)
docker pull ghcr.io/esistegalaber/build-bruh-ui:main     # the last commit merged to main (also sha-<7>)
```

Images are published by `release.yml` for a release tag `vX.Y.Z` and for every push to `main`; a run started by hand
on `main` (`gh workflow run release.yml -R esistegalaber/build-bruh-ui`) re-publishes `main` and `sha-<7>`. PRs publish none. An image is built only
after every check of the run passed (API contract, unit tests, build, security scan) and its Trivy scan passed, and it
packs the `dist/` that run built. There is no smoke test of the image in CI. The images are amd64 only.

To build it yourself: the Dockerfile builds nothing, it packs `dist/build-bruh-ui/browser/` and `docker/`, so build
the app first:

```bash
npm run build
docker build -t build-bruh-ui .
docker run -d --read-only --tmpfs /tmp -p 4200:8080 -e BUILDZ_API=<api host> build-bruh-ui
```

- **`BUILDZ_API`** (default `api`) is the API's host name; nginx passes `/api/...` on to `http://${BUILDZ_API}:8080/api/...` and serves the app for every other route.
- **Starts without the API:** the host is looked up per request, so the UI starts even when the API isn't there yet. `/api/...` answers `502` until it is reachable, then works without a restart.
- **Kubernetes:** nginx ignores DNS search domains, so give the full name: `BUILDZ_API=api.<namespace>.svc.cluster.local`.
- **Runs as non-root** (user `101`) on port `8080`, and works with a read-only root filesystem when `/tmp` is writable (`--tmpfs /tmp`).
- **Headers:** a strict Content-Security-Policy (no inline scripts; inline styles are allowed for Angular's component styles), `nosniff`, `Referrer-Policy`, `X-Frame-Options` and `Permissions-Policy`. Text is gzipped; hashed files are cached for a year, `index.html` is always revalidated.

### Local image from your own build

`npm run docker:local` builds the app (`npm run build`) and then the image from the same Dockerfile, for your
machine's architecture, tagged `ghcr.io/esistegalaber/build-bruh-ui:local`. `.dockerignore` lets only `dist/` and
`docker/` into the build context.

## CI

CI is built from the shared stages of [build-bruh-workflows](https://github.com/esistegalaber/build-bruh-workflows) (its README lists each stage and its inputs), plus the Node build and the unit tests, the steps only this repo needs. Every stage only calls this repo's own commands, so each build, test and check also runs locally without that repo. The stages are pinned to a release by its full commit SHA (`# vX.Y.Z` names the version); Dependabot's `github-actions` updates bump the pin. The contract package comes from GitHub Packages: both `check.yml` jobs install it with the run's `GITHUB_TOKEN` (`packages: read`; `release.yml`'s `check` call grants it too), which works because the package grants build-bruh-ui read access (the package's "Manage Actions access"). Dependabot's `npm` run reads it through the `github-npm` registry with the Dependabot secret `PACKAGES_TOKEN` (a classic token with `read:packages`; same place as the other secret). Tool versions (Trivy, gitleaks, Semgrep, actionlint, zizmor, diff-cover) are set only there.

| Workflow | Runs on | What |
|---|---|---|
| `check.yml` | PRs (and called by `release.yml`) | `unit` (`Unit tests`): the unit tests with coverage, the Coverage gate, the Sonar stage; `build` (`Build`): the production build, the Dependency scan, uploads `dist/build-bruh-ui/browser/` as `app-dist`; `security`: the Security stage; `workflow-lint`: the Workflow lint stage |
| `release.yml` | `vX.Y.Z` tags, pushes to `main`, hand-started runs on `main` | `check.yml` (with the `SONAR_TOKEN` secret passed on), then the Image stage with `publish: true`, which packs the `dist/` that run built (see Docker), then the Register build stage, which registers the build in Build Bruh (Actions secret `BRUH_TOKEN`, a Team token `build-bruh-ui`; only warns when Build Bruh fails) |
| `ghcr-cleanup.yml` | weekly, by hand | the Image cleanup stage |

A new push to a PR cancels its running `check.yml`. Only `release.yml` holds `packages: write`. The workflows are linted by the Workflow lint stage (actionlint, zizmor; settings in `.github/zizmor.yml`).

### Security checks

Every PR and every push to `main` runs three checks (a push through `release.yml`, which calls `check.yml`). Semgrep and gitleaks run in the `security` job of `check.yml` (the Security stage); Trivy `fs` runs in its `build` job (the Dependency scan stage):

| Check | What | Fails the run on |
|---|---|---|
| Semgrep CE | the code in `src/` and `docker/` (free rules `p/default` and `p/typescript`), without the specs and `src/testing/` | a finding of severity ERROR |
| gitleaks | the commits of the run: a push's `before..after`, a PR's base to head, `origin/main` on a new branch; the checkout on tag and hand-started runs | any secret |
| Trivy `fs` | the production npm dependencies in `package-lock.json` (devDependencies are skipped) | a HIGH or CRITICAL finding that has a fix |

The Image stage's Trivy scan (`release.yml`: release tags, pushes to `main` and hand-started runs on `main`) covers the image's OS packages. Dependabot proposes updates for GitHub Actions, npm dependencies and the Docker base images. The coverage gate and the Sonar analysis are in the `unit` job (see Coverage gate and Sonar).

A false positive is suppressed only through the tool's ignore file in the repo root (`.semgrepignore`, `.gitleaksignore`, `.trivyignore`), and every entry carries a comment that says why. Run a check locally with its Docker image, for example `docker run --rm -v "$PWD:/repo" ghcr.io/gitleaks/gitleaks:v8.30.1 git /repo`.

### Coverage gate

`npm test -- --watch=false --coverage` writes the lcov report to `coverage/build-bruh-ui/lcov.info`. On every PR and every push to `main`, the `unit` job then runs the Coverage gate stage, [diff-cover](https://github.com/Bachmann1234/diff_cover) on it, and fails when **less than 80% of the changed lines** are covered. Only files in the report count: the specs and everything else in `coverageExclude` (`angular.json`) don't, and a change without such lines passes. The changed lines are those of the range the run covers: a push's `before..after`, `origin/main` on a new branch or when `before` is all zeros (or unknown), a PR's base to head. Tag and hand-started runs skip the gate. The figure and each file's uncovered lines are on the run's summary page, pass or fail.

Run it locally after the tests, with your changes committed (it compares the commits against the ref):

```bash
pipx run --spec diff-cover==12.0.0 diff-cover coverage/build-bruh-ui/lcov.info \
  --compare-branch origin/main --fail-under 80
```

The stage sets the diff-cover version, which Dependabot doesn't update; use the same version here (the stage's README names it).

### Sonar

The `unit` job ends its checks with the Sonar stage (`scanner: cli`, SonarSource's scan action): it sends the analysis, with the Vitest report `coverage/build-bruh-ui/lcov.info`, to the SonarCloud project [`esistegalaber_build-bruh-ui`](https://sonarcloud.io/project/overview?id=esistegalaber_build-bruh-ui). `sonar-project.properties` holds the settings (the specs and `src/testing/` are not analysed; the coverage exclusions repeat `coverageExclude` in `angular.json`, plus `src/main.ts` and `src/environments/`). It runs on pushes to `main` (in `release.yml`'s checks, which pass the token) and on PRs, and does nothing, without failing the job, on release tags (each tag would become a Sonar branch), without the Actions secret `SONAR_TOKEN` (Dependabot PRs get no secrets) and while the repo is private (SonarCloud's free plan covers public repos only). Sonar's quality gate is informational: it is not a required check, and the [Coverage gate](#coverage-gate) stays the check that blocks a merge, next to the [security checks](#security-checks). SonarCloud's Automatic Analysis must stay off, because it clashes with this analysis.

## Releases

Create a GitHub release with a new tag `vX.Y.Z` on a commit of `main`. `release.yml` tests, builds and checks that commit and
publishes the image as `X.Y.Z`, `X.Y` and `latest` (pre-releases such as `v1.0.0-rc1` don't get `latest`). The
version comes from the tag only: `package.json` stays at `1.0.0-SNAPSHOT` and is never bumped. Each release run (a tag, a push to `main` or a hand-started run on `main`) also registers its build in Build Bruh, with the image reference as `artifact`.

## License

build-bruh-ui is licensed under the [MIT License](LICENSE) from the release after `v0.9.2` on. Releases `v0.6.0` to `v0.9.2` stay under the GNU Affero General Public License v3.0 only (`AGPL-3.0-only`), and releases up to `v0.5.0` under Apache 2.0.
