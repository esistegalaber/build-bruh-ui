import {sessionReducer} from './session.reducer'
import {sessionLoaded, signedOut} from './session.actions'
import {selectSessionStatus, selectSignedInUser} from '../../index'
import {SessionState} from '../model'
import {aUser} from '../../../../testing/data'
import {deepFreeze} from '../../../../testing/freeze'

describe('sessionReducer', () => {
  const unknown = (): SessionState => ({status: 'unknown', user: null})

  // TC4
  it('starts with an unknown session and no user', () => {
    expect(sessionReducer(undefined, {type: '@@init'})).toEqual({status: 'unknown', user: null})
  })

  // TC4
  it('is signed in with the user once it is loaded', () => {
    const user = aUser()
    expect(sessionReducer(deepFreeze(unknown()), sessionLoaded({user}))).toEqual({status: 'signedIn', user})
  })

  // TC4
  it.each([
    {from: 'an unknown session', state: unknown()},
    {from: 'a signed-in user', state: {status: 'signedIn', user: aUser()} as SessionState},
  ])('is signed out, with no user, from $from', ({state}) => {
    expect(sessionReducer(deepFreeze(state), signedOut())).toEqual({status: 'signedOut', user: null})
  })
})

describe('session selectors', () => {
  // TC4
  it('select the status and the signed-in user', () => {
    const user = aUser()
    const signedIn = {session: {status: 'signedIn', user}}
    expect(selectSessionStatus(signedIn)).toBe('signedIn')
    expect(selectSignedInUser(signedIn)).toBe(user)
    const none = {session: {status: 'signedOut', user: null}}
    expect(selectSessionStatus(none)).toBe('signedOut')
    expect(selectSignedInUser(none)).toBeNull()
    expect(selectSessionStatus({session: {status: 'unknown', user: null}})).toBe('unknown')
  })
})
