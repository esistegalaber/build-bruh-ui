import {SessionEffects} from './session.effects'
import {sessionLoaded, signedOut} from './session.actions'
import {loadBuildStats} from '../stats/stats.state'
import * as CoreActions from '../../actions'
import {collect, setUpEffects} from '../../../../testing/effects'
import {aUser} from '../../../../testing/data'

describe('SessionEffects: the app-wide data', () => {
  const types = (actions: { type: string }[]) => actions.map((action) => action.type).sort()

  // data-contract-copy TC6
  it('loads the stats, projects and servers, and no label definitions or settings, once the session is loaded, and nothing when it is signed out', () => {
    const {effects, actions$, http} = setUpEffects(SessionEffects)
    const emitted = collect(effects.loadAppData$)
    actions$.next(signedOut())
    expect(emitted, 'after signedOut').toEqual([])
    actions$.next(sessionLoaded({user: aUser()}))
    expect(types(emitted)).toEqual(types([loadBuildStats(), CoreActions.loadProjects(), CoreActions.loadServers()]))
    expect(types(emitted).filter((type) => /label/i.test(type)), 'label actions').toEqual([])
    http.expectNone((request) => /label-(definitions|settings)/.test(request.url))
    actions$.next(signedOut())
    expect(emitted, 'after signedOut again').toHaveLength(3)
  })
})
