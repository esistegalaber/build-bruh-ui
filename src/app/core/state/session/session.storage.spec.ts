import {sessionReducer} from './session.reducer'
import {organisationSwitched, sessionLoaded} from './session.actions'
import {SessionEffects} from './session.effects'
import {SessionState} from '../model'
import {setUpEffects} from '../../../../testing/effects'
import {aUser, anOrganisation} from '../../../../testing/data'

/** A browser whose storage can't be used (blocked, or full) must not break the session. */
describe('session with an unusable localStorage', () => {
  const unknown: SessionState = {status: 'unknown', user: null, organisations: [], activeOrganisation: null}

  afterEach(() => vi.restoreAllMocks())

  it('opens on the first organisation when the remembered one can not be read', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    const organisations = [anOrganisation({login: 'Alpha'}), anOrganisation({login: 'zeta-org'})]
    const state = sessionReducer(unknown, sessionLoaded({user: aUser({organisations})}))
    expect(state.activeOrganisation).toBe('Alpha')
  })

  it('still switches when the choice can not be stored', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('full')
    })
    const {effects, actions$} = setUpEffects(SessionEffects)
    effects.rememberOrganisation$.subscribe()
    expect(() => actions$.next(organisationSwitched({login: 'zeta-org'}))).not.toThrow()
  })
})
