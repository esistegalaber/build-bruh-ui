import {ChangeDetectionStrategy, Component, EventEmitter, Input, Output} from '@angular/core'
import {IOrganisation, IUser, SessionStatus} from '../../core'
import {OrganisationSwitcher} from './organisation.switcher'
import {UserMenu} from './user.menu'

/** The bar across the top of every screen: what is projected into it at its left (on phones the menu button and the logo), and at its right end the active organisation's switcher and the user menu while signed in. */
@Component({
  selector: 'bz-top-bar',
  template: `
    <div data-testid="top-bar" class="navbar sticky top-0 z-10 bg-base-100 border-b border-base-300 px-4 py-2 min-h-16">
      <div class="navbar-start gap-2">
        <ng-content/>
      </div>
      <div class="navbar-end">
        @if (sessionStatus === 'signedIn') {
          <bz-organisation-switcher [organisations]="organisations" [activeOrganisation]="activeOrganisation"
                                    (organisationSelected)="organisationSelected.emit($event)"/>
          <bz-user-menu [user]="user" (signOut)="signOut.emit()"/>
        }
      </div>
    </div>
  `,
  imports: [OrganisationSwitcher, UserMenu],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class TopBar {
  @Input()
  sessionStatus!: SessionStatus
  /** the user's organisations and the login of the active one */
  @Input()
  organisations: IOrganisation[] = []
  @Input()
  activeOrganisation: string | null = null
  /** the login of the organisation chosen in the dropdown */
  @Output()
  organisationSelected = new EventEmitter<string>()
  /** the signed-in user */
  @Input()
  user: IUser | null = null
  /** the user chose Sign out */
  @Output()
  signOut = new EventEmitter<void>()
}
