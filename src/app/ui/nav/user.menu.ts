import {ChangeDetectionStrategy, Component, EventEmitter, Input, Output, signal} from '@angular/core'
import {IOrganisation, IUser} from '../../core'

/** The signed-in user's avatar (the person icon when it has none or fails to load) as a menu button, with a dropdown that shows the name and Sign out. */
@Component({
  selector: 'bz-user-menu',
  template: `
    @if (user; as signedIn) {
      <div class="dropdown dropdown-end">
        <button type="button" tabindex="0" data-testid="nav-user" aria-haspopup="true" [attr.aria-label]="'User menu of ' + displayName(signedIn)"
                class="btn btn-ghost btn-circle">
          @if (signedIn.avatarUrl && failedAvatar() !== signedIn.avatarUrl) {
            <img [src]="signedIn.avatarUrl" alt="" class="size-8 shrink-0 rounded-full object-cover" (error)="failedAvatar.set(signedIn.avatarUrl)"/>
          } @else {
            <span class="material-icons text-[28px] shrink-0" aria-hidden="true">person</span>
          }
        </button>
        <div tabindex="0" class="dropdown-content z-30 w-56 p-2 mt-1 rounded-[10px] bg-base-100 border border-base-content/20 shadow-md">
          <div class="px-3 py-2 font-medium truncate">{{ displayName(signedIn) }}</div>
          <button type="button" data-testid="nav-sign-out" (click)="chooseSignOut($event)"
                  class="btn btn-ghost w-full justify-start gap-3 px-3 font-medium">
            <span class="material-icons text-[20px]" aria-hidden="true">logout</span>
            <span>Sign out</span>
          </button>
        </div>
      </div>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class UserMenu {
  @Input()
  user: IUser | null = null
  /** the user's organisations and the login of the active one (stub: not rendered yet) */
  @Input()
  organisations: IOrganisation[] = []
  @Input()
  activeOrganisation: string | null = null
  /** the login of the organisation chosen in the dropdown (stub: never emitted yet) */
  @Output()
  organisationSelected = new EventEmitter<string>()
  /** the user chose Sign out */
  @Output()
  signOut = new EventEmitter<void>()

  /** the avatar address that didn't load: the person icon takes its place */
  readonly failedAvatar = signal<string | null>(null)

  /** the name, the login when the user has none */
  displayName(user: IUser): string {
    return user.name || user.login
  }

  /** Reports the choice and closes the dropdown, which a CSS dropdown only does when it loses the focus. */
  chooseSignOut(event: Event): void {
    this.signOut.emit()
    ;(event.currentTarget as HTMLElement).blur()
  }
}
