import {ChangeDetectionStrategy, Component, EventEmitter, Input, Output} from '@angular/core'
import {IOrganisation} from '../../core'

/** Stub: the active organisation's dropdown, to be implemented. */
@Component({
  selector: 'bz-organisation-switcher',
  template: '',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class OrganisationSwitcher {
  @Input()
  organisations: IOrganisation[] = []
  @Input()
  activeOrganisation: string | null = null
  @Output()
  organisationSelected = new EventEmitter<string>()
}
