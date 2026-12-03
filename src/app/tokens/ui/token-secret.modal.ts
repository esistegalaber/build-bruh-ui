import {ChangeDetectionStrategy, Component, input, output} from '@angular/core'

// not implemented yet
@Component({
  selector: 'bb-token-secret-modal',
  template: ``,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class TokenSecretModal {
  /** the secret to show once; the dialog is closed while it is null */
  readonly secret = input<string | null>(null)
  readonly closed = output<void>()
}
