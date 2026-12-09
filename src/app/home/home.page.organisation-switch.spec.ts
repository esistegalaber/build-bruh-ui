import {ApplicationRef} from '@angular/core'
import {TestBed} from '@angular/core/testing'
import {provideHttpClient} from '@angular/common/http'
import {HttpTestingController, provideHttpClientTesting} from '@angular/common/http/testing'
import {provideRouter} from '@angular/router'
import {RouterTestingHarness} from '@angular/router/testing'
import {provideEffects} from '@ngrx/effects'
import {provideStore, Store} from '@ngrx/store'
import {HomePage} from './home.page'
import {homeRoutes} from './home.routes'
import {SessionEffects} from '../core/state/session/session.effects'
import {sessionReducer} from '../core/state/session/session.reducer'
import {organisationSwitched} from '../core/state/session/session.actions'
import {serversReducer} from '../core/state/servers/server.reducer'
import {statsReducer} from '../core/state/stats/stats.state'
import {resetOnOrganisationSwitch} from '../core/state/reset-on-organisation-switch'

describe('HomePage: switching organisation', () => {
  const SEARCH = {method: 'POST', url: '/api/v1/deployments/search'}
  const BUILD_SETS = {method: 'GET', url: '/api/v1/build-sets'}

  // TC4
  it('loads its recent deployments and build sets again when the organisation is switched while it is open', async () => {
    localStorage.clear()
    TestBed.configureTestingModule({
      providers: [
        provideStore({session: sessionReducer, stats: statsReducer, servers: serversReducer}, {metaReducers: [resetOnOrganisationSwitch]}),
        provideEffects(SessionEffects),
        provideRouter([{path: 'home', loadChildren: () => homeRoutes}]),
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    })
    const store = TestBed.inject(Store)
    const http = TestBed.inject(HttpTestingController)
    const settled = () => TestBed.inject(ApplicationRef).whenStable()
    http.expectOne('/api/auth/user').flush(null, {status: 401, statusText: 'Unauthorized'})

    const harness = await RouterTestingHarness.create()
    await harness.navigateByUrl('/home', HomePage)
    await settled()
    http.expectOne(SEARCH).flush({data: [], page: 0, pageSize: 3, total: 0})
    http.expectOne(BUILD_SETS).flush([])
    await settled()

    store.dispatch(organisationSwitched({login: 'beta'}))
    await settled()

    expect(http.match(SEARCH), 'the recent deployments requested again').toHaveLength(1)
    expect(http.match(BUILD_SETS), 'the build sets requested again').toHaveLength(1)
    localStorage.clear()
  })
})
