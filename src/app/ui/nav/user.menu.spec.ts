import {ComponentFixture, TestBed} from '@angular/core/testing'
import {UserMenu} from './user.menu'
import {IOrganisation, IUser} from '../../core'
import {aUser, anOrganisation} from '../../../testing/data'

/** The top bar's one menu: the active organisation as the button; the user, the organisations and Sign out in the dropdown. */
describe('UserMenu', () => {
  let fixture: ComponentFixture<UserMenu>
  const el = () => fixture.nativeElement as HTMLElement
  const byTestId = (id: string) => el().querySelector(`[data-testid="${id}"]`) as HTMLElement
  const trigger = () => byTestId('nav-organisation-trigger')
  const userSection = () => byTestId('nav-user')
  const signOutButton = () => byTestId('nav-sign-out')
  const options = () => Array.from(el().querySelectorAll<HTMLElement>('[data-testid="nav-organisation-option"]'))
  const icon = (parent: HTMLElement, name: string) => Array.from(parent.querySelectorAll('.material-icons')).find((i) => i.textContent?.trim() === name)
  /** what the dropdown shows, without the button that opens it */
  const dropdownText = () => {
    const copy = trigger().closest('.dropdown')!.cloneNode(true) as HTMLElement
    copy.querySelector('[data-testid="nav-organisation-trigger"]')!.remove()
    return copy.textContent!.replace(/\s+/g, ' ').trim()
  }

  const alpha = (avatarUrl: string | null = 'https://avatars.githubusercontent.com/u/1') => anOrganisation({login: 'Alpha', avatarUrl})
  const zeta = () => anOrganisation({login: 'zeta-org', avatarUrl: null})

  async function render(user: IUser, organisations: IOrganisation[] = [], active: string | null = null) {
    TestBed.configureTestingModule({imports: [UserMenu]})
    fixture = TestBed.createComponent(UserMenu)
    fixture.componentRef.setInput('user', user)
    fixture.componentRef.setInput('organisations', organisations)
    fixture.componentRef.setInput('activeOrganisation', active)
    await fixture.whenStable()
  }

  // TC2
  it('shows the user first, then the organisations with the active one marked, then Sign out', async () => {
    await render(aUser({name: 'The Octocat', login: 'octocat'}), [alpha(), zeta()], 'zeta-org')
    expect(trigger(), 'the menu button').toBeTruthy()
    expect(userSection(), 'the user').toBeTruthy()
    expect(signOutButton(), 'Sign out').toBeTruthy()
    expect(options().map((o) => o.textContent?.trim())).toEqual(['Alpha', 'zeta-org'])
    expect(options().map((o) => o.getAttribute('aria-current')), 'only the active one marked').toEqual([null, 'true'])
    const text = dropdownText()
    const positions = ['The Octocat', 'Organisations', 'Alpha', 'zeta-org', 'Sign out'].map((s) => text.indexOf(s))
    expect(positions.every((p) => p >= 0), 'every part in the dropdown: ' + text).toBe(true)
    expect(positions, 'in the order of the dropdown').toEqual([...positions].sort((a, b) => a - b))
    expect(text.endsWith('Sign out'), 'Sign out last: ' + text).toBe(true)
    const follows = (a: HTMLElement, b: HTMLElement) => !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING)
    expect(follows(userSection(), options()[0]), 'the user before the organisations').toBe(true)
    expect(follows(options()[1], signOutButton()), 'Sign out after the organisations').toBe(true)
  })

  // TC3 (guard)
  it('reports the login of another organisation chosen, and nothing for the active one', async () => {
    await render(aUser(), [alpha(), zeta()], 'Alpha')
    const chosen: string[] = []
    fixture.componentInstance.organisationSelected.subscribe((login) => chosen.push(login))
    expect(options(), 'the options').toHaveLength(2)
    options()[0].click()
    expect(chosen, 'after choosing the active organisation').toEqual([])
    options()[1].click()
    expect(chosen, 'after choosing another one').toEqual(['zeta-org'])
  })

  // TC4 (guard)
  it('reports Sign out when it is clicked', async () => {
    await render(aUser(), [alpha(), zeta()], 'Alpha')
    let signedOut = 0
    fixture.componentInstance.signOut.subscribe(() => signedOut++)
    expect(signOutButton(), 'Sign out').toBeTruthy()
    expect(signOutButton().textContent).toContain('Sign out')
    signOutButton().click()
    expect(signedOut).toBe(1)
  })

  // TC5
  it.each([
    {name: 'avatar', avatarUrl: 'https://avatars.githubusercontent.com/u/583231'},
    {name: 'person icon when the user has no avatar', avatarUrl: null},
  ])('shows the user\'s $name on the button, and the name, No organisation and Sign out in the dropdown, for a user without organisations', async ({avatarUrl}) => {
    await render(aUser({name: 'The Octocat', login: 'octocat', avatarUrl}), [], null)
    expect(trigger(), 'the menu button').toBeTruthy()
    if (avatarUrl) {
      expect(trigger().querySelector('img')?.getAttribute('src')).toBe(avatarUrl)
    } else {
      expect(trigger().querySelector('img')).toBeNull()
      expect(icon(trigger(), 'person'), 'the person icon').toBeTruthy()
    }
    expect(icon(trigger(), 'groups'), 'no organisation icon').toBeUndefined()
    expect(options()).toHaveLength(0)
    const text = dropdownText()
    const positions = ['The Octocat', 'No organisation', 'Sign out'].map((s) => text.indexOf(s))
    expect(positions.every((p) => p >= 0), 'every part in the dropdown: ' + text).toBe(true)
    expect(positions, 'in the order of the dropdown').toEqual([...positions].sort((a, b) => a - b))
    expect(text.endsWith('Sign out'), 'Sign out last: ' + text).toBe(true)
  })

  // TC6 (guard)
  it('shows the login when the user has no name', async () => {
    await render(aUser({name: null, login: 'octocat'}), [alpha(), zeta()], 'Alpha')
    expect(userSection(), 'the user').toBeTruthy()
    expect(userSection().textContent).toContain('octocat')
  })

  // carried over from the user menu's own specs
  it('shows the user\'s avatar and name in the dropdown', async () => {
    await render(aUser({name: 'The Octocat', login: 'octocat', avatarUrl: 'https://avatars.githubusercontent.com/u/583231'}), [alpha(), zeta()], 'Alpha')
    expect(userSection(), 'the user').toBeTruthy()
    expect(userSection().querySelector('img')?.getAttribute('src')).toBe('https://avatars.githubusercontent.com/u/583231')
    expect(userSection().textContent).toContain('The Octocat')
  })

  it('shows the person icon in the dropdown when the user has no avatar', async () => {
    await render(aUser({name: 'The Octocat', avatarUrl: null}), [alpha(), zeta()], 'Alpha')
    expect(trigger(), 'the menu button').toBeTruthy()
    expect(userSection(), 'the user').toBeTruthy()
    expect(trigger().contains(userSection()), 'the user outside the button').toBe(false)
    expect(userSection().querySelector('img'), 'the avatar image').toBeNull()
    expect(icon(userSection(), 'person'), 'the person icon').toBeTruthy()
  })

  it('shows the person icon in place of a user avatar that does not load', async () => {
    await render(aUser({name: 'The Octocat', avatarUrl: 'https://avatars.githubusercontent.com/u/0'}), [alpha(), zeta()], 'Alpha')
    expect(trigger(), 'the menu button').toBeTruthy()
    expect(userSection(), 'the user').toBeTruthy()
    expect(trigger().contains(userSection()), 'the user outside the button').toBe(false)
    expect(userSection().querySelector('img'), 'the avatar image').toBeTruthy()
    expect(icon(userSection(), 'person'), 'the person icon before the error').toBeFalsy()
    userSection().querySelector('img')!.dispatchEvent(new Event('error'))
    await fixture.whenStable()
    expect(userSection().querySelector('img'), 'the avatar image after the error').toBeNull()
    expect(icon(userSection(), 'person'), 'the person icon').toBeTruthy()
  })

  // carried over from the organisation switcher's specs
  it('shows the avatar and the login of the active organisation on the button', async () => {
    await render(aUser(), [alpha(), zeta()], 'Alpha')
    expect(trigger(), 'the menu button').toBeTruthy()
    expect(trigger().textContent).toContain('Alpha')
    expect(trigger().querySelector('img')?.getAttribute('src')).toBe('https://avatars.githubusercontent.com/u/1')
  })

  it.each([
    {name: 'has no avatar', avatarUrl: null, failing: false},
    {name: 'has an avatar that fails to load', avatarUrl: 'https://avatars.githubusercontent.com/u/1', failing: true},
  ])('shows the groups icon instead of the avatar when the active organisation $name', async ({avatarUrl, failing}) => {
    await render(aUser(), [alpha(avatarUrl), zeta()], 'Alpha')
    expect(trigger(), 'the menu button').toBeTruthy()
    if (failing) {
      expect(trigger().querySelector('img'), 'the avatar before it fails').not.toBeNull()
      trigger().querySelector('img')!.dispatchEvent(new Event('error'))
      await fixture.whenStable()
    }
    expect(trigger().querySelector('img')).toBeNull()
    expect(trigger().querySelector('.material-icons')?.textContent?.trim()).toBe('groups')
  })

  it('shows the first organisation as active when the active login matches none', async () => {
    await render(aUser(), [alpha(), zeta()], 'gone-org')
    expect(trigger(), 'the menu button').toBeTruthy()
    expect(trigger().textContent).toContain('Alpha')
    expect(options().map((o) => o.getAttribute('aria-current'))).toEqual(['true', null])
  })

  it('closes the dropdown by taking the focus away from the option clicked', async () => {
    await render(aUser(), [alpha(), zeta()], 'Alpha')
    expect(options(), 'the options').toHaveLength(2)
    const option = options()[1]
    document.body.appendChild(el())
    option.focus()
    expect(document.activeElement).toBe(option)
    option.click()
    expect(document.activeElement).not.toBe(option)
    el().remove()
  })
})
