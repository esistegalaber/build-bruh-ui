import {TestRequest} from '@angular/common/http/testing'
import {ROOT_EFFECTS_INIT} from '@ngrx/effects'
import {SessionEffects} from './session.effects'
import {organisationSwitched, sessionLoaded, signedOut} from './session.actions'
import {backendErrorOccurred} from '../alerts/alert.actions'
import {API_ERROR, collect, setUpEffects} from '../../../../testing/effects'
import {aUser} from '../../../../testing/data'

describe('SessionEffects', () => {
  const start = () => {
    const {effects, actions$, http} = setUpEffects(SessionEffects)
    const emitted = collect(effects.loadSession$)
    actions$.next({type: ROOT_EFFECTS_INIT})
    return {emitted, http}
  }

  // TC1
  it('asks the API once for the signed-in user at start and takes the user it answers', () => {
    const {emitted, http} = start()
    const user = aUser()
    http.expectOne({method: 'GET', url: '/api/auth/user'}).flush(user)
    expect(emitted).toEqual([sessionLoaded({user})])
    http.verify()
  })

  // TC2
  it('treats a 401 as signed out, without an error alert', () => {
    const {emitted, http} = start()
    http.expectOne('/api/auth/user').flush(null, {status: 401, statusText: 'Unauthorized'})
    expect(emitted).toEqual([signedOut()])
    http.verify()
  })

  // TC3
  it.each([
    {name: 'a 500', status: 500, fail: (r: TestRequest) =>
        r.flush(API_ERROR, {status: 500, statusText: 'Server Error'})},
    {name: 'a network error', status: 0, fail: (r: TestRequest) =>
        r.error(new ProgressEvent('error'))},
  ])('treats $name as signed out and reports it as a backend error', ({status, fail}) => {
    const {emitted, http} = start()
    fail(http.expectOne('/api/auth/user'))
    expect(emitted.map((a) => a.type).sort()).toEqual([signedOut.type, backendErrorOccurred.type].sort())
    const error = emitted.find((a) => a.type === backendErrorOccurred.type) as ReturnType<typeof backendErrorOccurred>
    expect(error.errorResponse.status).toBe(status)
    http.verify()
  })

  // TC5
  it('stores the login of the organisation switched to in the browser', () => {
    localStorage.clear()
    const {effects, actions$} = setUpEffects(SessionEffects)
    effects.rememberOrganisation$.subscribe()
    actions$.next(organisationSwitched({login: 'zeta-org'}))
    expect(localStorage.getItem('bb.activeOrganisation')).toBe('zeta-org')
    localStorage.clear()
  })
})
