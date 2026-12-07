import {ChangeDetectionStrategy, Component, EventEmitter, Input, Output, signal} from '@angular/core'
import {IOrganisation} from '../../core'

/** The active organisation, with a dropdown to switch to another one (it opens downwards); a muted "No organisation" when the user has none. */
@Component({
  selector: 'bz-organisation-switcher',
  template: `
    <div data-testid="nav-organisation" class="flex items-center">
      @if (activeOrganisationEntry(); as active) {
        <div class="dropdown dropdown-end">
          <button type="button" tabindex="0" data-testid="nav-organisation-trigger" aria-haspopup="true"
                  class="btn btn-ghost gap-2 px-2 font-medium flex-nowrap">
            @if (active.avatarUrl && failedAvatar() !== active.avatarUrl) {
              <img [src]="active.avatarUrl" alt="" class="size-7 shrink-0 rounded-md object-cover" (error)="failedAvatar.set(active.avatarUrl)"/>
            } @else {
              <span class="material-icons text-[24px] shrink-0" aria-hidden="true">groups</span>
            }
            <span class="truncate max-w-32 sm:max-w-56">{{ active.login }}</span>
            <span class="material-icons text-[20px] shrink-0 text-base-content/70" aria-hidden="true">unfold_more</span>
          </button>
          <ul tabindex="0" aria-label="Organisations"
              class="dropdown-content menu z-30 w-56 p-2 mt-1 rounded-[10px] bg-base-100 border border-base-content/20 shadow-md">
            @for (organisation of organisations; track organisation.login) {
              <li>
                <button type="button" data-testid="nav-organisation-option" (click)="chooseOrganisation(organisation.login, $event)"
                        [attr.aria-current]="organisation.login === active.login ? 'true' : null"
                        class="flex items-center gap-2 aria-[current=true]:bg-primary/10 aria-[current=true]:text-primary aria-[current=true]:font-semibold">
                  @if (organisation.avatarUrl && failedAvatar() !== organisation.avatarUrl) {
                    <img [src]="organisation.avatarUrl" alt="" class="size-5 shrink-0 rounded object-cover" (error)="failedAvatar.set(organisation.avatarUrl)"/>
                  } @else {
                    <span class="size-5 shrink-0" aria-hidden="true"></span>
                  }
                  <span class="truncate">{{ organisation.login }}</span>
                </button>
              </li>
            }
          </ul>
        </div>
      } @else {
        <span class="px-3 text-sm text-base-content/70">No organisation</span>
      }
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class OrganisationSwitcher {
  /** the user's organisations and the login of the active one */
  @Input()
  organisations: IOrganisation[] = []
  @Input()
  activeOrganisation: string | null = null
  /** the login of the organisation chosen in the dropdown */
  @Output()
  organisationSelected = new EventEmitter<string>()

  /** the avatar address that didn't load: the groups icon takes its place */
  readonly failedAvatar = signal<string | null>(null)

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
}
