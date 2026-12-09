import {Component} from '@angular/core'
import {TestBed} from '@angular/core/testing'
import {Location} from '@angular/common'
import {CanActivateFn, NavigationEnd, Router, provideRouter} from '@angular/router'
import {provideEffects} from '@ngrx/effects'
import {Store, provideStore} from '@ngrx/store'
import {filter, firstValueFrom} from 'rxjs'
import {AlertEffects} from './alert.effects'
import {alertReducer, INITIAL_ALERT} from './alert.state'
import {backendErrorOccurred, frontendInfo} from './alert.actions'
import {HttpErrorResponse} from '@angular/common/http'

@Component({selector: 'bb-test-page', template: ''})
class TestPage {
}

const error = (message: string) => backendErrorOccurred({
  errorResponse: new HttpErrorResponse({status: 404, error: {key: 'not-found', description: 'No such data', message}})
})
const info = () => frontendInfo({alertMessage: {heading: 'Saved', message: 'Successfully saved'}})

describe('AlertEffects', () => {
  function setUp(guardOfB?: CanActivateFn) {
    TestBed.configureTestingModule({
      providers: [
        provideStore({alert: alertReducer}),
        provideEffects(AlertEffects),
        provideRouter([
          {path: 'a', component: TestPage},
          {path: 'b', component: TestPage, canActivate: guardOfB ? [guardOfB] : []},
        ]),
      ]
    })
    const store = TestBed.inject(Store)
    const router = TestBed.inject(Router)
    // the router follows the browser's back and forward only once it listens to the location
    router.setUpLocationChangeListener()
    let alert = INITIAL_ALERT
    store.select('alert' as never).subscribe((a) => alert = a as typeof INITIAL_ALERT)
    return {store, router, alert: () => alert}
  }

  // TC1
  it('removes an error alert when the app navigates to another page', async () => {
    const {store, router, alert} = setUp()
    await router.navigateByUrl('/a')
    store.dispatch(error('Nothing found on a'))
    expect(alert().type, 'before leaving the page').toBe('alert-error')
    await router.navigateByUrl('/b')
    expect(alert()).toEqual(INITIAL_ALERT)
  })

  // TC2
  it('removes an info alert when the app navigates to another page', async () => {
    const {store, router, alert} = setUp()
    await router.navigateByUrl('/a')
    store.dispatch(info())
    expect(alert().type, 'before leaving the page').toBe('alert-info')
    await router.navigateByUrl('/b')
    expect(alert()).toEqual(INITIAL_ALERT)
  })

  // TC3
  it('removes an alert when the user goes back in the browser', async () => {
    const {store, router, alert} = setUp()
    await router.navigateByUrl('/a')
    await router.navigateByUrl('/b')
    store.dispatch(error('Nothing found on b'))
    expect(alert().type, 'before going back').toBe('alert-error')
    const arrived = firstValueFrom(router.events.pipe(filter((e) => e instanceof NavigationEnd)))
    TestBed.inject(Location).back()
    await arrived
    expect(router.url).toBe('/a')
    expect(alert()).toEqual(INITIAL_ALERT)
  })

  // TC4 (guard: passes before the change, as nothing clears an alert yet)
  it('keeps the alert when the app navigates to the page it is already on', async () => {
    const {store, router, alert} = setUp()
    await router.navigateByUrl('/a')
    store.dispatch(error('Nothing found on a'))
    await router.navigateByUrl('/a')
    expect(alert().type).toBe('alert-error')
    expect(alert().message).toBe('Nothing found on a')
  })

  // TC5 (guard: passes before the change; fails if the alert is cleared on NavigationEnd)
  it('shows an alert that the guard of the new page raises during the navigation', async () => {
    const raiseY: CanActivateFn = () => {
      TestBed.inject(Store).dispatch(error('Y from the guard of b'))
      return true
    }
    const {store, router, alert} = setUp(raiseY)
    await router.navigateByUrl('/a')
    store.dispatch(error('X from a'))
    await router.navigateByUrl('/b')
    expect(alert().type).toBe('alert-error')
    expect(alert().message).toBe('Y from the guard of b')
  })
})
