import {afterNextRender, ChangeDetectionStrategy, Component, computed, DestroyRef, inject, Injector, signal, viewChild} from '@angular/core';
import {toSignal} from '@angular/core/rxjs-interop';
import {AsyncPipe} from '@angular/common';
import {RouterModule} from '@angular/router';
import {Store} from '@ngrx/store';
import {alertState, theSideNavState} from './core/state/selectors';
import {Buildz, selectActiveOrganisation, selectOrganisations, selectSessionStatus, selectSignedInUser} from './core';
import {organisationSwitched, signOutRequested} from './core/state/session/session.actions';
import {clearAlert} from './core/state/alerts/alert.actions';
import {toggleSideNavState} from './core/state/nav/nav.actions';
import {SideNav} from './ui/nav/side.nav';
import {TopBar} from './ui/nav/top.bar';
import {Logo} from './ui/logo/logo';
import {AlertPanel} from './ui/alert.panel';
import {Theme, ThemeService} from './core/theme.service';

/** Below this width the side nav becomes a slide-out menu behind the top bar's menu button (Tailwind's md breakpoint). */
export const PHONE_QUERY = '(width < 48rem)'

@Component({
  selector: 'bz-root',
  template: `
    <div class="drawer md:drawer-open min-h-screen bg-base-200 text-base-content">
      <input id="nav-drawer" type="checkbox" class="drawer-toggle" tabindex="-1" aria-hidden="true"
             [checked]="menuOpen()" (change)="menuOpen.set($any($event.target).checked)"/>

      <div class="drawer-content flex flex-col">
        <bz-top-bar [sessionStatus]="sessionStatus()" [organisations]="organisations()" [activeOrganisation]="activeOrganisation()"
                    (organisationSelected)="selectOrganisation($event)" [user]="user()" (signOut)="signOut()">
          <!-- phones: the menu button and the logo on the left; wide screens show nothing there -->
          <button #menuButton type="button" class="btn btn-ghost btn-square md:hidden" (click)="openMenu()"
                  aria-label="Open the menu" aria-controls="main-menu" [attr.aria-expanded]="menuOpen()" data-testid="drawer-open">
            <span class="material-icons" aria-hidden="true">menu</span>
          </button>
          <a routerLink="/home" class="flex items-center gap-2.5 text-base-content no-underline md:hidden" aria-label="Build Bruh home">
            <bz-logo class="size-8 shrink-0"/>
            <span class="font-display font-extrabold text-lg tracking-tight">Build Bruh</span>
          </a>
        </bz-top-bar>
        <main class="min-w-0 box-border px-4 py-6 sm:px-6 sm:py-8 lg:px-10">
          <div class="max-w-[1120px] mx-auto flex flex-col gap-6">
            <bz-alert-panel (clearAlert)="clearAlert()" [alert]="(alert | async)!"></bz-alert-panel>
            <!-- hidden: the empty outlet would add a gap of its own above the page -->
            <router-outlet class="hidden"></router-outlet>
          </div>
        </main>
      </div>

      <div #menu class="drawer-side z-20" id="main-menu" (keydown.escape)="closeMenu()" (transitionend)="focusIntoMenu()">
        <label for="nav-drawer" class="drawer-overlay" aria-label="Close the menu"></label>
        <bz-sidenav class="flex min-h-full" [class.w-60]="nav().text"
                    [sideNav]="nav()" [theme]="themeService.theme()"
                    [sessionStatus]="sessionStatus()"
                    (toggleLabels)="toggleSideNav()" (themeSelected)="selectTheme($event)"
                    (navigated)="menuOpen.set(false)" (closeMenu)="closeMenu()"></bz-sidenav>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AsyncPipe, SideNav, TopBar, Logo, AlertPanel, RouterModule]
})
export class AppComponent {
  private store = inject<Store<Buildz>>(Store);
  private injector = inject(Injector);
  protected themeService = inject(ThemeService);

  alert = this.store.select(alertState)
  private readonly sideNavState = toSignal(this.store.select(theSideNavState), {initialValue: {text: true}})

  protected readonly sessionStatus = toSignal(this.store.select(selectSessionStatus), {initialValue: 'unknown' as const})
  protected readonly user = toSignal(this.store.select(selectSignedInUser), {initialValue: null})
  protected readonly organisations = toSignal(this.store.select(selectOrganisations), {initialValue: []})
  protected readonly activeOrganisation = toSignal(this.store.select(selectActiveOrganisation), {initialValue: null})

  /** whether the screen is narrow enough for the slide-out menu */
  readonly isPhone = signal(false)
  /** whether the slide-out menu is open (phones only) */
  readonly menuOpen = signal(false)
  /** The slide-out menu always shows the labels; collapsing to icons is for wide screens. */
  readonly nav = computed(() => this.isPhone() ? {...this.sideNavState(), text: true} : this.sideNavState())

  private readonly sideNav = viewChild.required(SideNav)
  private readonly menuButton = viewChild<{ nativeElement: HTMLButtonElement }>('menuButton')
  private readonly menu = viewChild.required<{ nativeElement: HTMLElement }>('menu')

  constructor() {
    const query = typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(PHONE_QUERY) : null
    if (query) {
      this.isPhone.set(query.matches)
      const onChange = (event: MediaQueryListEvent) => {
        this.isPhone.set(event.matches)
        if (!event.matches) this.menuOpen.set(false)
      }
      query.addEventListener('change', onChange)
      inject(DestroyRef).onDestroy(() => query.removeEventListener('change', onChange))
    }
  }

  openMenu(): void {
    this.menuOpen.set(true)
    afterNextRender(() => this.focusIntoMenu(), {injector: this.injector})
  }

  /** The menu can't take the focus while it is still hidden, so this runs again when it has slid in. */
  focusIntoMenu(): void {
    if (this.menuOpen() && !this.menu().nativeElement.contains(document.activeElement)) this.sideNav().focusClose()
  }

  closeMenu(): void {
    if (!this.menuOpen()) return
    this.menuOpen.set(false)
    this.menuButton()?.nativeElement.focus()
  }

  clearAlert(): void {
    this.store.dispatch(clearAlert())
  }

  toggleSideNav(): void {
    this.store.dispatch(toggleSideNavState())
  }

  selectOrganisation(login: string): void {
    this.store.dispatch(organisationSwitched({login}))
  }

  signOut(): void {
    this.store.dispatch(signOutRequested())
  }

  selectTheme(theme: Theme): void {
    this.themeService.setTheme(theme)
  }
}
