import {Component} from '@angular/core'
import {ComponentFixture, TestBed} from '@angular/core/testing'
import {provideRouter} from '@angular/router'
import {TopBar} from './top.bar'
import {IOrganisation, IUser, SessionStatus} from '../../core'
import {aUser, anOrganisation} from '../../../testing/data'

@Component({template: ''})
class EmptyPage {
}

describe('TopBar', () => {
  let fixture: ComponentFixture<TopBar>
  const el = () => fixture.nativeElement as HTMLElement
  const byTestId = (id: string) => el().querySelector(`[data-testid="${id}"]`) as HTMLElement
  const topBar = () => byTestId('top-bar')
  const trigger = () => byTestId('nav-organisation-trigger')
  const options = () => Array.from(el().querySelectorAll<HTMLElement>('[data-testid="nav-organisation-option"]'))
  /** what a sighted user reads: the text without the screen-reader label and the icons */
  const visibleText = (e: HTMLElement) => {
    const copy = e.cloneNode(true) as HTMLElement
    copy.querySelectorAll('.sr-only, .material-icons').forEach((n) => n.remove())
    return copy.textContent?.trim()
  }

  const alpha = () => anOrganisation({login: 'Alpha', avatarUrl: 'https://avatars.githubusercontent.com/u/1'})
  const zeta = () => anOrganisation({login: 'zeta-org', avatarUrl: 'https://avatars.githubusercontent.com/u/2'})

  const signOutButton = () => byTestId('nav-sign-out')

  async function render(status: SessionStatus, organisations: IOrganisation[] = [], active: string | null = null, user: IUser | null = aUser()) {
    TestBed.configureTestingModule({imports: [TopBar], providers: [provideRouter([{path: '**', component: EmptyPage}])]})
    fixture = TestBed.createComponent(TopBar)
    fixture.componentRef.setInput('sessionStatus', status)
    fixture.componentRef.setInput('organisations', organisations)
    fixture.componentRef.setInput('activeOrganisation', active)
    fixture.componentRef.setInput('user', user)
    await fixture.whenStable()
  }

  // TC1
  it.each([
    {name: 'signed out', status: 'signedOut' as const},
    {name: 'still loading', status: 'unknown' as const},
  ])('shows one menu button with the active organisation while signed in, and no menu when $name', async ({status}) => {
    await render('signedIn', [alpha(), zeta()], 'zeta-org')
    expect(topBar(), 'the top bar').toBeTruthy()
    expect(trigger(), 'the menu button').toBeTruthy()
    expect(topBar().contains(trigger()), 'the button inside the top bar').toBe(true)
    expect(visibleText(trigger())).toBe('zeta-org')
    expect(trigger().querySelector('img')?.getAttribute('src')).toBe('https://avatars.githubusercontent.com/u/2')
    expect(el().querySelectorAll('[data-testid="nav-organisation-trigger"]'), 'menu buttons').toHaveLength(1)
    expect(topBar().querySelectorAll('.dropdown'), 'dropdowns in the top bar').toHaveLength(1)

    fixture.componentRef.setInput('sessionStatus', status)
    await fixture.whenStable()
    expect(topBar(), 'the top bar').toBeTruthy()
    expect(trigger(), 'the menu button').toBeNull()
    expect(topBar().querySelectorAll('.dropdown'), 'dropdowns in the top bar').toHaveLength(0)
    expect(options()).toHaveLength(0)
    expect(el().textContent).not.toContain('No organisation')
  })

  // TC5: the button stays for a signed-in user without organisations
  it('shows the menu button with a muted No organisation in its dropdown for a signed-in user without organisations', async () => {
    await render('signedIn', [], null, aUser({name: 'The Octocat', avatarUrl: 'https://avatars.githubusercontent.com/u/583231'}))
    expect(topBar(), 'the top bar').toBeTruthy()
    expect(trigger(), 'the menu button').toBeTruthy()
    expect(topBar().contains(trigger()), 'the button inside the top bar').toBe(true)
    expect(trigger().querySelector('img')?.getAttribute('src')).toBe('https://avatars.githubusercontent.com/u/583231')
    expect(topBar().querySelectorAll('.dropdown'), 'dropdowns in the top bar').toHaveLength(1)
    expect(trigger().closest('.dropdown')!.textContent).toContain('No organisation')
    expect(options()).toHaveLength(0)
  })

  // TC1 (sign-out): the user and Sign out are in the same single dropdown
  it.each([
    {name: 'signed out', status: 'signedOut' as const},
    {name: 'still loading', status: 'unknown' as const},
  ])('shows the name and Sign out in the one dropdown while signed in, and none when $name', async ({status}) => {
    await render('signedIn', [alpha(), zeta()], 'Alpha', aUser({name: 'The Octocat', login: 'octocat'}))
    expect(topBar(), 'the top bar').toBeTruthy()
    expect(trigger(), 'the menu button').toBeTruthy()
    expect(trigger().tagName).toBe('BUTTON')
    const dropdown = trigger().closest('.dropdown') as HTMLElement
    expect(dropdown, 'the dropdown').toBeTruthy()
    expect(dropdown.textContent).toContain('The Octocat')
    expect(signOutButton(), 'the Sign out item').toBeTruthy()
    expect(dropdown.contains(signOutButton()), 'Sign out in the dropdown').toBe(true)
    expect(signOutButton().tagName).toBe('BUTTON')
    expect(signOutButton().textContent).toContain('Sign out')

    fixture.componentRef.setInput('sessionStatus', status)
    await fixture.whenStable()
    expect(topBar(), 'the top bar').toBeTruthy()
    expect(trigger(), 'the menu button').toBeNull()
    expect(signOutButton(), 'the Sign out item').toBeNull()
    expect(el().textContent).not.toContain('The Octocat')
    expect(el().textContent).not.toContain('Sign out')
  })
})
