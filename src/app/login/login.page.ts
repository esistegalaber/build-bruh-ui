import {ChangeDetectionStrategy, Component, inject} from "@angular/core";
import {toSignal} from "@angular/core/rxjs-interop";
import {ActivatedRoute} from "@angular/router";
import {map} from "rxjs";
import {PageHeader} from "../ui/page-header";

/** Where the API starts the GitHub sign-in. A plain link (full-page navigation), never a routerLink: the redirect to GitHub must replace the app. */
const GITHUB_SIGN_IN = '/api/auth/oauth2/authorization/github'

/** The login page: GitHub starts the sign-in, GitLab is coming soon. The API sends people back here with `?error` when a sign-in failed or was cancelled; the UI sends them with `?expired` when a session ended. */
@Component({
  template: `
    <section class="flex flex-col gap-6 max-w-md">
      <bb-page-header heading="Sign in" description="Choose where your account lives."/>
      @if (expired()) {
        <div role="alert" class="alert alert-info">Your session has ended. Please sign in again.</div>
      }
      @if (failed()) {
        <div role="alert" class="alert alert-error">Sign-in didn't work. Please try again.</div>
      }
      <div class="flex flex-col gap-3">
        <a [href]="githubSignIn" class="btn btn-neutral btn-lg justify-center" data-testid="sign-in-github">GitHub</a>
        <button type="button" class="btn btn-lg justify-center" disabled data-testid="sign-in-gitlab">
          GitLab
          <span class="badge badge-ghost">Coming soon</span>
        </button>
      </div>
    </section>
  `,
  imports: [PageHeader],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class LoginPage {
  protected readonly githubSignIn = GITHUB_SIGN_IN
  private readonly route = inject(ActivatedRoute)

  /** `?error` is present (with or without a value) */
  protected readonly failed = toSignal(this.route.queryParamMap.pipe(map((params) => params.has('error'))), {initialValue: false})

  /** `?expired` is present: the API refused a request because the session had ended */
  protected readonly expired = toSignal(this.route.queryParamMap.pipe(map((params) => params.has('expired'))), {initialValue: false})
}
