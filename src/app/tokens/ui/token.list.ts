import {ChangeDetectionStrategy, Component, input, output} from '@angular/core'
import {DateFnsModule} from 'ngx-date-fns'
import {IToken} from '../../core'
import {EmptyState} from '../../ui/empty-state'

/** The tokens of an organisation, in the order given: name, the start of the secret, who created it and when, and its status. Revoked ones are muted. */
@Component({
  selector: 'bb-token-list',
  template: `
    <section class="card bg-base-100 border border-base-300 shadow-sm overflow-hidden" aria-label="Tokens">
      @if (tokens().length === 0) {
        <bb-empty-state icon="key" data-testid="tokens-none">
          <p>No tokens yet</p>
        </bb-empty-state>
      } @else {
        <div class="overflow-x-auto">
          <table class="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Token</th>
                <th>Created</th>
                <th>Status</th>
                <th><span class="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              @for (token of tokens(); track token.id) {
                <tr data-testid="token-row" [class.opacity-60]="token.revokedAt !== null">
                  <td class="font-semibold wrap-anywhere">{{ token.name }}</td>
                  <td class="font-mono text-sm">bruh_{{ token.prefix }}…</td>
                  <td class="text-sm">
                    {{ token.createdAt | dfnsParseIso | dfnsFormat: 'PP' }}
                    <span class="text-base-content/70">by {{ token.createdBy }}</span>
                  </td>
                  <td>
                    @if (token.revokedAt; as revokedAt) {
                      <span class="badge badge-ghost">Revoked {{ revokedAt | dfnsParseIso | dfnsFormat: 'PP' }}</span>
                    } @else {
                      <span class="badge badge-success badge-soft">Active</span>
                    }
                  </td>
                  <td class="text-right">
                    @if (token.revokedAt === null) {
                      <button type="button" class="btn btn-sm btn-ghost text-error" (click)="revoke.emit(token)"
                              [attr.aria-label]="'Revoke ' + token.name" data-testid="token-revoke">Revoke</button>
                    }
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    </section>
  `,
  imports: [DateFnsModule, EmptyState],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class TokenList {
  readonly tokens = input.required<IToken[]>()
  /** an active token's Revoke button was clicked */
  readonly revoke = output<IToken>()
}
