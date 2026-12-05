import {Action} from '@ngrx/store'
import {provideMockStore} from '@ngrx/store/testing'
import {TokensEffects} from './tokens.effects'
import * as TokenActions from './tokens.actions'
import {INITIAL_SESSION_STATE} from '../../core/state/session/session.reducer'
import {organisationSwitched} from '../../core/state/session/session.actions'
import {backendErrorOccurred} from '../../core/state/alerts/alert.actions'
import {API_ERROR, collect, setUpEffects} from '../../../testing/effects'
import {aToken, aUser, anOrganisation} from '../../../testing/data'
import {SessionState} from '../../core'

const acmeToken = aToken({id: 2, name: 'Jenkins'})
const olderToken = aToken({id: 1, name: 'Old pipeline', createdAt: '2026-11-01T12:00:00Z'})

/** the store of a visitor with these organisations, `active` being the active one (null: none, or nobody signed in) */
function sessionOf(active: string | null, signedIn = active !== null): { session: SessionState } {
  return {
    session: signedIn
      ? {status: 'signedIn', user: aUser(), organisations: active === null ? [] : ['acme', 'beta'].map((login) => anOrganisation({login})), activeOrganisation: active}
      : {...INITIAL_SESSION_STATE, status: 'signedOut'}
  }
}

/** The effects, with the session of the given active organisation in the store. */
function setUp(active: string | null, signedIn?: boolean) {
  return setUpEffects(TokensEffects, {providers: [provideMockStore({initialState: sessionOf(active, signedIn)})]})
}

describe('TokensEffects', () => {
  // TC1
  it('loads the active organisation\'s tokens when the page opens', () => {
    const {effects, actions$, http} = setUp('acme')
    const emitted = collect(effects.loadTokens$)
    actions$.next(TokenActions.tokensPageOpened())
    const get = http.expectOne((req) => req.method === 'GET' && req.urlWithParams === '/api/auth/token?organisation=acme')
    get.flush([acmeToken, olderToken])
    expect(emitted).toEqual([TokenActions.tokensLoaded({tokens: [acmeToken, olderToken]})])
  })

  // TC1
  it('reloads for the other organisation when the organisation is switched', () => {
    const {effects, actions$, http, store} = setUp('acme')
    const emitted = collect(effects.loadTokens$)
    actions$.next(TokenActions.tokensPageOpened())
    http.expectOne('/api/auth/token?organisation=acme').flush([acmeToken])

    store.setState(sessionOf('beta'))
    actions$.next(organisationSwitched({login: 'beta'}))
    http.expectOne((req) => req.method === 'GET' && req.urlWithParams === '/api/auth/token?organisation=beta').flush([])
    expect(emitted).toEqual([
      TokenActions.tokensLoaded({tokens: [acmeToken]}),
      TokenActions.tokensLoaded({tokens: []})
    ])
  })

  // TC9
  it.each([
    ['nobody is signed in', null, false],
    ['the user has no organisation', null, true]
  ])('does not call the API when the page opens and %s, but does once there is an active organisation', (_, active, signedIn) => {
    const {effects, actions$, http, store} = setUp(active, signedIn)
    const emitted = collect(effects.loadTokens$)
    actions$.next(TokenActions.tokensPageOpened())
    http.expectNone((req) => req.url.startsWith('/api/'))
    expect(emitted.map((a) => a.type)).not.toContain(backendErrorOccurred.type)

    store.setState(sessionOf('acme'))
    actions$.next(TokenActions.tokensPageOpened())
    http.expectOne('/api/auth/token?organisation=acme').flush([])
    expect(emitted).toEqual([TokenActions.tokensLoaded({tokens: []})])
  })

  // TC5
  it('creates a token for the organisation and reports it with its secret', () => {
    const {effects, actions$, http} = setUp('acme')
    const emitted = collect(effects.createToken$)
    actions$.next(TokenActions.createToken({organisation: 'acme', name: 'Jenkins'}))
    const post = http.expectOne({method: 'POST', url: '/api/auth/token'})
    expect(post.request.body).toEqual({organisation: 'acme', name: 'Jenkins'})
    post.flush({token: acmeToken, secret: 'bruh_Zf3k9QpA0123456789abcdefghijklmnopqrstuvw'}, {status: 201, statusText: 'Created'})
    expect(emitted).toEqual([TokenActions.tokenCreated({token: acmeToken, secret: 'bruh_Zf3k9QpA0123456789abcdefghijklmnopqrstuvw'})])
  })

  // TC7
  it('revokes a token with a DELETE of its id and reports it revoked', () => {
    const {effects, actions$, http} = setUp('acme')
    const emitted = collect(effects.revokeToken$)
    actions$.next(TokenActions.revokeToken({id: 42}))
    http.expectOne({method: 'DELETE', url: '/api/auth/token/42'}).flush(null, {status: 204, statusText: 'No Content'})
    expect(emitted).toEqual([expect.objectContaining({type: TokenActions.tokenRevoked.type, id: 42, revokedAt: expect.any(String)})])
    expect(Number.isNaN(Date.parse((emitted[0] as ReturnType<typeof TokenActions.tokenRevoked>).revokedAt))).toBe(false)
  })

  // TC8
  describe('reports a failure with backendErrorOccurred', () => {
    const failed = (emitted: Action[]) => emitted.map((a) => a.type)

    it.each([
      [400, 'Bad Request'],
      [401, 'Unauthorized'],
      [403, 'Forbidden']
    ])('when loading the list fails with %i', (status, statusText) => {
      const {effects, actions$, http} = setUp('acme')
      const emitted = collect(effects.loadTokens$)
      actions$.next(TokenActions.tokensPageOpened())
      http.expectOne('/api/auth/token?organisation=acme').flush(status === 401 ? null : API_ERROR, {status, statusText})
      expect(failed(emitted)).toContain(backendErrorOccurred.type)
      expect(failed(emitted)).not.toContain(TokenActions.tokensLoaded.type)
    })

    it.each([
      [400, 'Bad Request'],
      [401, 'Unauthorized'],
      [403, 'Forbidden']
    ])('when creating fails with %i', (status, statusText) => {
      const {effects, actions$, http} = setUp('acme')
      const emitted = collect(effects.createToken$)
      actions$.next(TokenActions.createToken({organisation: 'acme', name: 'Jenkins'}))
      http.expectOne({method: 'POST', url: '/api/auth/token'}).flush(status === 401 ? null : API_ERROR, {status, statusText})
      expect(failed(emitted)).toContain(backendErrorOccurred.type)
      expect(failed(emitted)).not.toContain(TokenActions.tokenCreated.type)
    })

    it.each([
      [401, 'Unauthorized'],
      [404, 'Not Found']
    ])('when revoking fails with %i', (status, statusText) => {
      const {effects, actions$, http} = setUp('acme')
      const emitted = collect(effects.revokeToken$)
      actions$.next(TokenActions.revokeToken({id: 42}))
      http.expectOne({method: 'DELETE', url: '/api/auth/token/42'}).flush(status === 401 ? null : API_ERROR, {status, statusText})
      expect(failed(emitted)).toContain(backendErrorOccurred.type)
      expect(failed(emitted)).not.toContain(TokenActions.tokenRevoked.type)
    })
  })
})
