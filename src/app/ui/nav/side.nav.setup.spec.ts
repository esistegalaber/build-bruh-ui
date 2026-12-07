import {Component} from '@angular/core'
import {ComponentFixture, TestBed} from '@angular/core/testing'
import {provideRouter, Router} from '@angular/router'
import {SideNav} from './side.nav'
import {SessionStatus} from '../../core'
import {aUser, anOrganisation} from '../../../testing/data'

@Component({template: ''})
class EmptyPage {
}

describe('SideNav Setup menu', () => {
  let fixture: ComponentFixture<SideNav>
  const el = () => fixture.nativeElement as HTMLElement
  const byTestId = (id: string) => el().querySelector(`[data-testid="${id}"]`) as HTMLElement
  const mainNav = () => el().querySelector('nav[aria-label="Main"]') as HTMLElement
  /** what a sighted user reads: the text without the screen-reader label and the icons */
  const visibleText = (e: Element) => {
    const copy = e.cloneNode(true) as HTMLElement
    copy.querySelectorAll('.sr-only, .material-icons').forEach((n) => n.remove())
    return copy.textContent?.trim()
  }
  /** the top-level entries of Main: the pages and Setup, each by the text of its link or summary */
  const topLevel = () => {
    const menu = mainNav()?.querySelector('ul.menu')
    expect(menu, 'the Main menu (ul.menu)').toBeTruthy()
    return Array.from(menu!.querySelectorAll(':scope > li')).map((li) => visibleText(li.querySelector('a, summary')!))
  }
  /** the Setup submenu, whichever of its elements carries nav-setup */
  const setup = () => {
    const marked = byTestId('nav-setup')
    expect(marked, 'the Setup item (nav-setup)').toBeTruthy()
    const details = (marked.tagName === 'DETAILS' ? marked : marked.closest('details') ?? marked.querySelector('details')) as HTMLDetailsElement | null
    expect(details, 'the Setup <details>').toBeTruthy()
    return details!
  }
  const summary = () => setup().querySelector('summary') as HTMLElement
  const setupLabels = () => Array.from(setup().querySelectorAll('a')).map((a) => visibleText(a))
  const setupLinks = () => Array.from(setup().querySelectorAll('a')).map((a) => a.getAttribute('href'))

  async function render(status: SessionStatus, text = true, url?: string) {
    TestBed.configureTestingModule({imports: [SideNav], providers: [provideRouter([{path: '**', component: EmptyPage}])]})
    if (url) await TestBed.inject(Router).navigateByUrl(url)
    fixture = TestBed.createComponent(SideNav)
    fixture.componentRef.setInput('sideNav', {text})
    fixture.componentRef.setInput('theme', 'light')
    fixture.componentRef.setInput('sessionStatus', status)
    fixture.componentRef.setInput('user', status === 'signedIn' ? aUser() : null)
    fixture.componentRef.setInput('organisations', status === 'signedIn' ? [anOrganisation({login: 'acme'})] : [])
    fixture.componentRef.setInput('activeOrganisation', status === 'signedIn' ? 'acme' : null)
    await fixture.whenStable()
  }

  // TC1
  it('expanded, lists Build Sets, Builds, Deployments and Setup at the top level of Main, and no Home', async () => {
    await render('signedIn')
    expect(topLevel()).toEqual(['Build Sets', 'Builds', 'Deployments', 'Setup'])
    expect(Array.from(mainNav().querySelectorAll('a')).map((a) => a.getAttribute('href'))).not.toContain('/home')
  })

  // TC2
  it('expanded, closed at first, shows Servers, Projects and Tokens once Setup is opened', async () => {
    await render('signedIn')
    expect(setup().open, 'Setup open before it is opened').toBe(false)
    summary().click()
    await fixture.whenStable()
    expect(setup().open, 'Setup open after its summary is clicked').toBe(true)
    expect(setupLabels()).toEqual(['Servers', 'Projects', 'Tokens'])
    expect(setupLinks()).toEqual(['/servers', '/projects', '/tokens'])
    expect(setup().classList.contains('dropdown'), 'a flyout when expanded').toBe(false)
  })

  // TC3
  it.each(['/servers', '/projects', '/tokens'])('has Setup open when the page opens on %s', async (url) => {
    await render('signedIn', true, url)
    expect(setup().open).toBe(true)
  })

  // TC4
  it('collapsed, shows the settings icon with Setup as title and screen-reader label, and opens a flyout listing the three pages', async () => {
    await render('signedIn', false)
    expect(summary().querySelector('.material-icons')?.textContent?.trim()).toBe('settings')
    expect(visibleText(summary())).toBe('')
    const titles = [setup(), summary(), ...Array.from(setup().querySelectorAll<HTMLElement>('[title]'))].map((e) => e.getAttribute('title'))
    expect(titles).toContain('Setup')
    expect(summary().querySelector('.sr-only')?.textContent?.trim()).toBe('Setup')
    expect(setup().classList.contains('dropdown'), 'dropdown').toBe(true)
    expect(setup().classList.contains('dropdown-right'), 'dropdown-right').toBe(true)
    summary().click()
    await fixture.whenStable()
    expect(setup().open, 'the flyout open').toBe(true)
    expect(setupLinks()).toEqual(['/servers', '/projects', '/tokens'])
  })

  // TC5
  it.each([
    {name: 'a page is chosen', close: () => byTestId('nav-servers').click()},
    {name: 'Escape is pressed', close: () => byTestId('nav-servers').dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true}))},
    {name: 'the user clicks outside', close: () => document.body.click()},
  ])('collapsed, closes the open flyout when $name', async ({close}) => {
    await render('signedIn', false)
    summary().click()
    await fixture.whenStable()
    expect(setup().open, 'the flyout open before').toBe(true)
    close()
    await fixture.whenStable()
    expect(setup().open, 'the flyout open after').toBe(false)
  })

  // TC6, TC7
  it.each([
    {name: 'signed out', status: 'signedOut' as const, text: true},
    {name: 'signed out', status: 'signedOut' as const, text: false},
    {name: 'unknown', status: 'unknown' as const, text: true},
    {name: 'unknown', status: 'unknown' as const, text: false},
  ])('shows no page links in Main for a $name session (expanded: $text)', async ({status, text}) => {
    await render(status, text)
    expect(Array.from(el().querySelectorAll('nav[aria-label="Main"] a')).map((a) => a.getAttribute('href')), 'links in Main').toEqual([])
    expect(el().querySelector('nav[aria-label="Main"] summary'), 'a Setup summary in Main').toBeNull()
    expect(byTestId('nav-setup'), 'Setup').toBeNull()
    if (status === 'signedOut') {
      expect(byTestId('nav-sign-in'), 'the Sign in link').toBeTruthy()
      expect(byTestId('nav-sign-in').getAttribute('href')).toBe('/login')
    }
  })

  // TC8 (guard)
  it('links the logo to /home, labelled Build Bruh home', async () => {
    await render('signedIn')
    const logo = el().querySelector('a[aria-label="Build Bruh home"]')
    expect(logo, 'the logo link').toBeTruthy()
    expect(logo!.getAttribute('href')).toBe('/home')
  })

  // TC9
  it('has the test ids of the six pages and Setup, and no nav-home', async () => {
    await render('signedIn')
    for (const id of ['nav-build-sets', 'nav-builds', 'nav-deployments', 'nav-servers', 'nav-projects', 'nav-tokens', 'nav-setup']) {
      expect(byTestId(id), id).toBeTruthy()
    }
    expect(byTestId('nav-home'), 'nav-home').toBeNull()
  })

  // TC10 (guard)
  it('marks the link of the current page, also for a page inside Setup', async () => {
    await render('signedIn')
    const router = TestBed.inject(Router)
    await router.navigateByUrl('/builds')
    await fixture.whenStable()
    expect(byTestId('nav-builds').getAttribute('aria-current')).toBe('page')
    expect(byTestId('nav-servers').hasAttribute('aria-current')).toBe(false)
    await router.navigateByUrl('/servers')
    await fixture.whenStable()
    expect(byTestId('nav-servers').getAttribute('aria-current')).toBe('page')
    expect(byTestId('nav-builds').hasAttribute('aria-current')).toBe(false)
  })
})
