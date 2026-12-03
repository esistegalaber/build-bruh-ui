import {FEATURE_TOKENS, INITIAL_TOKENS_STATE, tokensReducer, TokensState} from './tokens.reducer'
import * as TokenActions from './tokens.actions'
import {aToken} from '../../../testing/data'
import {deepFreeze} from '../../../testing/freeze'

const older = aToken({id: 1, name: 'Old pipeline', createdAt: '2026-11-01T12:00:00Z'})
const newer = aToken({id: 2, name: 'Jenkins'})

describe('tokensReducer', () => {
  // TC1
  it('is registered as "tokens", starts empty and holds the list the API sent, in its order', () => {
    expect(FEATURE_TOKENS).toBe('tokens')
    expect(tokensReducer(undefined, {type: '@@init'})).toEqual({tokens: [], createdSecret: null, creating: false})
    const state = tokensReducer(deepFreeze({...INITIAL_TOKENS_STATE}), TokenActions.tokensLoaded({tokens: deepFreeze([newer, older])}))
    expect(state.tokens).toEqual([newer, older])
  })

  // TC1
  it('replaces the list when another organisation is loaded', () => {
    const acme: TokensState = deepFreeze({...INITIAL_TOKENS_STATE, tokens: [newer, older]})
    expect(tokensReducer(acme, TokenActions.tokensLoaded({tokens: []})).tokens).toEqual([])
  })

  // TC4
  it('is creating from the create request until the token comes back', () => {
    const creating = tokensReducer(deepFreeze({...INITIAL_TOKENS_STATE}), TokenActions.createToken({organisation: 'acme', name: 'Jenkins'}))
    expect(creating.creating).toBe(true)
    const created = tokensReducer(creating, TokenActions.tokenCreated({token: newer, secret: 'bruh_Zf3k9QpA0123'}))
    expect(created.creating).toBe(false)
  })

  // TC5
  it('puts a created token on top of the list and holds its secret', () => {
    const before: TokensState = deepFreeze({tokens: [older], createdSecret: null, creating: true})
    const state = tokensReducer(before, TokenActions.tokenCreated({token: deepFreeze(newer), secret: 'bruh_Zf3k9QpA0123'}))
    expect(state.tokens).toEqual([newer, older])
    expect(state.createdSecret).toBe('bruh_Zf3k9QpA0123')
    expect(state.creating).toBe(false)
  })

  // TC6
  it('forgets the secret, and only the secret, when the dialog is closed', () => {
    const before: TokensState = deepFreeze({tokens: [newer, older], createdSecret: 'bruh_Zf3k9QpA0123', creating: false})
    const state = tokensReducer(before, TokenActions.secretDismissed())
    expect(state.createdSecret).toBeNull()
    expect(state.tokens).toEqual([newer, older])
  })

  // TC6
  it('forgets the secret when the page is left', () => {
    const before: TokensState = deepFreeze({tokens: [newer, older], createdSecret: 'bruh_Zf3k9QpA0123', creating: false})
    expect(tokensReducer(before, TokenActions.tokensPageLeft()).createdSecret).toBeNull()
  })

  // TC7
  it('marks a revoked token with its revocation date and leaves the others as they are', () => {
    const before: TokensState = deepFreeze({tokens: [newer, older], createdSecret: null, creating: false})
    const state = tokensReducer(before, TokenActions.tokenRevoked({id: 2, revokedAt: '2026-12-05T12:00:00Z'}))
    expect(state.tokens).toEqual([{...newer, revokedAt: '2026-12-05T12:00:00Z'}, older])
  })
})
