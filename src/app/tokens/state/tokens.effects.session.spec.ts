import {provideMockStore} from '@ngrx/store/testing'
import {TokensEffects} from './tokens.effects'
import * as TokenActions from './tokens.actions'
import {INITIAL_SESSION_STATE} from '../../core/state/session/session.reducer'
import {sessionLoaded} from '../../core/state/session/session.actions'
import {collect, setUpEffects} from '../../../testing/effects'
import {aToken, aUser, anOrganisation} from '../../../testing/data'

const signedInAs = (active: string) => ({
  session: {status: 'signedIn' as const, user: aUser(), organisations: [anOrganisation({login: active})], activeOrganisation: active}
})

describe('TokensEffects with the session arriving after the page opened', () => {
  it('loads once the session arrives, while the page is open', () => {
    const {effects, actions$, http, store} = setUpEffects(TokensEffects, {
      providers: [provideMockStore({initialState: {session: {...INITIAL_SESSION_STATE}}})]
    })
    const emitted = collect(effects.loadTokens$)
    actions$.next(TokenActions.tokensPageOpened())
    http.expectNone((req) => req.url.startsWith('/api/'))

    store.setState(signedInAs('acme'))
    actions$.next(sessionLoaded({user: aUser()}))
    http.expectOne('/api/auth/token?organisation=acme').flush([aToken()])
    expect(emitted).toEqual([TokenActions.tokensLoaded({tokens: [aToken()]})])
  })

  it('does not load for a session or a switch that arrives once the page was left', () => {
    const {effects, actions$, http, store} = setUpEffects(TokensEffects, {
      providers: [provideMockStore({initialState: {session: {...INITIAL_SESSION_STATE}}})]
    })
    const emitted = collect(effects.loadTokens$)
    actions$.next(TokenActions.tokensPageOpened())
    actions$.next(TokenActions.tokensPageLeft())

    store.setState(signedInAs('acme'))
    actions$.next(sessionLoaded({user: aUser()}))
    http.expectNone((req) => req.url.startsWith('/api/'))
    expect(emitted).toEqual([])
  })

  it('reports a failed create as such, so the form can be used again', () => {
    const {effects, actions$, http} = setUpEffects(TokensEffects, {
      providers: [provideMockStore({initialState: signedInAs('acme')})]
    })
    const emitted = collect(effects.createToken$)
    actions$.next(TokenActions.createToken({organisation: 'acme', name: 'Jenkins'}))
    http.expectOne({method: 'POST', url: '/api/auth/token'}).flush(null, {status: 403, statusText: 'Forbidden'})
    expect(emitted[0]).toEqual(TokenActions.createFailed())
  })
})
