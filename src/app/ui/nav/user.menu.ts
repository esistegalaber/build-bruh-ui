import {ChangeDetectionStrategy, Component, EventEmitter, Input, Output} from '@angular/core'
import {IUser} from '../../core'

/** Stands in for the user menu of the top bar. Not implemented. */
@Component({
  selector: 'bz-user-menu',
  template: '',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class UserMenu {
  @Input()
  user: IUser | null = null
  @Output()
  signOut = new EventEmitter<void>()
}
