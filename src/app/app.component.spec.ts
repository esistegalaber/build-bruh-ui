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
import {organisationSwitched} from './core/state/session/session.actions'
import {aUser, anOrganisation} from '../testing/data'

describe('AppComponent', () => {
  const NO_ALERT: IAlert = {type: '', heading: '', message: ''}
  const SIGNED_OUT: SessionState = {status: 'signedOut', user: null, organisations: [], activeOrganisation: null}
  const SIGNED_IN: SessionState = {status: 'signedIn', user: aUser(), organisations: [], activeOrganisation: null}

  function render(alert: IAlert = NO_ALERT, session: SessionState = SIGNED_OUT) {
    TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [
        provideRouter([]),
        provideMockStore({initialState: {alert, nav: {sidenav: {text: true}}, session}})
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
    {name: 'a signed-out visitor', session: SIGNED_OUT, shown: 'nav-sign-in', hidden: 'nav-user'},
    {name: 'a signed-in user', session: {status: 'signedIn', user: aUser(), organisations: [], activeOrganisation: null} as SessionState, shown: 'nav-user', hidden: 'nav-sign-in'},
    {name: 'a pending session', session: {status: 'unknown', user: null, organisations: [], activeOrganisation: null} as SessionState, shown: null, hidden: 'nav-user'},
  ])('shows the session from the store in the side nav for $name', ({session, shown, hidden}) => {
    const {byTestId} = render(NO_ALERT, session)
    if (shown) expect(byTestId(shown)).toBeTruthy()
    expect(byTestId(hidden)).toBeNull()
  })

  // TC6
  it('shows the active organisation from the store and dispatches the switch when another is clicked', () => {
    const organisations = [anOrganisation({login: 'Alpha'}), anOrganisation({login: 'zeta-org'})]
    const {fixture, dispatched, byTestId} = render(NO_ALERT,
      {status: 'signedIn', user: aUser({organisations}), organisations, activeOrganisation: 'Alpha'})
    expect(byTestId('nav-organisation-trigger'), 'the dropdown trigger').toBeTruthy()
    expect(byTestId('nav-organisation-trigger').textContent).toContain('Alpha')
    const options = Array.from(fixture.nativeElement.querySelectorAll('[data-testid="nav-organisation-option"]')) as HTMLElement[]
    expect(options, 'the options').toHaveLength(2)
    options[1].click()
    expect(dispatched).toHaveBeenCalledWith(organisationSwitched({login: 'zeta-org'}))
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

    function renderOnPhone() {
      TestBed.configureTestingModule({
        imports: [AppComponent],
        providers: [provideRouter([{path: '**', children: []}]), provideMockStore({initialState: {alert: NO_ALERT, nav: {sidenav: {text: false}}, session: SIGNED_IN}})]
      })
      const fixture = TestBed.createComponent(AppComponent)
      fixture.detectChanges()
      const byTestId = (id: string) => fixture.nativeElement.querySelector(`[data-testid="${id}"]`) as HTMLElement
      const toggle = () => fixture.nativeElement.querySelector('#nav-drawer') as HTMLInputElement
      return {fixture, byTestId, toggle}
    }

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
