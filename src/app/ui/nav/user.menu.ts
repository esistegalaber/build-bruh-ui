import {ChangeDetectionStrategy, Component, EventEmitter, Input, Output, signal} from '@angular/core'
import {IOrganisation, IUser} from '../../core'

/**
 * The top bar's one menu. Its button shows the active organisation (the user's avatar when there is none); its dropdown, which opens downwards,
 * holds the signed-in user, the organisations to switch between (a muted "No organisation" when there are none) and Sign out.
 */
@Component({
  selector: 'bz-user-menu',
  template: `
    @if (user; as signedIn) {
      <div class="dropdown dropdown-end">
        <button type="button" tabindex="0" data-testid="nav-organisation-trigger" aria-haspopup="true" aria-label="Account menu"
                class="btn btn-ghost gap-2 px-2 font-medium flex-nowrap">
          @if (activeOrganisationEntry(); as active) {
            @if (active.avatarUrl && !hasFailed(active.avatarUrl)) {
              <img [src]="active.avatarUrl" alt="" class="size-7 shrink-0 rounded-md object-cover" (error)="markFailed(active.avatarUrl)"/>
            } @else {
              <span class="material-icons text-[24px] shrink-0" aria-hidden="true">groups</span>
            }
            <span class="truncate max-w-32 sm:max-w-56">{{ active.login }}</span>
            <span class="material-icons text-[20px] shrink-0 text-base-content/70" aria-hidden="true">unfold_more</span>
          } @else {
            @if (signedIn.avatarUrl && !hasFailed(signedIn.avatarUrl)) {
              <img [src]="signedIn.avatarUrl" alt="" class="size-8 shrink-0 rounded-full object-cover" (error)="markFailed(signedIn.avatarUrl)"/>
            } @else {
              <span class="material-icons text-[28px] shrink-0" aria-hidden="true">person</span>
            }
          }
        </button>
        <ul tabindex="0" class="dropdown-content menu z-30 w-56 p-2 mt-1 rounded-[10px] bg-base-100 border border-base-content/20 shadow-md">
          <li data-testid="nav-user" class="pointer-events-none">
            <div class="flex items-center gap-3 font-medium">
              @if (signedIn.avatarUrl && !hasFailed(signedIn.avatarUrl)) {
                <img [src]="signedIn.avatarUrl" alt="" class="size-8 shrink-0 rounded-full object-cover" (error)="markFailed(signedIn.avatarUrl)"/>
              } @else {
                <span class="material-icons text-[28px] shrink-0" aria-hidden="true">person</span>
              }
              <span class="truncate">{{ displayName(signedIn) }}</span>
            </div>
          </li>
          <li role="separator" aria-hidden="true" class="my-1 p-0 border-t border-base-content/20"></li>
          @if (activeOrganisationEntry(); as active) {
            <li class="menu-title">Organisations</li>
            @for (organisation of organisations; track organisation.login) {
              <li>
                <button type="button" data-testid="nav-organisation-option" (click)="chooseOrganisation(organisation.login, $event)"
                        [attr.aria-current]="organisation.login === active.login ? 'true' : null"
                        class="flex items-center gap-2 aria-[current=true]:bg-primary/10 aria-[current=true]:text-primary aria-[current=true]:font-semibold">
                  @if (organisation.avatarUrl && !hasFailed(organisation.avatarUrl)) {
                    <img [src]="organisation.avatarUrl" alt="" class="size-5 shrink-0 rounded object-cover" (error)="markFailed(organisation.avatarUrl)"/>
                  } @else {
                    <span class="size-5 shrink-0" aria-hidden="true"></span>
                  }
                  <span class="truncate">{{ organisation.login }}</span>
                </button>
              </li>
            }
          } @else {
            <li class="px-3 py-2 text-sm text-base-content/70">No organisation</li>
          }
          <li role="separator" aria-hidden="true" class="my-1 p-0 border-t border-base-content/20"></li>
          <li>
            <button type="button" data-testid="nav-sign-out" (click)="chooseSignOut($event)" class="flex items-center gap-3 font-medium">
              <span class="material-icons text-[20px]" aria-hidden="true">logout</span>
              <span>Sign out</span>
            </button>
          </li>
        </ul>
      </div>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class UserMenu {
  @Input()
  user: IUser | null = null
  /** the user's organisations and the login of the active one */
  @Input()
  organisations: IOrganisation[] = []
  @Input()
  activeOrganisation: string | null = null
  /** the login of the organisation chosen in the dropdown */
  @Output()
  organisationSelected = new EventEmitter<string>()
  /** the user chose Sign out */
  @Output()
  signOut = new EventEmitter<void>()

  /** the avatar addresses that didn't load: an icon takes their place */
  private readonly failedAvatars = signal<readonly string[]>([])

  hasFailed(avatarUrl: string): boolean {
    return this.failedAvatars().includes(avatarUrl)
  }

  markFailed(avatarUrl: string): void {
    this.failedAvatars.update((failed) => (failed.includes(avatarUrl) ? failed : [...failed, avatarUrl]))
  }

  /** the name, the login when the user has none */
  displayName(user: IUser): string {
    return user.name || user.login
  }

  /** the active organisation: the one with the active login, else the first (there is always one when the user has any) */
  activeOrganisationEntry(): IOrganisation | undefined {
    return this.organisations.find((organisation) => organisation.login === this.activeOrganisation) ?? this.organisations[0]
  }

  /** Reports the choice, unless it is the organisation that is already active, and closes the dropdown, which a CSS dropdown only does when it loses the focus. */
  chooseOrganisation(login: string, event: Event): void {
    if (login !== this.activeOrganisationEntry()?.login) {
      this.organisationSelected.emit(login)
    }
    ;(event.currentTarget as HTMLElement).blur()
  }

  /** Reports the choice and closes the dropdown. */
  chooseSignOut(event: Event): void {
    this.signOut.emit()
    ;(event.currentTarget as HTMLElement).blur()
  }
}
