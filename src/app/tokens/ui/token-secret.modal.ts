import {afterNextRender, ChangeDetectionStrategy, Component, effect, ElementRef, inject, Injector, input, linkedSignal, output, untracked, viewChild} from '@angular/core'

/**
 * Shows the secret of a token just created, once. It is open while it holds a secret. Only the Close button closes it
 * (a stray click or Escape would lose the secret for good).
 */
@Component({
  selector: 'bb-token-secret-modal',
  template: `
    <div class="modal" [class.modal-open]="secret() !== null" role="dialog" aria-modal="true" aria-labelledby="token-secret-title">
      @if (secret(); as value) {
        <div class="modal-box flex flex-col gap-4">
          <h3 id="token-secret-title" class="text-lg font-bold">Your new token</h3>
          <p class="text-sm">Copy it now: it won't be shown again.</p>
          <div class="flex gap-2">
            <input readonly class="input grow font-mono text-sm" [value]="value" aria-label="Token secret" data-testid="token-secret"/>
            <button #copyButton type="button" class="btn btn-soft btn-primary" (click)="copy(value)" data-testid="token-secret-copy">
              {{ copied() ? 'Copied' : 'Copy' }}
            </button>
          </div>
          <div class="modal-action mt-0">
            <button type="button" class="btn btn-neutral" (click)="closed.emit()" data-testid="token-secret-close">Close</button>
          </div>
        </div>
      }
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class TokenSecretModal {
  private injector = inject(Injector)

  /** the secret to show once; the dialog is closed while it is null */
  readonly secret = input<string | null>(null)
  readonly closed = output<void>()

  /** whether the secret was copied (starts over with every secret) */
  readonly copied = linkedSignal<string | null, boolean>({source: this.secret, computation: () => false})
  private readonly copyButton = viewChild<ElementRef<HTMLButtonElement>>('copyButton')

  constructor() {
    // the focus moves into the dialog when it opens
    effect(() => {
      if (this.secret() !== null) {
        untracked(() => afterNextRender(() => this.copyButton()?.nativeElement.focus(), {injector: this.injector}))
      }
    })
  }

  async copy(secret: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(secret)
      this.copied.set(true)
    } catch {
      // the clipboard is blocked: the secret stays selectable in the field
    }
  }
}
