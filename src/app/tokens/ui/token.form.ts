import {ChangeDetectionStrategy, Component, input, output} from '@angular/core'

// not implemented yet
@Component({
  selector: 'bb-token-form',
  template: ``,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class TokenForm {
  /** a create request is running */
  readonly creating = input(false)
  /** the trimmed name of a token to create */
  readonly create = output<string>()
}
