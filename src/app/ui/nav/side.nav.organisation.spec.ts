import {Component} from '@angular/core'
import {ComponentFixture, TestBed} from '@angular/core/testing'
import {provideRouter} from '@angular/router'
import {SideNav} from './side.nav'
import {aUser, anOrganisation} from '../../../testing/data'

@Component({template: ''})
class EmptyPage {
}

describe('SideNav organisation switcher, details', () => {
  let fixture: ComponentFixture<SideNav>
  const el = () => fixture.nativeElement as HTMLElement
  const byTestId = (id: string) => el().querySelector(`[data-testid="${id}"]`) as HTMLElement
  const options = () => Array.from(el().querySelectorAll<HTMLElement>('[data-testid="nav-organisation-option"]'))

  async function render(active: string | null, avatarUrl: string | null = 'https://avatars.githubusercontent.com/u/1', text = true) {
    TestBed.configureTestingModule({imports: [SideNav], providers: [provideRouter([{path: '**', component: EmptyPage}])]})
    fixture = TestBed.createComponent(SideNav)
    fixture.componentRef.setInput('sideNav', {text})
    fixture.componentRef.setInput('theme', 'light')
    fixture.componentRef.setInput('sessionStatus', 'signedIn')
    fixture.componentRef.setInput('user', aUser())
    fixture.componentRef.setInput('organisations', [anOrganisation({login: 'Alpha', avatarUrl}), anOrganisation({login: 'zeta-org', avatarUrl: null})])
    fixture.componentRef.setInput('activeOrganisation', active)
    await fixture.whenStable()
  }

  it('shows the first organisation as active when the active login matches none', async () => {
    await render('gone-org')
    expect(byTestId('nav-organisation-trigger').textContent).toContain('Alpha')
    expect(options().map((o) => o.getAttribute('aria-current'))).toEqual(['true', null])
  })

  it('swaps an avatar that fails to load for the icon', async () => {
    await render('Alpha')
    byTestId('nav-organisation-trigger').querySelector('img')!.dispatchEvent(new Event('error'))
    await fixture.whenStable()
    expect(byTestId('nav-organisation-trigger').querySelector('img')).toBeNull()
    expect(byTestId('nav-organisation-trigger').querySelector('.material-icons')).not.toBeNull()
  })

  it('closes the dropdown by taking the focus away from the option clicked', async () => {
    await render('Alpha')
    const option = options()[1]
    document.body.appendChild(el())
    option.focus()
    expect(document.activeElement).toBe(option)
    option.click()
    expect(document.activeElement).not.toBe(option)
    el().remove()
  })

  it('shows the muted No organisation also collapsed', async () => {
    TestBed.configureTestingModule({imports: [SideNav], providers: [provideRouter([{path: '**', component: EmptyPage}])]})
    fixture = TestBed.createComponent(SideNav)
    fixture.componentRef.setInput('sideNav', {text: false})
    fixture.componentRef.setInput('theme', 'light')
    fixture.componentRef.setInput('sessionStatus', 'signedIn')
    fixture.componentRef.setInput('user', aUser())
    await fixture.whenStable()
    expect(byTestId('nav-organisation').textContent?.trim()).toBe('No organisation')
  })
})
