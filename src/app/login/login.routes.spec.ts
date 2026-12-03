import {TestBed} from '@angular/core/testing'
import {provideRouter} from '@angular/router'
import {RouterTestingHarness} from '@angular/router/testing'
import {appRoutes} from '../app.routes'

describe('login route', () => {
  // TC3
  it('shows the login page when the router navigates to /login', async () => {
    TestBed.configureTestingModule({providers: [provideRouter(appRoutes)]})
    const harness = await RouterTestingHarness.create()
    await harness.navigateByUrl('/login')
    const headings = Array.from((harness.routeNativeElement as HTMLElement).querySelectorAll('h1, h2, h3'))
      .map((h) => h.textContent?.trim())
    expect(headings).toContain('Sign in')
  })
})
