# CLAUDE.md

Angular 22 single-page app: NgRx 22, TypeScript 6, Tailwind 4 + daisyUI 5, Vitest unit tests. Build, test and run: see `README.md`. No linter is configured.

Import models, root slices and pipes through `core/index.ts`.

## Gotchas

- **Zoneless.** Change detection runs only after template events, `async` pipe emissions, signal changes or `markForCheck()`. Keep state flowing through the store and the `async` pipe.
- **Store state is frozen in dev mode.** Never mutate what came from the store; reducers and selectors build new objects.
- **Feature state is registered lazily** in the feature's route `providers` (`provideState`, `provideEffects`), not in `main.ts`.
- **HTTP only in effects** (and data-loading guards), with relative `/api/v1/...` URLs; failures map to `AlertActions.backendErrorOccurred`.
- **API types are a package:** `@esistegalaber/build-bruh-contract` (`/api`, `/user`), a dev dependency pinned to an exact version and never bumped by Dependabot; `core/state/model.ts` builds the app's models from it. Installing needs a GitHub Packages token in `~/.npmrc` (README, "API types"). Nothing is generated or copied here.
- **Forms use Signal Forms**, not `ngModel` or Reactive Forms. Edit a draft (`storeDraft` in `ui/forms/store-draft.ts`, or a `linkedSignal`), keep the form model flat (array items from the store are frozen and make it throw), bind `<select>` to text fields only, and use schema rules (`min()`, `required()`) instead of attributes on `[formField]` elements.
- **`/api/v1` calls get `X-Build-Bruh-Team` from `teamInterceptor`** (and a 401 from them signs out and opens `/login?expired`), so never set the header in effects. Every page but `login` sits behind `signedInGuard`; the app-wide loads run on `sessionLoaded` (`SessionEffects`), not in `AppComponent`.
- **A switch of organisation clears the store:** `resetOnOrganisationSwitch` (a meta-reducer in `main.ts`) resets every slice on `organisationSwitched` except `session`, `nav` and `alert`, so a new slice needs no code for it. `SessionEffects` then goes to `/home` and reloads the app-wide data; the home page reloads its own.
- **The alert clears on `NavigationStart`** (`AlertEffects`), so a page's own alerts must be raised during or after its navigation (a guard or a load is fine), never before it.
- **Links to `/api/auth/...` are plain `href`s**, never `routerLink`: the sign-in redirect must be a full-page navigation, or the router handles the URL inside the app.
- **Buttons inside a `<form>` need an explicit `type`**, or they submit the form as well.
- **`@for` tracks by a stable key** (`track build.id`), never by the object.
- Standalone components, inline templates, `@if`/`@for`, `inject()` in field initializers declared above the fields that use them.
- Reuse `bb-page-header`, `bb-empty-state` and `bb-loading` instead of repeating their markup.
- **daisyUI 5 first:** build with a daisyUI component (`btn`, `menu`, `dropdown`, `card`, `modal`, …) wherever one fits, instead of hand-made Tailwind markup; adapt existing markup when a change touches it. Use `btn-neutral` for dark buttons; `form-control`/`label-text` no longer exist; give borders a theme color (`border-base-content/20`). Themes in `styles.css` must match `THEMES` in `core/theme.service.ts`. Never color-code projects: color marks state only.
- **CSP:** no inline scripts, no `eval`, no external origins without updating `docker/snippets/security-headers.conf`.
- **Tests:** configuring `TestBed` twice in one test fails, so use `it.each` for variations. Hand forms `deepFreeze`d inputs. Test timestamps need the `Z`. Prefer role, label or text over `data-testid`, and keep existing `data-testid`s: the end-to-end tests use them too.
- **Coverage:** CI's `unit` job fails when under 80% of the changed lines are covered (the shared Coverage gate stage, diff-cover on the lcov report; README, "Coverage gate"). A new file that isn't app code goes into `coverageExclude` in `angular.json`, or it counts as uncovered.
- **Suppress a false positive only in the tool's ignore file** (`.semgrepignore`, `.gitleaksignore`, `.trivyignore`), each entry with a comment that says why. CI's `security` job (a shared stage) runs Semgrep and gitleaks, the `build` job Trivy `fs` (README, "Security checks").
- **CI is the shared stages of build-bruh-workflows,** pinned by commit SHA in `check.yml` (PRs, called by `release.yml`), `release.yml` (tags, pushes to `main`, by hand: the image) and `ghcr-cleanup.yml`; the `unit` job also runs the Sonar stage (SonarCloud, `sonar-project.properties`; informational, not a required check, a no-op on tags, without `SONAR_TOKEN` (Dependabot PRs; `release.yml` passes it to the checks on `main`) and while the repo is private); `release.yml` also registers the build in Build Bruh (the Register build stage, secret `BRUH_TOKEN`), and that job never fails the release; no tool version is set here, and the only local CI steps are the Node build and the unit tests (README, "CI"). A stage's change reaches this repo by bumping the pin. The workflows are linted by the Workflow lint stage (actionlint, zizmor; settings in `.github/zizmor.yml`).
- **One Dockerfile, and it builds nothing:** it packs `dist/build-bruh-ui/browser/` (the `dist/` CI's run tested). Build the app first; `npm run docker:local` does both and tags `:local`. There is no `local.Dockerfile`.
