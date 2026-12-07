import {Action} from '@ngrx/store'
import {TestBed} from '@angular/core/testing'
import {provideRouter} from '@angular/router'
import {provideMockActions} from '@ngrx/effects/testing'
import {MockStore, provideMockStore} from '@ngrx/store/testing'
import {Subject} from 'rxjs'
import {HomePage} from './home.page'
import {loadHome} from './state/home.actions'
import {theHomeBuildSets, theRecentDeployments} from './state/home.selectors'
import {organisationSwitched} from '../core/state/session/session.actions'
import {loadBuildStats} from '../core/state/stats/stats.state'
import {allServers} from '../core/state/servers/server.selectors'
import {someServers} from '../../testing/data'

describe('HomePage', () => {
  const actions$ = new Subject<Action>()

  async function render() {
    TestBed.configureTestingModule({
      imports: [HomePage],
      providers: [
        provideRouter([]),
        provideMockActions(() => actions$),
        provideMockStore({
          initialState: {stats: {numberOfProjects: 4, numberOfBranches: 14, numberOfBuilds: 90, numberOfDeploys: 0}},
          selectors: [
            {selector: allServers, value: someServers()},
            {selector: theRecentDeployments, value: []},
            {selector: theHomeBuildSets, value: [{name: 'main', projects: 2, pinned: 1}]}
          ]
        })
      ]
    })
    const dispatched = vi.spyOn(TestBed.inject(MockStore), 'dispatch')
    const fixture = TestBed.createComponent(HomePage)
    await fixture.whenStable()
    const byTestId = (id: string) => fixture.nativeElement.querySelector(`[data-testid="${id}"]`) as HTMLElement
    return {dispatched, byTestId, fixture}
  }

  it('loads fresh stats, the recent deployments and the build sets when it opens', async () => {
    const {dispatched} = await render()
    expect(dispatched).toHaveBeenCalledWith(loadBuildStats())
    expect(dispatched).toHaveBeenCalledWith(loadHome())
  })

  it('loads its data again on a switch of organisation while it is open, and no more once it is closed', async () => {
    const {dispatched, fixture} = await render()
    dispatched.mockClear()
    actions$.next(organisationSwitched({login: 'beta'}))
    expect(dispatched).toHaveBeenCalledTimes(1)
    expect(dispatched).toHaveBeenCalledWith(loadHome())
    fixture.destroy()
    dispatched.mockClear()
    actions$.next(organisationSwitched({login: 'beta'}))
    expect(dispatched).not.toHaveBeenCalled()
  })

  it('shows the stats, the deployments, the build sets and a way to the builds', async () => {
    const {byTestId} = await render()
    expect(byTestId('stat-builds').textContent).toContain('90')
    expect(byTestId('home-deployments-none')).toBeTruthy()
    expect(byTestId('home-build-set-main')).toBeTruthy()
    expect(byTestId('browse-builds').getAttribute('href')).toBe('/builds')
  })
})
