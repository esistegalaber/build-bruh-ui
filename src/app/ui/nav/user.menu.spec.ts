import {ComponentFixture, TestBed} from '@angular/core/testing'
import {UserMenu} from './user.menu'
import {IUser} from '../../core'
import {aUser} from '../../../testing/data'

/** The avatar and name tests that used to be on the side nav's user block, now on the top bar's menu. */
describe('UserMenu', () => {
  let fixture: ComponentFixture<UserMenu>
  const el = () => fixture.nativeElement as HTMLElement
  const trigger = () => el().querySelector('[data-testid="nav-user"]') as HTMLElement
  const avatar = () => trigger().querySelector('img')
  const person = () => Array.from(trigger().querySelectorAll('.material-icons')).find((i) => i.textContent?.trim() === 'person')

  async function render(user: IUser) {
    TestBed.configureTestingModule({imports: [UserMenu]})
    fixture = TestBed.createComponent(UserMenu)
    fixture.componentRef.setInput('user', user)
    await fixture.whenStable()
  }

  it('shows the avatar and labels the button with the name', async () => {
    await render(aUser({name: 'The Octocat', login: 'octocat', avatarUrl: 'https://avatars.githubusercontent.com/u/583231'}))
    expect(trigger(), 'the menu button').toBeTruthy()
    expect(avatar()?.getAttribute('src')).toBe('https://avatars.githubusercontent.com/u/583231')
    expect(trigger().getAttribute('aria-label')).toContain('The Octocat')
    expect(el().textContent).toContain('The Octocat')
  })

  it('shows the login when the user has no name', async () => {
    await render(aUser({name: null, login: 'octocat'}))
    expect(trigger(), 'the menu button').toBeTruthy()
    expect(trigger().getAttribute('aria-label')).toContain('octocat')
    expect(el().textContent).toContain('octocat')
  })

  it('shows the person icon when the user has no avatar', async () => {
    await render(aUser({name: 'The Octocat', avatarUrl: null}))
    expect(trigger(), 'the menu button').toBeTruthy()
    expect(avatar(), 'the avatar image').toBeNull()
    expect(person(), 'the person icon').toBeTruthy()
  })

  it('shows the person icon in place of an avatar that does not load', async () => {
    await render(aUser({name: 'The Octocat', avatarUrl: 'https://avatars.githubusercontent.com/u/0'}))
    expect(trigger(), 'the menu button').toBeTruthy()
    expect(avatar(), 'the avatar image').toBeTruthy()
    expect(person(), 'the person icon before the error').toBeFalsy()
    avatar()?.dispatchEvent(new Event('error'))
    await fixture.whenStable()
    expect(avatar(), 'the avatar image after the error').toBeNull()
    expect(person(), 'the person icon').toBeTruthy()
  })
})
