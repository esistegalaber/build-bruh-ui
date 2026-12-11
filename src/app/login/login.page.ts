import {ChangeDetectionStrategy, Component, inject} from "@angular/core";
import {toSignal} from "@angular/core/rxjs-interop";
import {ActivatedRoute} from "@angular/router";
import {map} from "rxjs";
import {PageHeader} from "../ui/page-header";

/** Where the API starts the GitHub sign-in. A plain link (full-page navigation), never a routerLink: the redirect to GitHub must replace the app. */
const GITHUB_SIGN_IN = '/api/auth/oauth2/authorization/github'

/** Where the API starts the GitLab.com sign-in. A plain link, like the GitHub one. */
const GITLAB_SIGN_IN = '/api/auth/oauth2/authorization/gitlab'

/** Where the API starts the Bitbucket Cloud sign-in. A plain link, like the others. */
const BITBUCKET_SIGN_IN = '/api/auth/oauth2/authorization/bitbucket'

/** The login page: GitHub, GitLab.com or Bitbucket Cloud starts the sign-in (all always shown, configured or not). The API sends people back here with `?error` when a sign-in failed or was cancelled; the UI sends them with `?expired` when a session ended. */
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
        <a [href]="gitlabSignIn" class="btn btn-neutral btn-lg justify-center" data-testid="sign-in-gitlab">GitLab</a>
        <a [href]="bitbucketSignIn" class="btn btn-neutral btn-lg justify-center" data-testid="sign-in-bitbucket">Bitbucket</a>
      </div>
    </section>
  `,
  imports: [PageHeader],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class LoginPage {
  protected readonly githubSignIn = GITHUB_SIGN_IN
  protected readonly gitlabSignIn = GITLAB_SIGN_IN
  protected readonly bitbucketSignIn = BITBUCKET_SIGN_IN
  private readonly route = inject(ActivatedRoute)

  /** `?error` is present (with or without a value) */
  protected readonly failed = toSignal(this.route.queryParamMap.pipe(map((params) => params.has('error'))), {initialValue: false})

  /** `?expired` is present: the API refused a request because the session had ended */
  protected readonly expired = toSignal(this.route.queryParamMap.pipe(map((params) => params.has('expired'))), {initialValue: false})
}
