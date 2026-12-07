import {ApplicationRef} from '@angular/core'
import {TestBed} from '@angular/core/testing'
import {HttpClient, provideHttpClient, withInterceptors} from '@angular/common/http'
import {HttpTestingController, provideHttpClientTesting} from '@angular/common/http/testing'
import {provideRouter, Router} from '@angular/router'
import {provideStore, Store} from '@ngrx/store'
import {MockStore, provideMockStore} from '@ngrx/store/testing'
import {SessionState} from './state/model'
import {organisationSwitched, sessionLoaded, signedOut} from './state/session/session.actions'
import {sessionReducer} from './state/session/session.reducer'
import {backendErrorOccurred} from './state/alerts/alert.actions'
import {teamInterceptor} from './team.interceptor'
import {anOrganisation, aUser} from '../../testing/data'

describe('teamInterceptor', () => {
  const HEADER = 'X-Build-Bruh-Team'

  const session = (activeOrganisation: string | null): { session: SessionState } => ({
    session: {status: 'signedIn', user: aUser(), organisations: [], activeOrganisation}
  })

  function setUp(activeOrganisation: string | null = 'acme') {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{path: 'login', children: []}]),
        provideMockStore({initialState: session(activeOrganisation)}),
        provideHttpClient(withInterceptors([teamInterceptor])),
        provideHttpClientTesting()
      ]
    })
    const store = TestBed.inject(MockStore)
    const dispatched = vi.spyOn(store, 'dispatch')
    const router = TestBed.inject(Router)
    const http = TestBed.inject(HttpClient)
    const backend = TestBed.inject(HttpTestingController)
    /** lets an interceptor that reads the store asynchronously pass the request on */
    const settled = () => TestBed.inject(ApplicationRef).whenStable()
    const switchTo = (login: string | null) => store.setState(session(login))
    /** the header of the request to the url, as the backend sees it */
    const headerOf = async (url: string, method = 'GET') => {
      http.request(method, url, method === 'POST' ? {body: {}} : {}).subscribe({error: () => undefined})
      await settled()
      return backend.expectOne({method, url}).request.headers.get(HEADER)
    }
    /** sends a GET, answers it with the status and returns what the caller saw */
    async function failWith(url: string, status: number) {
      const seen = {values: 0, error: null as { status?: number } | null, completed: false}
      http.get(url).subscribe({
        next: () => seen.values++,
        error: (error) => seen.error = error,
        complete: () => seen.completed = true
      })
      await settled()
      backend.expectOne(url).flush(null, {status, statusText: 'Failed'})
      await settled()
      return seen
    }
    return {dispatched, router, switchTo, headerOf, failWith}
  }

  // TC1
  it('sends the login of the active organisation with an /api/v1 request', async () => {
    const {headerOf} = setUp('acme')
    expect(await headerOf('/api/v1/projects')).toBe('acme')
  })

  // TC2
  it('sends the organisation switched to with the next /api/v1 request', async () => {
    const {headerOf, switchTo} = setUp('acme')
    expect(await headerOf('/api/v1/projects')).toBe('acme')
    switchTo('beta')
    expect(await headerOf('/api/v1/projects')).toBe('beta')
  })

  // TC3
  it('sends no organisation with GET /api/auth/user or POST /api/auth/token, while /api/v1 gets it', async () => {
    const {headerOf} = setUp('acme')
    expect(await headerOf('/api/v1/projects'), 'an /api/v1 request').toBe('acme')
    expect(await headerOf('/api/auth/user', 'GET')).toBeNull()
    expect(await headerOf('/api/auth/token', 'POST')).toBeNull()
  })

  // TC3
  it('sends no organisation with an /api/v1 request when there is no active organisation', async () => {
    const {headerOf, switchTo} = setUp('acme')
    expect(await headerOf('/api/v1/projects'), 'with an active organisation').toBe('acme')
    switchTo(null)
    expect(await headerOf('/api/v1/projects'), 'without one').toBeNull()
  })

  // TC7
  it('signs the user out and opens /login?expired on a 401 from /api/v1, without an error for the caller', async () => {
    const {dispatched, failWith, router} = setUp()
    const seen = await failWith('/api/v1/projects', 401)
    expect(dispatched, 'signedOut').toHaveBeenCalledWith(signedOut())
    expect(router.url.split('?')[0], 'the page opened').toBe('/login')
    expect(router.parseUrl(router.url).queryParamMap.has('expired'), 'the query of ' + router.url).toBe(true)
    expect(seen.error, 'the error the caller got').toBeNull()
    expect(seen.values, 'values the caller got').toBe(0)
    expect(seen.completed, 'the stream completes').toBe(true)
    expect(dispatched, 'no error alert').not.toHaveBeenCalledWith(expect.objectContaining({type: backendErrorOccurred.type}))
  })

  // TC8 (guard)
  it('passes a 500 from /api/v1 on as an error and leaves the session and the page alone', async () => {
    const {dispatched, failWith, router} = setUp()
    const seen = await failWith('/api/v1/projects', 500)
    expect(seen.error?.status).toBe(500)
    expect(seen.completed).toBe(false)
    expect(dispatched).not.toHaveBeenCalledWith(signedOut())
    expect(router.url).toBe('/')
  })

  // TC8 (guard)
  it('passes a 401 from /api/auth/user on untouched', async () => {
    const {dispatched, failWith, router} = setUp()
    const seen = await failWith('/api/auth/user', 401)
    expect(seen.error?.status).toBe(401)
    expect(seen.completed).toBe(false)
    expect(dispatched).not.toHaveBeenCalledWith(signedOut())
    expect(router.url).toBe('/')
  })

  // TC5 (guard)
  it('sends the login of an organisation switched to in the store with the next /api/v1 request', async () => {
    localStorage.clear()
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideStore({session: sessionReducer}),
        provideHttpClient(withInterceptors([teamInterceptor])),
        provideHttpClientTesting()
      ]
    })
    const store = TestBed.inject(Store)
    const http = TestBed.inject(HttpClient)
    const backend = TestBed.inject(HttpTestingController)
    store.dispatch(sessionLoaded({user: aUser({organisations: [anOrganisation({login: 'acme'}), anOrganisation({login: 'beta'})]})}))
    const headerOf = async () => {
      http.get('/api/v1/projects').subscribe({error: () => undefined})
      await TestBed.inject(ApplicationRef).whenStable()
      return backend.expectOne('/api/v1/projects').request.headers.get(HEADER)
    }
    expect(await headerOf(), 'before the switch').toBe('acme')
    store.dispatch(organisationSwitched({login: 'beta'}))
    expect(await headerOf(), 'after the switch').toBe('beta')
    localStorage.clear()
  })
})
