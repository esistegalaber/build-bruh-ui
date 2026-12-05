import {ChangeDetectionStrategy, Component, DestroyRef, inject, signal} from '@angular/core'
import {Store} from '@ngrx/store'
import {Buildz, IToken, selectActiveOrganisation, selectSessionStatus} from '../core'
import {PageHeader} from '../ui/page-header'
import {EmptyState} from '../ui/empty-state'
import {Loading} from '../ui/loading'
import {TokenForm} from './ui/token.form'
import {TokenList} from './ui/token.list'
import {TokenSecretModal} from './ui/token-secret.modal'
import {TokenRevokeModal} from './ui/token-revoke.modal'
import {isCreatingToken, theCreatedSecret, theTokens} from './state/tokens.selectors'
import * as TokenActions from './state/tokens.actions'

/** Where the API starts the GitHub sign-in. A plain link (full-page navigation), never a routerLink: the redirect to GitHub must replace the app. */
const GITHUB_SIGN_IN = '/api/auth/oauth2/authorization/github'

/**
 * The Tokens of the active organisation, for pipelines to present to Build Bruh: list them, create one (its secret
 * shows once) and revoke any of them. Signed out, or without an organisation, there is nothing to manage.
 */
@Component({
  template: `
    <div class="flex flex-col gap-6">
      <bb-page-header heading="Tokens" description="Tokens let a pipeline act for an organisation. Revoke one to stop it working."/>
      @switch (sessionStatus()) {
        @case ('signedIn') {
          @if (activeOrganisation(); as organisation) {
            <bb-token-form [creating]="creating()" [created]="createdSecret() !== null" (create)="create(organisation, $event)"/>
            <bb-token-list [tokens]="tokens()" (revoke)="toRevoke.set($event)"/>
          } @else {
            <bb-empty-state icon="groups" [framed]="true" data-testid="tokens-no-organisation">
              <p>No organisation</p>
              <p class="text-sm">Tokens belong to a GitHub organisation, and your account has none.</p>
            </bb-empty-state>
          }
        }
        @case ('signedOut') {
          <bb-empty-state icon="login" [framed]="true" data-testid="tokens-signed-out">
            <p>Sign in to manage tokens</p>
            <a [href]="githubSignIn" class="btn btn-neutral" data-testid="tokens-sign-in">Sign in with GitHub</a>
          </bb-empty-state>
        }
        @default {
          <bb-loading/>
        }
      }
    </div>

    <bb-token-secret-modal [secret]="createdSecret()" (closed)="dismissSecret()"/>
    <bb-token-revoke-modal [token]="toRevoke()" (confirmed)="revoke($event)" (cancelled)="toRevoke.set(null)"/>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PageHeader, EmptyState, Loading, TokenForm, TokenList, TokenSecretModal, TokenRevokeModal]
})
export class TokensPage {
  private store = inject<Store<Buildz>>(Store)

  protected readonly githubSignIn = GITHUB_SIGN_IN
  protected readonly sessionStatus = this.store.selectSignal(selectSessionStatus)
  protected readonly activeOrganisation = this.store.selectSignal(selectActiveOrganisation)
  protected readonly tokens = this.store.selectSignal(theTokens)
  protected readonly createdSecret = this.store.selectSignal(theCreatedSecret)
  protected readonly creating = this.store.selectSignal(isCreatingToken)

  /** the token the confirmation is open for */
  protected readonly toRevoke = signal<IToken | null>(null)

  constructor() {
    this.store.dispatch(TokenActions.tokensPageOpened())
    // the secret must not outlive the page
    inject(DestroyRef).onDestroy(() => this.store.dispatch(TokenActions.tokensPageLeft()))
  }

  protected create(organisation: string, name: string): void {
    this.store.dispatch(TokenActions.createToken({organisation, name}))
  }

  protected dismissSecret(): void {
    this.store.dispatch(TokenActions.secretDismissed())
  }

  protected revoke(token: IToken): void {
    this.store.dispatch(TokenActions.revokeToken({id: token.id}))
    this.toRevoke.set(null)
  }
}
