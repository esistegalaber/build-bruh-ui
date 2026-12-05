import {TestBed} from '@angular/core/testing'
import {ActivatedRouteSnapshot, provideRouter, Router, RouterStateSnapshot, UrlTree} from '@angular/router'
import {MockStore, provideMockStore} from '@ngrx/store/testing'
import {Observable} from 'rxjs'
import {SessionState, SessionStatus} from './state/model'
import {signedInGuard} from './signed-in.guard'

describe('signedInGuard', () => {
  const session = (status: SessionStatus): { session: SessionState } => ({
    session: {status, user: null, organisations: [], activeOrganisation: null}
  })

  // TC4
  it.each([
    {status: 'signedIn' as const, outcome: 'lets the user through', expected: true},
    {status: 'signedOut' as const, outcome: 'returns a UrlTree to /login', expected: '/login'},
  ])('waits while the session is unknown, then $outcome on $status', ({status, expected}) => {
    TestBed.configureTestingModule({providers: [provideRouter([]), provideMockStore({initialState: session('unknown')})]})
    const store = TestBed.inject(MockStore)
    const router = TestBed.inject(Router)
    const answer = TestBed.runInInjectionContext(
      () => signedInGuard({} as ActivatedRouteSnapshot, {url: '/builds'} as RouterStateSnapshot)
    ) as Observable<boolean | UrlTree>
    const emitted: (boolean | UrlTree)[] = []
    answer.subscribe((value) => emitted.push(value))
    expect(emitted, 'nothing is decided while the session is unknown').toEqual([])

    store.setState(session(status))
    expect(emitted).toHaveLength(1)
    const [result] = emitted
    if (expected === true) {
      expect(result).toBe(true)
    } else {
      expect(result).toBeInstanceOf(UrlTree)
      expect(router.serializeUrl(result as UrlTree)).toBe(expected)
    }
  })
})
