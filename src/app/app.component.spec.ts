import {TestBed} from '@angular/core/testing'
import {provideRouter} from '@angular/router'
import {MockStore, provideMockStore} from '@ngrx/store/testing'
import {AppComponent} from './app.component'
import {ThemeService} from './core/theme.service'
import {loadBuildStats} from './core/state/stats/stats.state'
import {toggleSideNavState} from './core/state/nav/nav.actions'
import {clearAlert} from './core/state/alerts/alert.actions'
import * as CoreActions from './core/actions'
import {IAlert, SessionState} from './core'
import {organisationSwitched, signOutRequested} from './core/state/session/session.actions'
import {aUser, anOrganisation} from '../testing/data'

describe('AppComponent', () => {
  const NO_ALERT: IAlert = {type: '', heading: '', message: ''}
  const SIGNED_OUT: SessionState = {status: 'signedOut', user: null, organisations: [], activeOrganisation: null}
  const SIGNED_IN: SessionState = {status: 'signedIn', user: aUser(), organisations: [], activeOrganisation: null}

  function render(alert: IAlert = NO_ALERT, session: SessionState = SIGNED_OUT, navText = true) {
    TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [
        provideRouter([]),
        provideMockStore({initialState: {alert, nav: {sidenav: {text: navText}}, session}})
      ]
    })
    const store = TestBed.inject(MockStore)
    const dispatched = vi.spyOn(store, 'dispatch')
    const fixture = TestBed.createComponent(AppComponent)
    fixture.detectChanges()
    const byTestId = (id: string) => fixture.nativeElement.querySelector(`[data-testid="${id}"]`) as HTMLElement
    return {fixture, dispatched, byTestId}
  }

  // TC6 (task sign-in-and-team-header): the loads wait for the session, see SessionEffects
  it('dispatches none of the stats, projects, and servers loads on start', () => {
    const {dispatched} = render()
    expect(dispatched).not.toHaveBeenCalledWith(loadBuildStats())
    expect(dispatched).not.toHaveBeenCalledWith(CoreActions.loadProjects())
    expect(dispatched).not.toHaveBeenCalledWith(CoreActions.loadServers())
  })

  it('shows the side nav from the store', () => {
    const {byTestId} = render(NO_ALERT, SIGNED_IN)
    expect(byTestId('side-nav-toggle').getAttribute('aria-expanded')).toBe('true')
    expect(byTestId('nav-builds')).toBeTruthy()
    expect(byTestId('nav-setup')).toBeTruthy()
    expect(byTestId('nav-home')).toBeNull()
  })

  it.each([
    {name: 'a signed-out visitor', session: SIGNED_OUT, inTopBar: false},
    {name: 'a signed-in user', session: {status: 'signedIn', user: aUser(), organisations: [], activeOrganisation: null} as SessionState, inTopBar: true},
    {name: 'a pending session', session: {status: 'unknown', user: null, organisations: [], activeOrganisation: null} as SessionState, inTopBar: false},
  ])('shows the session from the store in the top bar, and neither the user nor Sign in in the side nav, for $name', ({session, inTopBar}) => {
    const {fixture, byTestId} = render(NO_ALERT, session)
    const sideNav = fixture.nativeElement.querySelector('bz-sidenav') as HTMLElement
    expect(sideNav, 'the side nav').toBeTruthy()
    expect(sideNav.querySelector('[data-testid="nav-user"]'), 'the user in the side nav').toBeNull()
    expect(sideNav.querySelector('[data-testid="nav-sign-in"]'), 'the Sign in link in the side nav').toBeNull()
    expect(!!byTestId('top-bar').querySelector('[data-testid="nav-user"]'), 'the user menu in the top bar').toBe(inTopBar)
  })

  // TC2 (sign-out)
  it('dispatches signOutRequested when Sign out is clicked in the user menu', () => {
    const {dispatched, byTestId} = render(NO_ALERT, SIGNED_IN)
    expect(byTestId('nav-sign-out'), 'the Sign out item').toBeTruthy()
    byTestId('nav-sign-out').click()
    expect(dispatched).toHaveBeenCalledWith(signOutRequested())
  })

  // TC1 (the sidebar expanded or collapsed)
  it.each([true, false])('shows the active organisation at the right end of the top bar (sidebar expanded: %s)', (text) => {
    const organisations = [anOrganisation({login: 'Alpha', avatarUrl: 'https://avatars.githubusercontent.com/u/1'}), anOrganisation({login: 'zeta-org', avatarUrl: 'https://avatars.githubusercontent.com/u/2'})]
    const {byTestId} = render(NO_ALERT, {status: 'signedIn', user: aUser({organisations}), organisations, activeOrganisation: 'zeta-org'}, text)
    const topBar = byTestId('top-bar')
    expect(topBar, 'the top bar').toBeTruthy()
    const trigger = byTestId('nav-organisation-trigger')
    expect(topBar.contains(trigger), 'the trigger inside the top bar').toBe(true)
    expect(trigger.textContent).toContain('zeta-org')
    expect(trigger.querySelector('img')?.getAttribute('src')).toBe('https://avatars.githubusercontent.com/u/2')
  })

  // TC3
  it('dispatches the switch when another organisation is chosen in the top bar', () => {
    const organisations = [anOrganisation({login: 'Alpha'}), anOrganisation({login: 'zeta-org'})]
    const {fixture, dispatched, byTestId} = render(NO_ALERT,
      {status: 'signedIn', user: aUser({organisations}), organisations, activeOrganisation: 'Alpha'})
    const topBar = byTestId('top-bar')
    expect(topBar, 'the top bar').toBeTruthy()
    const options = Array.from(topBar.querySelectorAll('[data-testid="nav-organisation-option"]')) as HTMLElement[]
    expect(options, 'the options in the top bar').toHaveLength(2)
    expect(fixture.nativeElement.querySelectorAll('[data-testid="nav-organisation-option"]'), 'the options in the whole page').toHaveLength(2)
    options[1].click()
    expect(dispatched).toHaveBeenCalledWith(organisationSwitched({login: 'zeta-org'}))
  })

  // TC8
  it.each([
    {name: 'signed out', session: SIGNED_OUT},
    {name: 'signed in', session: SIGNED_IN},
  ])('shows the top bar on a wide screen when $name', ({session}) => {
    const {byTestId} = render(NO_ALERT, session)
    expect(byTestId('top-bar'), 'the top bar').toBeTruthy()
  })

  it('toggles the side nav labels through the store', () => {
    const {byTestId, dispatched} = render()
    byTestId('side-nav-toggle').click()
    expect(dispatched).toHaveBeenCalledWith(toggleSideNavState())
  })

  it('switches the theme', () => {
    const {byTestId} = render()
    const setTheme = vi.spyOn(TestBed.inject(ThemeService), 'setTheme')
    byTestId('theme-lagoon').click()
    expect(setTheme).toHaveBeenCalledWith('lagoon')
  })

  it('shows an alert and clears it through the store', () => {
    const {byTestId, dispatched} = render({type: 'alert-info', heading: 'Saved', message: 'Successfully saved'})
    expect(byTestId('alert').textContent).toContain('Successfully saved')
    byTestId('alert-ok').click()
    expect(dispatched).toHaveBeenCalledWith(clearAlert())
  })

  it('shows no alert when there is none', () => {
    const {byTestId} = render()
    expect(byTestId('alert')).toBeNull()
  })

  describe('on a phone', () => {
    let listeners: ((event: { matches: boolean }) => void)[]

    beforeEach(() => {
      listeners = []
      window.matchMedia = vi.fn().mockReturnValue({
        matches: true,
        addEventListener: (_: string, listener: (event: { matches: boolean }) => void) => listeners.push(listener),
        removeEventListener: vi.fn()
      })
    })
    afterEach(() => {
      delete (window as Partial<Window>).matchMedia
    })

    function renderOnPhone(session: SessionState = SIGNED_IN) {
      TestBed.configureTestingModule({
        imports: [AppComponent],
        providers: [provideRouter([{path: '**', children: []}]), provideMockStore({initialState: {alert: NO_ALERT, nav: {sidenav: {text: false}}, session}})]
      })
      const fixture = TestBed.createComponent(AppComponent)
      fixture.detectChanges()
      const byTestId = (id: string) => fixture.nativeElement.querySelector(`[data-testid="${id}"]`) as HTMLElement
      const toggle = () => fixture.nativeElement.querySelector('#nav-drawer') as HTMLInputElement
      return {fixture, byTestId, toggle}
    }

    // TC8
    it('shows the top bar with the menu button and the logo linking home on the left of the account menu', () => {
      const organisations = [anOrganisation({login: 'Alpha'}), anOrganisation({login: 'zeta-org'})]
      const {byTestId} = renderOnPhone({status: 'signedIn', user: aUser({organisations}), organisations, activeOrganisation: 'Alpha'})
      const topBar = byTestId('top-bar')
      expect(topBar, 'the top bar').toBeTruthy()
      const menuButton = topBar.querySelector('[data-testid="drawer-open"]') as HTMLElement
      expect(menuButton, 'the menu button in the top bar').toBeTruthy()
      const home = Array.from(topBar.querySelectorAll('a')).find((a) => a.getAttribute('href') === '/home')
      expect(home, 'the home link in the top bar').toBeTruthy()
      expect(home!.querySelector('bz-logo'), 'the logo in the home link').not.toBeNull()
      const menu = topBar.querySelector('[data-testid="nav-organisation-trigger"]') as HTMLElement
      expect(menu, 'the account menu in the top bar').toBeTruthy()
      for (const left of [menuButton, home!]) {
        expect(menu.compareDocumentPosition(left) & Node.DOCUMENT_POSITION_PRECEDING, 'on the left of the account menu').toBeTruthy()
      }
    })

    it('shows the labels in the slide-out menu even when collapsed on wide screens', () => {
      const {fixture, byTestId} = renderOnPhone()
      expect(fixture.componentInstance.nav().text).toBe(true)
      expect(byTestId('nav-builds').textContent).toContain('Builds')
      expect(byTestId('nav-setup'), 'Setup in the phone menu').toBeTruthy()
      listeners.forEach((l) => l({matches: false}))
      expect(fixture.componentInstance.nav().text).toBe(false)
    })

    it('opens the menu with the focus inside and closes it after choosing a page', async () => {
      const {fixture, byTestId, toggle} = renderOnPhone()
      expect(byTestId('drawer-open').getAttribute('aria-expanded')).toBe('false')
      byTestId('drawer-open').click()
      await fixture.whenStable()
      expect(toggle().checked).toBe(true)
      expect(byTestId('drawer-open').getAttribute('aria-expanded')).toBe('true')
      expect(document.activeElement).toBe(byTestId('drawer-close'))
      byTestId('nav-builds').click()
      await fixture.whenStable()
      expect(toggle().checked).toBe(false)
    })

    it('closes the menu with its button and with Escape, and gives the focus back', async () => {
      const {fixture, byTestId, toggle} = renderOnPhone()
      byTestId('drawer-open').click()
      await fixture.whenStable()
      byTestId('drawer-close').click()
      await fixture.whenStable()
      expect(toggle().checked).toBe(false)
      expect(document.activeElement).toBe(byTestId('drawer-open'))

      byTestId('drawer-open').click()
      await fixture.whenStable()
      byTestId('nav-builds').dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true}))
      await fixture.whenStable()
      expect(toggle().checked).toBe(false)
    })

    it('closes the menu when the screen gets wide', async () => {
      const {fixture, byTestId, toggle} = renderOnPhone()
      byTestId('drawer-open').click()
      await fixture.whenStable()
      listeners.forEach((l) => l({matches: false}))
      await fixture.whenStable()
      expect(toggle().checked).toBe(false)
    })

    it('follows the checkbox when the overlay closes the menu', async () => {
      const {fixture, toggle} = renderOnPhone()
      fixture.componentInstance.openMenu()
      await fixture.whenStable()
      toggle().checked = false
      toggle().dispatchEvent(new Event('change'))
      expect(fixture.componentInstance.menuOpen()).toBe(false)
    })
  })
})
