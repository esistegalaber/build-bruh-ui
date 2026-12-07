import {NgTemplateOutlet} from "@angular/common";
import {ChangeDetectionStrategy, Component, ElementRef, EventEmitter, HostListener, inject, Input, Output, signal, viewChild} from "@angular/core";
import {toSignal} from "@angular/core/rxjs-interop";
import {NavigationEnd, Router, RouterModule} from "@angular/router";
import {filter, map, startWith} from "rxjs";
import {ISideNav, IUser, SessionStatus} from "../../core";
import {Theme} from "../../core/theme.service";
import {Logo} from "../logo/logo";

interface NavItem {
  path: string
  label: string
  icon: string
  cyId: string
}

/** the pages the Setup menu holds */
const SETUP_PAGE = /^\/(servers|projects|tokens)(?:[/?#]|$)/

/** The app's sidebar: the Build Bruh logo (with its name when expanded), main navigation, the signed-in user, or the Sign in link and the theme switch. Collapses to icons only; on phones it is the slide-out menu. */
@Component({
  selector: 'bz-sidenav',
  template: `
    <aside class="w-full min-h-full box-border bg-base-100 border-r border-base-300 flex flex-col gap-6 px-4 py-5">
      <div class="flex items-center gap-2.5" [class.flex-col]="!sideNav.text">
        <a routerLink="/home" class="flex items-center gap-2.5 min-w-0 text-base-content no-underline" aria-label="Build Bruh home">
          <bz-logo class="size-9 shrink-0"/>
          @if (sideNav.text) {
            <span class="font-display font-extrabold text-lg tracking-tight">Build Bruh</span>
          }
        </a>
        <!-- wide screens: collapse to icons; phones: close the slide-out menu -->
        <button type="button" class="btn btn-ghost btn-square btn-sm hidden md:inline-flex" [class.ml-auto]="sideNav.text"
                (click)="toggleLabels.emit()" [attr.aria-label]="sideNav.text ? 'Collapse the menu' : 'Expand the menu'"
                [attr.aria-expanded]="sideNav.text" data-testid="side-nav-toggle">
          <span class="material-icons" aria-hidden="true">{{ sideNav.text ? 'menu_open' : 'menu' }}</span>
        </button>
        <button #closeButton type="button" class="btn btn-ghost btn-square btn-sm ml-auto md:hidden"
                (click)="closeMenu.emit()" aria-label="Close the menu" data-testid="drawer-close">
          <span class="material-icons" aria-hidden="true">close</span>
        </button>
      </div>

      <nav aria-label="Main">
        <!-- the page links only for a signed-in user: nothing while the session is unknown or signed out -->
        @if (sessionStatus === 'signedIn') {
          <ul class="menu w-full p-0 gap-1">
            @for (item of pages; track item.path) {
              <li>
                <ng-container *ngTemplateOutlet="pageLink; context: {$implicit: item}"/>
              </li>
            }
            <li>
              <details #setup data-testid="nav-setup" [open]="setupOpen()" (keydown.escape)="closeFlyout(true)"
                       [class.dropdown]="!sideNav.text" [class.dropdown-right]="!sideNav.text">
                <summary [attr.title]="sideNav.text ? null : 'Setup'"
                         class="min-h-11 rounded-[10px] text-base-content/70 font-medium hover:bg-base-200 hover:text-base-content"
                         [class.after:hidden]="!sideNav.text">
                  <span class="material-icons text-[20px]" aria-hidden="true">settings</span>
                  @if (sideNav.text) {
                    <span>Setup</span>
                  } @else {
                    <span class="sr-only">Setup</span>
                  }
                </summary>
                <ul [class]="sideNav.text ? 'gap-1' : 'dropdown-content menu z-30 w-48 p-2 ms-1 gap-1 rounded-[10px] bg-base-100 border border-base-content/20 shadow-md before:hidden'">
                  @for (item of setupPages; track item.path) {
                    <li>
                      <ng-container *ngTemplateOutlet="pageLink; context: {$implicit: item}"/>
                    </li>
                  }
                </ul>
              </details>
            </li>
          </ul>
        }
      </nav>

      <div class="mt-auto flex flex-col gap-2">
        <!-- not in Main: it isn't a page of data. Nothing while the session is unknown, so Sign in doesn't flash for a signed-in user -->
        @switch (sessionStatus) {
          @case ('signedIn') {
            @if (user; as signedIn) {
              <div data-testid="nav-user" class="flex items-center gap-3 min-h-11 px-3 rounded-[10px] text-base-content font-medium"
                   [class.justify-center]="!sideNav.text" [class.px-1]="!sideNav.text" [attr.title]="sideNav.text ? null : displayName(signedIn)">
                @if (signedIn.avatarUrl && failedAvatar() !== signedIn.avatarUrl) {
                  <img [src]="signedIn.avatarUrl" alt="" class="size-7 shrink-0 rounded-full object-cover" (error)="failedAvatar.set(signedIn.avatarUrl)"/>
                } @else {
                  <span class="material-icons text-[24px] shrink-0" aria-hidden="true">person</span>
                }
                @if (sideNav.text) {
                  <span class="truncate">{{ displayName(signedIn) }}</span>
                } @else {
                  <span class="sr-only">{{ displayName(signedIn) }}</span>
                }
              </div>
            }
          }
          @case ('signedOut') {
            <a routerLink="/login" routerLinkActive ariaCurrentWhenActive="page" data-testid="nav-sign-in" (click)="navigated.emit()"
               [attr.title]="sideNav.text ? null : 'Sign in'"
               class="flex items-center gap-3 min-h-11 px-3 rounded-[10px] text-base-content/70 font-medium no-underline
                      hover:bg-base-200 hover:text-base-content
                      aria-[current=page]:bg-primary/10 aria-[current=page]:text-primary aria-[current=page]:font-semibold">
              <span class="material-icons text-[20px]" aria-hidden="true">login</span>
              @if (sideNav.text) {
                <span>Sign in</span>
              } @else {
                <span class="sr-only">Sign in</span>
              }
            </a>
          }
        }
        @if (sideNav.text) {
          <div class="text-xs font-semibold text-base-content/70 px-2">Theme</div>
        }
        <div role="group" aria-label="Theme" class="flex gap-1 p-1 rounded-[10px] bg-base-200" [class.flex-col]="!sideNav.text">
          @for (option of themes; track option.name) {
            <button type="button" [attr.aria-pressed]="theme === option.name" (click)="themeSelected.emit(option.name)"
                    [attr.aria-label]="sideNav.text ? null : option.label" [attr.data-testid]="'theme-' + option.name"
                    class="flex-1 min-h-9 px-2 rounded-lg text-xs font-semibold text-base-content/70 cursor-pointer
                           flex items-center justify-center
                           aria-pressed:bg-base-100 aria-pressed:text-base-content aria-pressed:shadow-sm">
              @if (sideNav.text) {
                {{ option.label }}
              } @else {
                <span class="material-icons text-[18px]" aria-hidden="true">{{ option.icon }}</span>
              }
            </button>
          }
        </div>
      </div>
    </aside>

    <ng-template #pageLink let-item>
      <a [routerLink]="item.path" routerLinkActive="menu-active" ariaCurrentWhenActive="page" [attr.data-testid]="item.cyId" (click)="pageChosen()"
         [attr.title]="sideNav.text ? null : item.label"
         class="flex items-center gap-3 min-h-11 px-3 rounded-[10px] text-base-content/70 font-medium no-underline
                hover:bg-base-200 hover:text-base-content
                aria-[current=page]:bg-primary/10 aria-[current=page]:text-primary aria-[current=page]:font-semibold">
        <span class="material-icons text-[20px]" aria-hidden="true">{{ item.icon }}</span>
        @if (sideNav.text) {
          <span>{{ item.label }}</span>
        } @else {
          <span class="sr-only">{{ item.label }}</span>
        }
      </a>
    </ng-template>
  `,
  imports: [RouterModule, Logo, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SideNav {
  @Input()
  sideNav!: ISideNav
  @Input()
  theme!: Theme
  /** the session's status and user, as the store holds them */
  @Input()
  sessionStatus!: SessionStatus
  @Input()
  user!: IUser | null
  @Output()
  toggleLabels = new EventEmitter<void>()
  @Output()
  themeSelected = new EventEmitter<Theme>()
  /** a page was chosen (closes the slide-out menu on phones) */
  @Output()
  navigated = new EventEmitter<void>()
  /** the close button of the slide-out menu on phones */
  @Output()
  closeMenu = new EventEmitter<void>()

  /** the avatar address that didn't load: the person icon takes its place */
  readonly failedAvatar = signal<string | null>(null)

  private readonly router = inject(Router)
  private readonly setup = viewChild<ElementRef<HTMLDetailsElement>>('setup')

  /** the current address, kept up to date as the router navigates */
  private readonly url = toSignal(
    this.router.events.pipe(filter((event) => event instanceof NavigationEnd), map((event) => event.urlAfterRedirects), startWith(this.router.url)),
    {initialValue: this.router.url})

  /** Setup is open on one of its pages (an in-place submenu; a collapsed flyout opens only when asked), and the user's own toggling stays until the page changes. */
  readonly setupOpen = () => !!this.sideNav?.text && SETUP_PAGE.test(this.url())

  /** a page was chosen: closes the flyout and the slide-out menu */
  pageChosen(): void {
    this.closeFlyout()
    this.navigated.emit()
  }

  /** Closes the collapsed Setup flyout, with the focus back on its summary when asked (Escape). An expanded Setup is an in-place submenu that only its summary toggles. */
  closeFlyout(refocus = false): void {
    const details = this.setup()?.nativeElement
    if (this.sideNav.text || !details?.open) return
    details.open = false
    if (refocus) details.querySelector('summary')?.focus()
  }

  /** a click outside the open flyout closes it */
  @HostListener('document:click', ['$event'])
  closeFlyoutOnOutsideClick(event: Event): void {
    if (!this.setup()?.nativeElement.contains(event.target as Node)) this.closeFlyout()
  }

  /** the name, the login when the user has none */
  displayName(user: IUser): string {
    return user.name || user.login
  }

  private readonly closeButton = viewChild<ElementRef<HTMLButtonElement>>('closeButton')

  /** Moves the focus into the slide-out menu when it opens. */
  focusClose(): void {
    this.closeButton()?.nativeElement.focus()
  }

  readonly pages: NavItem[] = [
    {path: '/build-sets', label: 'Build Sets', icon: 'layers', cyId: 'nav-build-sets'},
    {path: '/builds', label: 'Builds', icon: 'inventory_2', cyId: 'nav-builds'},
    {path: '/deployments', label: 'Deployments', icon: 'rocket_launch', cyId: 'nav-deployments'},
  ]

  readonly setupPages: NavItem[] = [
    {path: '/servers', label: 'Servers', icon: 'dns', cyId: 'nav-servers'},
    {path: '/projects', label: 'Projects', icon: 'folder', cyId: 'nav-projects'},
    {path: '/tokens', label: 'Tokens', icon: 'key', cyId: 'nav-tokens'},
  ]

  readonly themes: { name: Theme, label: string, icon: string }[] = [
    {name: 'light', label: 'Light', icon: 'light_mode'},
    {name: 'dark', label: 'Dark', icon: 'dark_mode'},
    {name: 'lagoon', label: 'Lagoon', icon: 'water'},
  ]
}
