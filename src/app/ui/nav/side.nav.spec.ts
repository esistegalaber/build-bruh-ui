import {Component} from '@angular/core'
import {ComponentFixture, TestBed} from '@angular/core/testing'
import {provideRouter, Router} from '@angular/router'
import {SideNav} from './side.nav'
import {Theme} from '../../core/theme.service'
import {IUser, SessionStatus} from '../../core'
import {aUser} from '../../../testing/data'

@Component({template: ''})
class EmptyPage {
}

describe('SideNav', () => {
  let fixture: ComponentFixture<SideNav>
  const el = () => fixture.nativeElement as HTMLElement
  const byTestId = (id: string) => el().querySelector(`[data-testid="${id}"]`) as HTMLElement

  const SIGNED_IN = {status: 'signedIn' as const, user: aUser()}

  /** the session as the store holds it; the nav of a signed-out visitor unless a test says otherwise */
  async function render(text = true, theme: Theme = 'light',
                        session: { status: SessionStatus, user: IUser | null } = {status: 'signedOut', user: null}) {
    TestBed.configureTestingModule({
      imports: [SideNav],
      providers: [provideRouter([{path: '**', component: EmptyPage}])]
    })
    fixture = TestBed.createComponent(SideNav)
    fixture.componentRef.setInput('sideNav', {text})
    fixture.componentRef.setInput('theme', theme)
    fixture.componentRef.setInput('sessionStatus', session.status)
    // The side nav takes no user any more, and must show none. Set as a plain property so that this holds
    // whether or not it still has a `user` input.
    Object.assign(fixture.componentInstance, {user: session.user})
    await fixture.whenStable()
  }

  it('shows the logo text and a label for every page', async () => {
    await render(true, 'light', SIGNED_IN)
    expect(el().textContent).toContain('Build Bruh')
    const labels = ['nav-build-sets', 'nav-builds', 'nav-deployments', 'nav-servers', 'nav-projects', 'nav-tokens']
      .map((id) => byTestId(id).querySelector('span:last-child')?.textContent?.trim())
    expect(labels).toEqual(['Build Sets', 'Builds', 'Deployments', 'Servers', 'Projects', 'Tokens'])
    expect(byTestId('nav-home'), 'the Home entry').toBeNull()
    expect(el().querySelectorAll('.sr-only')).toHaveLength(0)
  })

  it('collapsed, shows only icons and keeps the labels for screen readers', async () => {
    await render(false, 'light', SIGNED_IN)
    expect(el().textContent).not.toContain('Build Bruh')
    expect(byTestId('nav-builds').querySelector('.sr-only')?.textContent).toBe('Builds')
    expect(byTestId('nav-builds').getAttribute('title')).toBe('Builds')
    expect(byTestId('side-nav-toggle').getAttribute('aria-expanded')).toBe('false')
    expect(byTestId('side-nav-toggle').getAttribute('aria-label')).toBe('Expand the menu')
  })

  it('marks the link of the current page', async () => {
    await render(true, 'light', SIGNED_IN)
    await TestBed.inject(Router).navigateByUrl('/builds')
    await fixture.whenStable()
    expect(byTestId('nav-builds').getAttribute('aria-current')).toBe('page')
    expect(byTestId('nav-build-sets').hasAttribute('aria-current')).toBe(false)
    expect(byTestId('nav-home'), 'the Home entry').toBeNull()
  })

  it('asks to toggle the labels', async () => {
    await render(true)
    const toggled = vi.fn()
    fixture.componentInstance.toggleLabels.subscribe(toggled)
    expect(byTestId('side-nav-toggle').getAttribute('aria-expanded')).toBe('true')
    byTestId('side-nav-toggle').click()
    expect(toggled).toHaveBeenCalledTimes(1)
  })

  it('shows the current theme as pressed and reports a newly chosen one', async () => {
    await render(true, 'lagoon')
    expect(['light', 'dark', 'lagoon'].map((t) => byTestId(`theme-${t}`).getAttribute('aria-pressed')))
      .toEqual(['false', 'false', 'true'])
    const chosen: Theme[] = []
    fixture.componentInstance.themeSelected.subscribe((t) => chosen.push(t))
    byTestId('theme-dark').click()
    expect(chosen).toEqual(['dark'])
  })

  it('labels the theme buttons when collapsed', async () => {
    await render(false)
    expect(byTestId('theme-dark').getAttribute('aria-label')).toBe('Dark')
  })

  it('reports a chosen page and the close button of the slide-out menu', async () => {
    await render(true, 'light', SIGNED_IN)
    let navigated = 0, closed = 0
    fixture.componentInstance.navigated.subscribe(() => navigated++)
    fixture.componentInstance.closeMenu.subscribe(() => closed++)
    byTestId('nav-builds').click()
    byTestId('drawer-close').click()
    expect(navigated).toBe(1)
    expect(closed).toBe(1)
    expect(byTestId('drawer-close').getAttribute('aria-label')).toBe('Close the menu')
  })

  it('moves the focus onto its close button', async () => {
    await render()
    fixture.componentInstance.focusClose()
    expect(document.activeElement).toBe(byTestId('drawer-close'))
  })

  describe('logo', () => {
    const homeLink = () => el().querySelector('a[aria-label="Build Bruh home"]') as HTMLElement

    // TC1
    it('expanded, shows the logo SVG and the text Build Bruh in the home link, and no inventory_2 icon', async () => {
      await render(true)
      expect(homeLink(), 'the home link').toBeTruthy()
      expect(homeLink().querySelector('svg'), 'the logo SVG').toBeTruthy()
      expect(homeLink().textContent).not.toContain('inventory_2')
      expect(homeLink().textContent).toContain('Build Bruh')
    })

    // TC2
    it('collapsed, shows the logo SVG and no Build Bruh text in the home link', async () => {
      await render(false)
      expect(homeLink(), 'the home link').toBeTruthy()
      expect(homeLink().querySelector('svg'), 'the logo SVG').toBeTruthy()
      expect(homeLink().textContent).not.toContain('Build Bruh')
      expect(homeLink().textContent).not.toContain('inventory_2')
    })

    // TC3
    it('labels the home link Build Bruh home and hides the logo SVG from screen readers', async () => {
      await render(true)
      expect(homeLink().getAttribute('aria-label')).toBe('Build Bruh home')
      const svg = homeLink().querySelector('svg')
      expect(svg, 'the logo SVG').toBeTruthy()
      expect(svg!.getAttribute('aria-hidden')).toBe('true')
    })
  })

  // data-contract-copy TC2
  it('has no Labels item in the Main navigation', async () => {
    await render(true)
    const main = el().querySelector('nav[aria-label="Main"]') as HTMLElement
    expect(byTestId('nav-labels'), 'the Labels item').toBeNull()
    expect(Array.from(main.querySelectorAll('a')).map((a) => a.getAttribute('href'))).not.toContain('/labels')
    expect(Array.from(main.querySelectorAll('a')).map((a) => a.textContent)).not.toContainEqual(expect.stringContaining('Labels'))
  })

  // TC5 (guard)
  it('keeps exactly the six pages in the Main navigation, in order, the last three inside Setup', async () => {
    await render(true, 'light', SIGNED_IN)
    const main = el().querySelector('nav[aria-label="Main"]') as HTMLElement
    const labels = Array.from(main.querySelectorAll('a')).map((a) => a.querySelector('span:last-child')?.textContent?.trim())
    expect(labels).toEqual(['Build Sets', 'Builds', 'Deployments', 'Servers', 'Projects', 'Tokens'])
  })

  // TC5 (sign-out)
  it.each([
    {name: 'signed in', session: {status: 'signedIn' as const, user: aUser({name: 'The Octocat', login: 'octocat'})}},
    {name: 'signed out', session: {status: 'signedOut' as const, user: null}},
    {name: 'unknown', session: {status: 'unknown' as const, user: null}},
  ])('shows no user and no Sign in link when the session is $name', async ({session}) => {
    await render(true, 'light', session)
    expect(byTestId('nav-user'), 'the user block').toBeNull()
    expect(byTestId('nav-sign-in'), 'the Sign in link').toBeNull()
    expect(el().textContent).not.toContain('Sign in')
    expect(el().textContent).not.toContain('The Octocat')
    expect(el().querySelector('a[href="/login"]'), 'a link to /login').toBeNull()
  })

  describe('no organisation switcher', () => {
    // TC7
    it.each([true, false])('shows no organisation switcher to a signed-in user (expanded: %s)', async (text) => {
      await render(text, 'light', {status: 'signedIn', user: aUser()})
      expect(byTestId('nav-user'), 'the user block').toBeNull()
      expect(byTestId('nav-organisation-trigger'), 'the dropdown trigger').toBeNull()
      expect(el().querySelectorAll('[data-testid="nav-organisation-option"]')).toHaveLength(0)
      expect(el().textContent).not.toContain('No organisation')
    })
  })

  describe('no licence and source footer', () => {
    const LICENSE = 'https://github.com/esistegalaber/build-bruh-ui/blob/main/LICENSE'
    const UI_SOURCE = 'https://github.com/esistegalaber/build-bruh-ui'
    const API_SOURCE = 'https://github.com/esistegalaber/build-bruh-api'

    // TC1
    it.each([true, false])('links to neither the licence nor the source, and shows no AGPL-3.0 (expanded: %s)', async (text) => {
      await render(text)
      for (const href of [LICENSE, UI_SOURCE, API_SOURCE]) {
        expect(el().querySelector(`a[href="${href}"]`), href).toBeNull()
      }
      expect(el().textContent).not.toContain('AGPL-3.0')
      expect(el().querySelector('[title*="AGPL-3.0"]'), 'a title naming AGPL-3.0').toBeNull()
    })
  })

  describe('docs link', () => {
    const DOCS = 'https://docs.build-bruh.org'
    /** the link named "Docs": its name is its text without the aria-hidden icon */
    const docsLink = () => Array.from(el().querySelectorAll('a')).find((a) => {
      const name = Array.from(a.childNodes)
        .filter((n) => !(n instanceof HTMLElement && n.getAttribute('aria-hidden') === 'true'))
        .map((n) => n.textContent).join('').trim()
      return name === 'Docs'
    }) as HTMLAnchorElement | undefined

    // TC1 (task 05-docs-link)
    it('links a signed-in user to the docs in a new tab', async () => {
      await render(true, 'light', SIGNED_IN)
      const link = docsLink()
      expect(link, 'the Docs link').toBeTruthy()
      expect(link!.getAttribute('href')).toBe(DOCS)
      expect(link!.getAttribute('target')).toBe('_blank')
      expect(link!.getAttribute('rel')).toContain('noopener')
    })

    // TC2 (task 05-docs-link)
    it('links a signed-out visitor to the docs too', async () => {
      await render(true, 'light', {status: 'signedOut', user: null})
      const link = docsLink()
      expect(link, 'the Docs link').toBeTruthy()
      expect(link!.getAttribute('href')).toBe(DOCS)
      expect(link!.getAttribute('target')).toBe('_blank')
      expect(link!.getAttribute('rel')).toContain('noopener')
    })

    // TC3 (task 05-docs-link)
    it('collapsed, keeps the Docs name as a title and a screen-reader label', async () => {
      await render(false, 'light', SIGNED_IN)
      const link = docsLink()
      expect(link, 'the Docs link').toBeTruthy()
      expect(link!.getAttribute('title')).toBe('Docs')
      expect(link!.querySelector('.sr-only')?.textContent?.trim()).toBe('Docs')
    })
  })
})
