import {INITIAL_TOKENS_STATE, tokensReducer} from './tokens.reducer'
import * as TokenActions from './tokens.actions'
import {aToken} from '../../../testing/data'
import {deepFreeze} from '../../../testing/freeze'

describe('tokensReducer when creating fails', () => {
  it('is not creating any more, and leaves the list and the secret as they are', () => {
    const before = deepFreeze({tokens: [aToken()], createdSecret: null, creating: true})
    expect(tokensReducer(before, TokenActions.createFailed())).toEqual({...INITIAL_TOKENS_STATE, tokens: [aToken()], creating: false})
  })
})
