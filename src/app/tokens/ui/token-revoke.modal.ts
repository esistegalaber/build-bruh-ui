import {afterNextRender, ChangeDetectionStrategy, Component, effect, ElementRef, inject, Injector, input, output, untracked, viewChild} from '@angular/core'
import {IToken} from '../../core'

/** Asks whether to revoke a token. It is open while it holds a token. */
@Component({
  selector: 'bb-token-revoke-modal',
  template: `
    <div class="modal" [class.modal-open]="token() !== null" role="dialog" aria-modal="true" aria-labelledby="token-revoke-title"
         (keydown.escape)="cancelled.emit()" data-testid="token-revoke-dialog">
      @if (token(); as token) {
        <div class="modal-box">
          <p id="token-revoke-title" class="py-4">
            <strong class="text-lg">Revoke {{ token.name }}?</strong> Pipelines using it stop working.
          </p>
          <div class="modal-action">
            <button #cancelButton type="button" class="btn btn-ghost" (click)="cancelled.emit()" data-testid="token-revoke-cancel">Cancel</button>
            <button type="button" class="btn btn-error" (click)="confirmed.emit(token)" data-testid="token-revoke-confirm">Revoke</button>
          </div>
        </div>
        <div class="modal-backdrop" (click)="cancelled.emit()"></div>
      }
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class TokenRevokeModal {
  private injector = inject(Injector)

  /** the token to revoke; the dialog is closed while it is null */
  readonly token = input<IToken | null>(null)
  readonly confirmed = output<IToken>()
  readonly cancelled = output<void>()

  private readonly cancelButton = viewChild<ElementRef<HTMLButtonElement>>('cancelButton')

  constructor() {
    // the focus moves to the safe choice when it opens
    effect(() => {
      if (this.token() !== null) {
        untracked(() => afterNextRender(() => this.cancelButton()?.nativeElement.focus(), {injector: this.injector}))
      }
    })
  }
}
