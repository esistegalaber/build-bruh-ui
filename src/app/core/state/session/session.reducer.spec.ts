import {sessionReducer} from './session.reducer'
import {organisationSwitched, sessionLoaded, signedOut} from './session.actions'
import {selectActiveOrganisation, selectOrganisations, selectSessionStatus, selectSignedInUser} from '../../index'
import {SessionState} from '../model'
import {aUser, anOrganisation} from '../../../../testing/data'
import {deepFreeze} from '../../../../testing/freeze'

const REMEMBERED = 'bb.activeOrganisation'

describe('sessionReducer', () => {
  const unknown = (): SessionState => ({status: 'unknown', user: null, organisations: [], activeOrganisation: null})
  const alpha = () => anOrganisation({login: 'Alpha', avatarUrl: 'https://avatars.githubusercontent.com/u/1'})
  const zeta = () => anOrganisation({login: 'zeta-org', avatarUrl: null})
  const load = (organisations = [alpha(), zeta()]) =>
    sessionReducer(deepFreeze(unknown()), sessionLoaded({user: deepFreeze(aUser({organisations}))}))

  beforeEach(() => localStorage.clear())
  afterEach(() => localStorage.clear())

  // TC4
  it('starts with an unknown session and no user', () => {
    expect(sessionReducer(undefined, {type: '@@init'})).toEqual({status: 'unknown', user: null, organisations: [], activeOrganisation: null})
  })

  // TC4
  it('is signed in with the user once it is loaded', () => {
    const user = aUser()
    expect(sessionReducer(deepFreeze(unknown()), sessionLoaded({user}))).toEqual({status: 'signedIn', user, organisations: [], activeOrganisation: null})
  })

  // TC4
  it.each([
    {from: 'an unknown session', state: unknown()},
    {from: 'a signed-in user', state: {status: 'signedIn', user: aUser(), organisations: [], activeOrganisation: null} as SessionState},
  ])('is signed out, with no user, from $from', ({state}) => {
    expect(sessionReducer(deepFreeze(state), signedOut())).toEqual({status: 'signedOut', user: null, organisations: [], activeOrganisation: null})
  })

  // TC1
  it('holds the user\'s organisations as sent and makes the first active when nothing is remembered', () => {
    const state = load()
    expect(state.organisations).toEqual([alpha(), zeta()])
    expect(state.activeOrganisation).toBe('Alpha')
  })

  // TC2
  it('opens on the remembered organisation, matched ignoring case, with the login the API sent', () => {
    localStorage.setItem(REMEMBERED, 'ZETA-ORG')
    expect(load().activeOrganisation).toBe('zeta-org')
  })

  // TC3
  it('falls back to the first organisation when the remembered one is not among the user\'s', () => {
    localStorage.setItem(REMEMBERED, 'gone-org')
    expect(load().activeOrganisation).toBe('Alpha')
  })

  // TC4
  it('has no active organisation for a user without organisations, even with one remembered', () => {
    localStorage.setItem(REMEMBERED, 'zeta-org')
    const state = load([])
    expect(state.organisations).toEqual([])
    expect(state.activeOrganisation).toBeNull()
  })

  // TC5
  it('makes the organisation switched to the active one', () => {
    const signedIn: SessionState = {status: 'signedIn', user: aUser({organisations: [alpha(), zeta()]}),
      organisations: [alpha(), zeta()], activeOrganisation: 'Alpha'}
    const state = sessionReducer(deepFreeze(signedIn), organisationSwitched({login: 'zeta-org'}))
    expect(state.activeOrganisation).toBe('zeta-org')
    expect(state.organisations).toEqual([alpha(), zeta()])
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

  // TC1
  it('select the organisations and the active organisation', () => {
    const organisations = [anOrganisation({login: 'Alpha'}), anOrganisation({login: 'zeta-org'})]
    const state = {session: {status: 'signedIn', user: aUser({organisations}), organisations, activeOrganisation: 'zeta-org'}}
    expect(selectOrganisations(state)).toBe(organisations)
    expect(selectActiveOrganisation(state)).toBe('zeta-org')
    const none = {session: {status: 'signedOut', user: null, organisations: [], activeOrganisation: null}}
    expect(selectOrganisations(none)).toEqual([])
    expect(selectActiveOrganisation(none)).toBeNull()
  })
})
