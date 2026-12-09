import {ApplicationRef} from '@angular/core'
import {TestBed} from '@angular/core/testing'
import {provideHttpClient} from '@angular/common/http'
import {HttpTestingController, provideHttpClientTesting} from '@angular/common/http/testing'
import {provideRouter} from '@angular/router'
import {provideEffects} from '@ngrx/effects'
import {Action, provideStore, ScannedActionsSubject, Store} from '@ngrx/store'
import {SessionEffects} from './session.effects'
import {signOutRequested} from './session.actions'
import {backendErrorOccurred} from '../alerts/alert.actions'
import {AppLocation} from '../../app.location'
import {API_ERROR} from '../../../../testing/effects'

describe('SessionEffects: signing out', () => {
  function setUp() {
    const assign = vi.fn()
    TestBed.configureTestingModule({
      providers: [
        provideStore({}),
        provideEffects(SessionEffects),
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        {provide: AppLocation, useValue: {assign}}
      ]
    })
    const store = TestBed.inject(Store)
    const http = TestBed.inject(HttpTestingController)
    // the session asks the API who is signed in at start
    http.expectOne('/api/auth/user').flush(null, {status: 401, statusText: 'Unauthorized'})
    const seen: Action[] = []
    TestBed.inject(ScannedActionsSubject).subscribe((action) => seen.push(action))
    return {store, http, assign, seen}
  }

  // TC3
  it.each([
    {answer: '204', status: 204, statusText: 'No Content'},
    {answer: '401', status: 401, statusText: 'Unauthorized'},
  ])('posts to /api/auth/logout and, when it answers $answer, loads /login as a full page', async ({status, statusText}) => {
    const {store, http, assign} = setUp()
    store.dispatch(signOutRequested())
    const request = http.expectOne({method: 'POST', url: '/api/auth/logout'})
    expect(assign, 'before the API has answered').not.toHaveBeenCalled()
    request.flush(null, {status, statusText})
    await vi.waitFor(() => expect(assign).toHaveBeenCalledWith('/login'), {timeout: 1500})
    expect(assign).toHaveBeenCalledTimes(1)
    http.verify()
  })

  // TC4
  it('reports a backend error and stays on the page when the API answers 500', async () => {
    const {store, http, assign, seen} = setUp()
    store.dispatch(signOutRequested())
    http.expectOne({method: 'POST', url: '/api/auth/logout'})
      .flush(API_ERROR, {status: 500, statusText: 'Server Error'})
    await TestBed.inject(ApplicationRef).whenStable()
    const errors = seen.filter((action) => action.type === backendErrorOccurred.type) as ReturnType<typeof backendErrorOccurred>[]
    expect(errors, 'the backend error actions').toHaveLength(1)
    expect(errors[0].errorResponse.status).toBe(500)
    expect(assign, 'loading /login').not.toHaveBeenCalled()
    http.verify()
  })
})
