import {Component} from '@angular/core'
import {ComponentFixture, TestBed} from '@angular/core/testing'
import {provideRouter} from '@angular/router'
import {SideNav} from './side.nav'
import {SessionStatus} from '../../core'
import {aUser, anOrganisation} from '../../../testing/data'

@Component({template: ''})
class EmptyPage {
}

describe('SideNav Tokens item', () => {
  let fixture: ComponentFixture<SideNav>
  const el = () => fixture.nativeElement as HTMLElement
  const byTestId = (id: string) => el().querySelector(`[data-testid="${id}"]`) as HTMLElement
  const mainLabels = () => Array.from(el().querySelectorAll('nav[aria-label="Main"] a'))
    .map((a) => a.querySelector('span:last-child')?.textContent?.trim())

  async function render(status: SessionStatus, text = true) {
    TestBed.configureTestingModule({imports: [SideNav], providers: [provideRouter([{path: '**', component: EmptyPage}])]})
    fixture = TestBed.createComponent(SideNav)
    fixture.componentRef.setInput('sideNav', {text})
    fixture.componentRef.setInput('theme', 'light')
    fixture.componentRef.setInput('sessionStatus', status)
    fixture.componentRef.setInput('user', status === 'signedIn' ? aUser() : null)
    fixture.componentRef.setInput('organisations', status === 'signedIn' ? [anOrganisation({login: 'acme'})] : [])
    fixture.componentRef.setInput('activeOrganisation', status === 'signedIn' ? 'acme' : null)
    await fixture.whenStable()
  }

  // TC10
  it('shows Tokens after Projects, linking to /tokens with the key icon, when signed in', async () => {
    await render('signedIn')
    expect(byTestId('nav-tokens'), 'the Tokens item').toBeTruthy()
    expect(byTestId('nav-tokens').tagName).toBe('A')
    expect(byTestId('nav-tokens').getAttribute('href')).toBe('/tokens')
    expect(byTestId('nav-tokens').closest('nav[aria-label="Main"]'), 'inside the Main navigation').not.toBeNull()
    expect(byTestId('nav-tokens').querySelector('.material-icons')?.textContent?.trim()).toBe('key')
    expect(mainLabels()).toEqual(['Build Sets', 'Builds', 'Deployments', 'Servers', 'Projects', 'Tokens'])
  })

  // TC10
  it('collapsed, lists Tokens with the key icon in the Setup flyout', async () => {
    await render('signedIn', false)
    expect(byTestId('nav-tokens'), 'the Tokens item').toBeTruthy()
    expect(byTestId('nav-tokens').closest('details'), 'inside the Setup flyout').not.toBeNull()
    expect(byTestId('nav-tokens').getAttribute('href')).toBe('/tokens')
    expect(byTestId('nav-tokens').textContent).toContain('Tokens')
    expect(byTestId('nav-tokens').querySelector('.material-icons')?.textContent?.trim()).toBe('key')
  })

  // TC10
  it('shows the Tokens item once the session turns out to be signed in, and takes it away when it is signed out', async () => {
    await render('unknown')
    expect(byTestId('nav-tokens')).toBeNull()
    fixture.componentRef.setInput('sessionStatus', 'signedIn')
    await fixture.whenStable()
    expect(byTestId('nav-tokens'), 'the Tokens item once signed in').toBeTruthy()
    fixture.componentRef.setInput('sessionStatus', 'signedOut')
    await fixture.whenStable()
    expect(byTestId('nav-tokens')).toBeNull()
  })
})
