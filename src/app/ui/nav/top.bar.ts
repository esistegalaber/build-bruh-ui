import {ChangeDetectionStrategy, Component, EventEmitter, Input, Output} from '@angular/core'
import {IOrganisation, SessionStatus} from '../../core'

/** Stub: the top bar, to be implemented. */
@Component({
  selector: 'bz-top-bar',
  template: '',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class TopBar {
  @Input()
  sessionStatus!: SessionStatus
  @Input()
  organisations: IOrganisation[] = []
  @Input()
  activeOrganisation: string | null = null
  @Output()
  organisationSelected = new EventEmitter<string>()
}
