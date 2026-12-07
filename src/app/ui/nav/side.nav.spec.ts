import {Component} from '@angular/core'
import {ComponentFixture, TestBed} from '@angular/core/testing'
import {provideRouter, Router} from '@angular/router'
import {SideNav} from './side.nav'
import {Theme} from '../../core/theme.service'
import {IOrganisation, IUser, SessionStatus} from '../../core'
import {aUser, anOrganisation} from '../../../testing/data'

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
                        session: { status: SessionStatus, user: IUser | null } = {status: 'signedOut', user: null},
                        organisations: { list: IOrganisation[], active: string | null } = {list: [], active: null}) {
    TestBed.configureTestingModule({
      imports: [SideNav],
      providers: [provideRouter([{path: '**', component: EmptyPage}])]
    })
    fixture = TestBed.createComponent(SideNav)
    fixture.componentRef.setInput('sideNav', {text})
    fixture.componentRef.setInput('theme', theme)
    fixture.componentRef.setInput('sessionStatus', session.status)
    fixture.componentRef.setInput('user', session.user)
    fixture.componentRef.setInput('organisations', organisations.list)
    fixture.componentRef.setInput('activeOrganisation', organisations.active)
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

  describe('sign in link', () => {
    const signIn = () => byTestId('nav-sign-in')

    // TC4
    it('expanded, links to /login with the text Sign in, outside the Main navigation', async () => {
      await render(true)
      expect(signIn(), 'the Sign in link').toBeTruthy()
      expect(signIn().tagName).toBe('A')
      expect(signIn().getAttribute('href')).toBe('/login')
      expect(signIn().textContent).toContain('Sign in')
      expect(signIn().closest('nav[aria-label="Main"]')).toBeNull()
      expect(Array.from(el().querySelectorAll('nav[aria-label="Main"] a')).map((a) => a.getAttribute('href')))
        .not.toContain('/login')
    })

    // TC4
    it('collapsed, shows an icon with the title and the screen-reader label Sign in', async () => {
      await render(false)
      expect(signIn(), 'the Sign in link').toBeTruthy()
      expect(signIn().getAttribute('href')).toBe('/login')
      expect(signIn().getAttribute('title')).toBe('Sign in')
      expect(signIn().querySelector('.sr-only')?.textContent?.trim()).toBe('Sign in')
      expect(signIn().querySelector('.material-icons')).not.toBeNull()
    })

    // TC4
    it('reports that a page was chosen when clicked', async () => {
      await render(true)
      let navigated = 0
      fixture.componentInstance.navigated.subscribe(() => navigated++)
      expect(signIn(), 'the Sign in link').toBeTruthy()
      signIn().click()
      expect(navigated).toBe(1)
    })
  })

  describe('signed-in user', () => {
    const userBlock = () => byTestId('nav-user')
    const avatar = () => userBlock().querySelector('img')
    const person = () => Array.from(userBlock().querySelectorAll('.material-icons')).find((i) => i.textContent?.trim() === 'person')
    /** what a sighted user reads: the text without the screen-reader label and the icons */
    const visibleText = (e: HTMLElement) => {
      const copy = e.cloneNode(true) as HTMLElement
      copy.querySelectorAll('.sr-only, .material-icons').forEach((n) => n.remove())
      return copy.textContent?.trim()
    }
    const signedIn = (user: IUser) => ({status: 'signedIn' as const, user})

    // TC5
    it('expanded, shows the name and the avatar in place of Sign in', async () => {
      await render(true, 'light', signedIn(aUser({name: 'The Octocat', login: 'octocat', avatarUrl: 'https://avatars.githubusercontent.com/u/583231'})))
      expect(userBlock(), 'the user block').toBeTruthy()
      expect(userBlock().textContent).toContain('The Octocat')
      expect(avatar(), 'the avatar image').toBeTruthy()
      expect(avatar()?.getAttribute('src')).toBe('https://avatars.githubusercontent.com/u/583231')
      expect(byTestId('nav-sign-in'), 'the Sign in link').toBeNull()
    })

    // TC5
    it('expanded, shows the login when the user has no name', async () => {
      await render(true, 'light', signedIn(aUser({name: null, login: 'octocat'})))
      expect(userBlock(), 'the user block').toBeTruthy()
      expect(userBlock().textContent).toContain('octocat')
      expect(byTestId('nav-sign-in'), 'the Sign in link').toBeNull()
    })

    // TC6
    it('collapsed, shows only the avatar, with the name as title and screen-reader text', async () => {
      await render(false, 'light', signedIn(aUser({name: 'The Octocat', login: 'octocat'})))
      expect(userBlock(), 'the user block').toBeTruthy()
      expect(avatar(), 'the avatar image').toBeTruthy()
      expect(visibleText(userBlock())).toBe('')
      const titled = [userBlock(), ...Array.from(userBlock().querySelectorAll<HTMLElement>('[title]'))]
        .map((e) => e.getAttribute('title'))
      expect(titled).toContain('The Octocat')
      expect(userBlock().querySelector('.sr-only')?.textContent?.trim()).toBe('The Octocat')
      expect(byTestId('nav-sign-in'), 'the Sign in link').toBeNull()
    })

    // TC7
    it('shows the person icon when the user has no avatar', async () => {
      await render(true, 'light', signedIn(aUser({name: 'The Octocat', avatarUrl: null})))
      expect(userBlock(), 'the user block').toBeTruthy()
      expect(avatar(), 'the avatar image').toBeNull()
      expect(person(), 'the person icon').toBeTruthy()
      expect(userBlock().textContent).toContain('The Octocat')
    })

    // TC7
    it('shows the person icon in place of an avatar that does not load', async () => {
      await render(true, 'light', signedIn(aUser({name: 'The Octocat', avatarUrl: 'https://avatars.githubusercontent.com/u/0'})))
      expect(userBlock(), 'the user block').toBeTruthy()
      expect(avatar(), 'the avatar image').toBeTruthy()
      expect(person(), 'the person icon before the error').toBeFalsy()
      avatar()?.dispatchEvent(new Event('error'))
      await fixture.whenStable()
      expect(avatar(), 'the avatar image after the error').toBeNull()
      expect(person(), 'the person icon').toBeTruthy()
    })

    // TC8
    it.each([true, false])('shows neither the user nor Sign in while the session is unknown (expanded: %s)', async (text) => {
      await render(text, 'light', {status: 'unknown', user: null})
      expect(byTestId('nav-user'), 'the user block').toBeNull()
      expect(byTestId('nav-sign-in'), 'the Sign in link').toBeNull()
    })

    // TC9 (guard)
    it('shows the Sign in link to /login for a signed-out visitor, and no user', async () => {
      await render(true, 'light', {status: 'signedOut', user: null})
      expect(byTestId('nav-sign-in'), 'the Sign in link').toBeTruthy()
      expect(byTestId('nav-sign-in').getAttribute('href')).toBe('/login')
      expect(byTestId('nav-user'), 'the user block').toBeNull()
    })
  })

  describe('organisation switcher', () => {
    const alpha = () => anOrganisation({login: 'Alpha', avatarUrl: 'https://avatars.githubusercontent.com/u/1'})
    const zeta = () => anOrganisation({login: 'zeta-org', avatarUrl: 'https://avatars.githubusercontent.com/u/2'})
    const both = (active: string | null = 'zeta-org') => ({list: [alpha(), zeta()], active})
    const signedIn = () => ({status: 'signedIn' as const, user: aUser()})
    const switcher = () => byTestId('nav-organisation')
    const trigger = () => byTestId('nav-organisation-trigger')
    const options = () => Array.from(el().querySelectorAll<HTMLElement>('[data-testid="nav-organisation-option"]'))
    /** what a sighted user reads: the text without the screen-reader label and the icons */
    const visibleText = (e: HTMLElement) => {
      const copy = e.cloneNode(true) as HTMLElement
      copy.querySelectorAll('.sr-only, .material-icons').forEach((n) => n.remove())
      return copy.textContent?.trim()
    }

    // TC6
    it('expanded, shows the avatar and the login of the active organisation', async () => {
      await render(true, 'light', signedIn(), both('zeta-org'))
      expect(trigger(), 'the dropdown trigger').toBeTruthy()
      expect(visibleText(trigger())).toBe('zeta-org')
      expect(trigger().querySelector('img')?.getAttribute('src')).toBe('https://avatars.githubusercontent.com/u/2')
    })

    // TC6
    it('lists all organisations in its dropdown, with only the active one marked', async () => {
      await render(true, 'light', signedIn(), both('zeta-org'))
      expect(options().map((o) => o.textContent?.trim())).toEqual(['Alpha', 'zeta-org'])
      expect(options().map((o) => o.getAttribute('aria-current'))).toEqual([null, 'true'])
    })

    // TC6
    it('reports the login of the organisation clicked in the dropdown', async () => {
      await render(true, 'light', signedIn(), both('zeta-org'))
      const chosen: string[] = []
      fixture.componentInstance.organisationSelected.subscribe((login) => chosen.push(login))
      expect(options(), 'the options').toHaveLength(2)
      options()[0].click()
      expect(chosen).toEqual(['Alpha'])
    })

    // TC7
    it('collapsed, shows only the avatar, with the login as title and screen-reader text', async () => {
      await render(false, 'light', signedIn(), both('zeta-org'))
      expect(trigger(), 'the dropdown trigger').toBeTruthy()
      expect(trigger().querySelector('img')?.getAttribute('src')).toBe('https://avatars.githubusercontent.com/u/2')
      expect(visibleText(trigger())).toBe('')
      const titled = [trigger(), ...Array.from(trigger().querySelectorAll<HTMLElement>('[title]'))]
        .map((e) => e.getAttribute('title'))
      expect(titled).toContain('zeta-org')
      expect(trigger().querySelector('.sr-only')?.textContent?.trim()).toBe('zeta-org')
    })

    // TC7
    it('collapsed, shows an icon instead of the avatar when the organisation has none', async () => {
      await render(false, 'light', signedIn(), {list: [alpha(), anOrganisation({login: 'zeta-org', avatarUrl: null})], active: 'zeta-org'})
      expect(trigger(), 'the dropdown trigger').toBeTruthy()
      expect(trigger().querySelector('img')).toBeNull()
      expect(trigger().querySelector('.material-icons'), 'the icon').not.toBeNull()
      expect(trigger().querySelector('.sr-only')?.textContent?.trim()).toBe('zeta-org')
    })

    // TC8
    it('shows a muted No organisation, and no dropdown, for a signed-in user without organisations', async () => {
      await render(true, 'light', signedIn(), {list: [], active: null})
      expect(switcher(), 'the switcher').toBeTruthy()
      expect(switcher().textContent?.trim()).toBe('No organisation')
      expect(trigger(), 'the dropdown trigger').toBeNull()
      expect(options()).toHaveLength(0)
    })

    // TC8
    it.each([
      {name: 'signed out', status: 'signedOut' as const},
      {name: 'still loading', status: 'unknown' as const},
    ])('shows no switcher when $name', async ({status}) => {
      await render(true, 'light', signedIn(), both('Alpha'))
      expect(switcher(), 'the switcher while signed in').toBeTruthy()
      fixture.componentRef.setInput('sessionStatus', status)
      fixture.componentRef.setInput('user', null)
      await fixture.whenStable()
      expect(switcher(), 'the switcher').toBeNull()
      expect(trigger(), 'the dropdown trigger').toBeNull()
      expect(el().textContent).not.toContain('No organisation')
      expect(options()).toHaveLength(0)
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
})
