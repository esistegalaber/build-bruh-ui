import {ComponentFixture, TestBed} from '@angular/core/testing'
import {OrganisationSwitcher} from './organisation.switcher'
import {anOrganisation} from '../../../testing/data'

describe('OrganisationSwitcher', () => {
  let fixture: ComponentFixture<OrganisationSwitcher>
  const el = () => fixture.nativeElement as HTMLElement
  const byTestId = (id: string) => el().querySelector(`[data-testid="${id}"]`) as HTMLElement
  const trigger = () => byTestId('nav-organisation-trigger')
  const options = () => Array.from(el().querySelectorAll<HTMLElement>('[data-testid="nav-organisation-option"]'))

  async function render(active: string | null, avatarUrl: string | null = 'https://avatars.githubusercontent.com/u/1') {
    TestBed.configureTestingModule({imports: [OrganisationSwitcher]})
    fixture = TestBed.createComponent(OrganisationSwitcher)
    fixture.componentRef.setInput('organisations', [anOrganisation({login: 'Alpha', avatarUrl}), anOrganisation({login: 'zeta-org', avatarUrl: null})])
    fixture.componentRef.setInput('activeOrganisation', active)
    await fixture.whenStable()
  }

  // TC2
  it('lists every organisation when opened, with only the active one marked', async () => {
    await render('zeta-org')
    expect(trigger(), 'the dropdown trigger').toBeTruthy()
    trigger().click()
    await fixture.whenStable()
    expect(options().map((o) => o.textContent?.trim())).toEqual(['Alpha', 'zeta-org'])
    expect(options().map((o) => o.getAttribute('aria-current'))).toEqual([null, 'true'])
  })

  // TC6
  it.each([
    {name: 'has no avatar', avatarUrl: null, failing: false},
    {name: 'has an avatar that fails to load', avatarUrl: 'https://avatars.githubusercontent.com/u/1', failing: true},
  ])('shows the groups icon instead of the avatar when the active organisation $name', async ({avatarUrl, failing}) => {
    await render('Alpha', avatarUrl)
    expect(trigger(), 'the dropdown trigger').toBeTruthy()
    if (failing) {
      expect(trigger().querySelector('img'), 'the avatar before it fails').not.toBeNull()
      trigger().querySelector('img')!.dispatchEvent(new Event('error'))
      await fixture.whenStable()
    }
    expect(trigger().querySelector('img')).toBeNull()
    expect(trigger().querySelector('.material-icons')?.textContent?.trim()).toBe('groups')
  })

  // carried over from the sidebar's switcher specs
  it('shows the first organisation as active when the active login matches none', async () => {
    await render('gone-org')
    expect(trigger(), 'the dropdown trigger').toBeTruthy()
    expect(trigger().textContent).toContain('Alpha')
    expect(options().map((o) => o.getAttribute('aria-current'))).toEqual(['true', null])
  })

  it('reports the login of the organisation clicked in the dropdown', async () => {
    await render('Alpha')
    const chosen: string[] = []
    fixture.componentInstance.organisationSelected.subscribe((login) => chosen.push(login))
    expect(options(), 'the options').toHaveLength(2)
    options()[1].click()
    expect(chosen).toEqual(['zeta-org'])
  })

  // TC6
  it('reports no choice for the organisation that is already active, and the login of another one', async () => {
    await render('Alpha')
    const chosen: string[] = []
    fixture.componentInstance.organisationSelected.subscribe((login) => chosen.push(login))
    expect(options(), 'the options').toHaveLength(2)
    options()[0].click()
    expect(chosen, 'after choosing the active organisation').toEqual([])
    options()[1].click()
    expect(chosen, 'after choosing another one').toEqual(['zeta-org'])
  })

  it('closes the dropdown by taking the focus away from the option clicked', async () => {
    await render('Alpha')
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
