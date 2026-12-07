import {TestBed} from '@angular/core/testing'
import {Action, ActionReducer, provideState, provideStore, Store} from '@ngrx/store'
import {resetOnOrganisationSwitch} from './reset-on-organisation-switch'
import {alertReducer, INITIAL_ALERT} from './alerts/alert.state'
import {frontendError} from './alerts/alert.actions'
import {INITIAL_NAV_STATE, navReducer} from './nav/nav.reducer'
import {toggleSideNavState} from './nav/nav.actions'
import {projectsReducer} from './projects/project.reducer'
import {projectsLoaded, toggleInactiveData} from './projects/project.actions'
import {INITIAL_SERVERS_STATE, serversReducer} from './servers/server.reducer'
import {serversLoaded} from './servers/server.actions'
import {buildStatsLoaded, EMPTY_BUILD_STATS, statsReducer} from './stats/stats.state'
import {INITIAL_SESSION_STATE, sessionReducer} from './session/session.reducer'
import {organisationSwitched, sessionLoaded} from './session/session.actions'
import {FEATURE_HOME, homeReducer, INITIAL_HOME_STATE} from '../../home/state/home.reducer'
import {recentDeploymentsLoaded} from '../../home/state/home.actions'
import {anOrganisation, aUser, someProjects, someServers} from '../../../testing/data'

describe('resetOnOrganisationSwitch', () => {
  /** A store as the app builds it: the root slices with the meta-reducer, and the home slice added lazily. */
  function setUp() {
    localStorage.clear()
    TestBed.configureTestingModule({
      providers: [
        provideStore(
          {alert: alertReducer, stats: statsReducer, nav: navReducer, projects: projectsReducer, servers: serversReducer, session: sessionReducer},
          {metaReducers: [resetOnOrganisationSwitch]}),
        provideState(FEATURE_HOME, homeReducer)
      ]
    })
    const store = TestBed.inject(Store)
    const state = () => {
      let current: Record<string, unknown> = {}
      store.subscribe((value) => current = value as Record<string, unknown>).unsubscribe()
      return current
    }
    return {store, state}
  }

  const user = () => aUser({organisations: [anOrganisation({login: 'acme'}), anOrganisation({login: 'beta'})]})

  /** Fills every slice with something other than its initial state. */
  function fill(store: Store) {
    store.dispatch(sessionLoaded({user: user()}))
    store.dispatch(buildStatsLoaded({stats: {numberOfBuilds: 9, numberOfDeploys: 8, numberOfBranches: 7, numberOfProjects: 6}}))
    store.dispatch(projectsLoaded({projects: someProjects()}))
    store.dispatch(toggleInactiveData())
    store.dispatch(serversLoaded({servers: someServers()}))
    store.dispatch(recentDeploymentsLoaded({deployments: []}))
    store.dispatch(toggleSideNavState())
    store.dispatch(frontendError({alertMessage: {heading: 'Oops', message: 'It broke'}}))
  }

  afterEach(() => localStorage.clear())

  // TC1
  it('sets the data slices back to their initial state on a switch and keeps the session, the nav and the alert', () => {
    const {store, state} = setUp()
    fill(store)
    const before = state()
    expect(before['stats'], 'stats are filled').not.toEqual(EMPTY_BUILD_STATS)
    expect(before['home'], 'the home slice is filled').not.toEqual(INITIAL_HOME_STATE)

    store.dispatch(organisationSwitched({login: 'beta'}))

    const after = state()
    expect(after['stats'], 'stats').toEqual(EMPTY_BUILD_STATS)
    expect(after['projects'], 'projects').toEqual({includeInactiveProjects: false, projects: []})
    expect(after['servers'], 'servers').toEqual(INITIAL_SERVERS_STATE)
    expect(after['home'], 'home (a lazy slice)').toEqual(INITIAL_HOME_STATE)
    // the session is not reset: the user stays signed in, and the choice is the one switched to
    expect(after['session'], 'session').toEqual({
      status: 'signedIn', user: user(), organisations: user().organisations, activeOrganisation: 'beta'
    })
    expect(after['session']).not.toEqual(INITIAL_SESSION_STATE)
    expect(after['nav'], 'nav').toBe(before['nav'])
    expect(after['nav']).not.toEqual(INITIAL_NAV_STATE)
    expect(after['alert'], 'alert').toBe(before['alert'])
    expect(after['alert']).not.toEqual(INITIAL_ALERT)
  })

  // TC2 (guard)
  it('passes any other action on to the reducers with the state unchanged', () => {
    const state = {stats: {numberOfBuilds: 3}}
    const action: Action = {type: 'SOMETHING-ELSE'}
    const next = {stats: {numberOfBuilds: 4}}
    const reducer = vi.fn((): typeof state => next)
    const result = resetOnOrganisationSwitch(reducer as unknown as ActionReducer<typeof state>)(state, action)
    expect(reducer).toHaveBeenCalledTimes(1)
    expect(reducer).toHaveBeenCalledWith(state, action)
    expect(result).toBe(next)
  })
})
