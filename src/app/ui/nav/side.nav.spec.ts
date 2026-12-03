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
    await render(true)
    expect(el().textContent).toContain('Build Bruh')
    const labels = ['nav-home', 'nav-build-sets', 'nav-builds', 'nav-deployments', 'nav-servers', 'nav-projects', 'nav-labels']
      .map((id) => byTestId(id).querySelector('span:last-child')?.textContent?.trim())
    expect(labels).toEqual(['Home', 'Build Sets', 'Builds', 'Deployments', 'Servers', 'Projects', 'Labels'])
    expect(el().querySelectorAll('.sr-only')).toHaveLength(0)
  })

  it('collapsed, shows only icons and keeps the labels for screen readers', async () => {
    await render(false)
    expect(el().textContent).not.toContain('Build Bruh')
    expect(byTestId('nav-builds').querySelector('.sr-only')?.textContent).toBe('Builds')
    expect(byTestId('nav-builds').getAttribute('title')).toBe('Builds')
    expect(byTestId('side-nav-toggle').getAttribute('aria-expanded')).toBe('false')
    expect(byTestId('side-nav-toggle').getAttribute('aria-label')).toBe('Expand the menu')
  })

  it('marks the link of the current page', async () => {
    await render()
    await TestBed.inject(Router).navigateByUrl('/builds')
    await fixture.whenStable()
    expect(byTestId('nav-builds').getAttribute('aria-current')).toBe('page')
    expect(byTestId('nav-home').hasAttribute('aria-current')).toBe(false)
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
    await render()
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

  // TC5 (guard)
  it('keeps exactly the seven pages in the Main navigation, in order', async () => {
    await render(true)
    const main = el().querySelector('nav[aria-label="Main"]') as HTMLElement
    const labels = Array.from(main.querySelectorAll('a')).map((a) => a.querySelector('span:last-child')?.textContent?.trim())
    expect(labels).toEqual(['Home', 'Build Sets', 'Builds', 'Deployments', 'Servers', 'Projects', 'Labels'])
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

  describe('licence and source footer', () => {
    const LICENSE = 'https://github.com/esistegalaber/build-bruh-ui/blob/main/LICENSE'
    const UI_SOURCE = 'https://github.com/esistegalaber/build-bruh-ui'
    const API_SOURCE = 'https://github.com/esistegalaber/build-bruh-api'
    const link = (href: string) => el().querySelector(`a[href="${href}"]`) as HTMLElement | null
    /** what a sighted user reads: the text without the screen-reader label and the icon */
    const visibleText = (a: HTMLElement | null) => {
      const copy = a?.cloneNode(true) as HTMLElement | undefined
      copy?.querySelectorAll('.sr-only, .material-icons').forEach((n) => n.remove())
      return copy?.textContent?.trim()
    }

    // TC1
    it('expanded, shows AGPL-3.0 and links to the source of the UI and the API', async () => {
      await render(true)
      for (const {href, text, name} of [
        {href: LICENSE, text: 'AGPL-3.0', name: undefined},
        {href: UI_SOURCE, text: 'UI', name: 'UI source code'},
        {href: API_SOURCE, text: 'API', name: 'API source code'},
      ]) {
        const a = link(href)
        expect(a, href).not.toBeNull()
        expect(visibleText(a), href).toBe(text)
        if (name) expect(a?.getAttribute('aria-label'), href).toBe(name)
      }
    })

    // TC2
    it('collapsed, keeps the same links as icons with a title and a screen-reader label', async () => {
      await render(false)
      const expected = [
        {href: LICENSE, label: 'License: AGPL-3.0'},
        {href: UI_SOURCE, label: 'UI source code'},
        {href: API_SOURCE, label: 'API source code'},
      ]
      for (const {href, label} of expected) {
        const a = link(href)
        expect(a, href).not.toBeNull()
        expect(a?.getAttribute('title'), href).toBe(label)
        expect(a?.querySelector('.sr-only')?.textContent?.trim(), href).toBe(label)
        expect(a?.querySelector('.material-icons'), href).not.toBeNull()
        expect(visibleText(a), href).toBe('')
      }
    })

    // TC3
    it.each([true, false])('opens all three links in a new tab, noopener (expanded: %s)', async (text) => {
      await render(text)
      for (const href of [LICENSE, UI_SOURCE, API_SOURCE]) {
        const a = link(href)
        expect(a, href).not.toBeNull()
        expect(a?.getAttribute('target'), href).toBe('_blank')
        expect(a?.getAttribute('rel'), href).toContain('noopener')
      }
    })
  })
})
