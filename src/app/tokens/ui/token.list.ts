import {ChangeDetectionStrategy, Component, input, output} from '@angular/core'
import {IToken} from '../../core'

// not implemented yet
@Component({
  selector: 'bb-token-list',
  template: ``,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class TokenList {
  readonly tokens = input.required<IToken[]>()
  /** an active token's Revoke button was clicked */
  readonly revoke = output<IToken>()
}
