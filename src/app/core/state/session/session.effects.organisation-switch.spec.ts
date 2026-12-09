import {ApplicationRef} from '@angular/core'
import {TestBed} from '@angular/core/testing'
import {provideHttpClient} from '@angular/common/http'
import {HttpTestingController, provideHttpClientTesting} from '@angular/common/http/testing'
import {provideRouter, Router} from '@angular/router'
import {provideEffects} from '@ngrx/effects'
import {Action, provideStore, ScannedActionsSubject, Store} from '@ngrx/store'
import {SessionEffects} from './session.effects'
import {organisationSwitched} from './session.actions'
import {loadBuildStats} from '../stats/stats.state'
import * as CoreActions from '../../actions'

describe('SessionEffects: switching organisation', () => {
  const types = (actions: { type: string }[]) => actions.map((action) => action.type).sort()

  // TC3
  it('goes to /home and loads the stats, projects and servers again on a switch, and nothing else', async () => {
    localStorage.clear()
    TestBed.configureTestingModule({
      providers: [
        provideStore({}),
        provideEffects(SessionEffects),
        provideRouter([{path: 'home', children: []}, {path: 'builds', children: []}]),
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    })
    const store = TestBed.inject(Store)
    const router = TestBed.inject(Router)
    const http = TestBed.inject(HttpTestingController)
    // the session asks the API who is signed in at start: nobody is
    http.expectOne('/api/auth/user').flush(null, {status: 401, statusText: 'Unauthorized'})
    await router.navigateByUrl('/builds')
    expect(router.url, 'the page before the switch').toBe('/builds')

    const seen: Action[] = []
    TestBed.inject(ScannedActionsSubject).subscribe((action) => seen.push(action))
    store.dispatch(organisationSwitched({login: 'beta'}))

    const wanted = types([loadBuildStats(), CoreActions.loadProjects(), CoreActions.loadServers()])
    const afterSwitch = () => types(seen.filter((action) => action.type !== organisationSwitched.type))
    await vi.waitFor(() => {
      expect(afterSwitch(), 'the actions dispatched after the switch').toEqual(wanted)
      expect(router.url, 'the page after the switch').toBe('/home')
    }, {timeout: 1500})
    await TestBed.inject(ApplicationRef).whenStable()
    expect(afterSwitch(), 'nothing more is dispatched').toEqual(wanted)
    http.verify()
    localStorage.clear()
  })
})
