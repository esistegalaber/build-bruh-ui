import {Component} from '@angular/core'
import {ComponentFixture, TestBed} from '@angular/core/testing'
import {provideRouter} from '@angular/router'
import {TopBar} from './top.bar'
import {IOrganisation, SessionStatus} from '../../core'
import {anOrganisation} from '../../../testing/data'

@Component({template: ''})
class EmptyPage {
}

describe('TopBar', () => {
  let fixture: ComponentFixture<TopBar>
  const el = () => fixture.nativeElement as HTMLElement
  const byTestId = (id: string) => el().querySelector(`[data-testid="${id}"]`) as HTMLElement
  const topBar = () => byTestId('top-bar')
  const switcher = () => byTestId('nav-organisation')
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

  async function render(status: SessionStatus, organisations: IOrganisation[] = [], active: string | null = null) {
    TestBed.configureTestingModule({imports: [TopBar], providers: [provideRouter([{path: '**', component: EmptyPage}])]})
    fixture = TestBed.createComponent(TopBar)
    fixture.componentRef.setInput('sessionStatus', status)
    fixture.componentRef.setInput('organisations', organisations)
    fixture.componentRef.setInput('activeOrganisation', active)
    await fixture.whenStable()
  }

  // TC1
  it('shows the avatar and the login of the active organisation at its right end', async () => {
    await render('signedIn', [alpha(), zeta()], 'zeta-org')
    expect(topBar(), 'the top bar').toBeTruthy()
    expect(trigger(), 'the dropdown trigger').toBeTruthy()
    expect(topBar().contains(trigger()), 'the trigger inside the top bar').toBe(true)
    expect(visibleText(trigger())).toBe('zeta-org')
    expect(trigger().querySelector('img')?.getAttribute('src')).toBe('https://avatars.githubusercontent.com/u/2')
    // right end: no link, button or image of the top bar follows the switcher
    const following = Array.from(topBar().querySelectorAll('a, button, img'))
      .filter((e) => !switcher().contains(e) && !!(switcher().compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING))
    expect(following, 'what follows the switcher').toEqual([])
  })

  // TC4
  it.each([
    {name: 'signed out', status: 'signedOut' as const},
    {name: 'still loading', status: 'unknown' as const},
  ])('shows no switcher when $name', async ({status}) => {
    await render('signedIn', [alpha(), zeta()], 'Alpha')
    expect(topBar(), 'the top bar').toBeTruthy()
    expect(switcher(), 'the switcher while signed in').toBeTruthy()
    fixture.componentRef.setInput('sessionStatus', status)
    await fixture.whenStable()
    expect(topBar(), 'the top bar').toBeTruthy()
    expect(switcher(), 'the switcher').toBeNull()
    expect(trigger(), 'the dropdown trigger').toBeNull()
    expect(options()).toHaveLength(0)
    expect(el().textContent).not.toContain('No organisation')
  })

  // TC5
  it('shows a muted No organisation, and no dropdown, for a signed-in user without organisations', async () => {
    await render('signedIn', [], null)
    expect(topBar(), 'the top bar').toBeTruthy()
    expect(topBar().textContent?.trim()).toContain('No organisation')
    expect(switcher(), 'the switcher').toBeTruthy()
    expect(switcher().textContent?.trim()).toBe('No organisation')
    expect(trigger(), 'the dropdown trigger').toBeNull()
    expect(options()).toHaveLength(0)
  })
})
