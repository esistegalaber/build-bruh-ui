import {BuildsEffects} from './builds.effects'
import * as BuildActions from './builds.actions'
import {INITIAL_BUILD_SEARCH} from './builds.reducer'
import {theBuildSearchParams} from './builds.selectors'
import {backendErrorOccurred} from '../../core/state/alerts/alert.actions'
import {API_ERROR, collect, setUpEffects} from '../../../testing/effects'
import {IBuildSearchResult} from '../../core'

describe('BuildsEffects', () => {
  const search = {...INITIAL_BUILD_SEARCH.search, project: 'backend', page: 1}
  const result: IBuildSearchResult = {page: 1, totalElements: 0, totalPages: 0, hasNext: false, hasPrevious: true, data: []}
  const setUp = () => setUpEffects(BuildsEffects, {selectors: [{selector: theBuildSearchParams, value: search}]})

  it.each([
    ['doBuildSearch', BuildActions.doBuildSearch()],
    ['updateSearchParams', BuildActions.updateSearchParams({search})],
    ['toSearchPage', BuildActions.toSearchPage({page: 1})],
    ['resetSearchParams', BuildActions.resetSearchParams()]
  ])('searches with the current search parameters after %s', (_, trigger) => {
    const {effects, actions$, http} = setUp()
    const emitted = collect(effects.doBuildSearch$)
    actions$.next(trigger)
    const req = http.expectOne({method: 'POST', url: '/api/v1/builds/search'})
    expect(req.request.body).toEqual(search)
    req.flush(result)
    expect(emitted).toEqual([BuildActions.buildSearchLoaded({result})])
    http.verify()
  })

  // filter-by-data TC5
  it('sends the data of the search in the request body', () => {
    const withData = {...search, data: {qa: 'passed', env: {name: 'staging'}}}
    const {effects, actions$, http, store} = setUp()
    store.overrideSelector(theBuildSearchParams, withData)
    store.refreshState()
    const emitted = collect(effects.doBuildSearch$)
    actions$.next(BuildActions.doBuildSearch())
    const req = http.expectOne({method: 'POST', url: '/api/v1/builds/search'})
    expect(req.request.body.data).toEqual({qa: 'passed', env: {name: 'staging'}})
    req.flush(result)
    expect(emitted).toEqual([BuildActions.buildSearchLoaded({result})])
    http.verify()
  })

  it('reports a failed search', () => {
    const {effects, actions$, http} = setUp()
    const emitted = collect(effects.doBuildSearch$)
    actions$.next(BuildActions.doBuildSearch())
    http.expectOne('/api/v1/builds/search').flush(API_ERROR, {status: 500, statusText: 'Server Error'})
    expect(emitted.map((a) => a.type)).toEqual([backendErrorOccurred.type])
  })

  it('lets the newest search win: a newer search cancels the request still running', () => {
    const {effects, actions$, http, store} = setUp()
    const emitted = collect(effects.doBuildSearch$)
    actions$.next(BuildActions.updateSearchParams({search}))
    const first = http.expectOne('/api/v1/builds/search')

    const newer = {...search, minBuildNumber: 999}
    store.overrideSelector(theBuildSearchParams, newer)
    store.refreshState()
    actions$.next(BuildActions.updateSearchParams({search: newer}))
    const second = http.expectOne('/api/v1/builds/search')

    expect(first.cancelled).toBe(true)
    expect(second.request.body).toEqual(newer)
    const newest = {...result, totalElements: 7}
    second.flush(newest)
    expect(emitted).toEqual([BuildActions.buildSearchLoaded({result: newest})])
    http.verify()
  })

  it('loads the search data', () => {
    const {effects, actions$, http} = setUp()
    const emitted = collect(effects.loadAvailable$)
    const available = {projectNames: ['backend'], projectBranches: {backend: ['main']}}
    actions$.next(BuildActions.loadAvailableBuildSearchData())
    http.expectOne({method: 'GET', url: '/api/v1/search-data'}).flush(available)
    expect(emitted).toEqual([BuildActions.availableBuildSearchDataLoaded({available})])
  })

  it('reports failed search data', () => {
    const {effects, actions$, http} = setUp()
    const emitted = collect(effects.loadAvailable$)
    actions$.next(BuildActions.loadAvailableBuildSearchData())
    http.expectOne('/api/v1/search-data').flush(API_ERROR, {status: 500, statusText: 'Server Error'})
    expect(emitted.map((a) => a.type)).toEqual([backendErrorOccurred.type])
  })
})
