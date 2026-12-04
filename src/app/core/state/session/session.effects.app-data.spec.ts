import {SessionEffects} from './session.effects'
import {sessionLoaded, signedOut} from './session.actions'
import {loadBuildStats} from '../stats/stats.state'
import * as CoreActions from '../../actions'
import {collect, setUpEffects} from '../../../../testing/effects'
import {aUser} from '../../../../testing/data'

describe('SessionEffects: the app-wide data', () => {
  const types = (actions: { type: string }[]) => actions.map((action) => action.type).sort()

  // TC6
  it('loads the stats, projects, servers and label definitions once the session is loaded, and nothing when it is signed out', () => {
    const {effects, actions$} = setUpEffects(SessionEffects)
    const emitted = collect(effects.loadAppData$)
    actions$.next(signedOut())
    expect(emitted, 'after signedOut').toEqual([])
    actions$.next(sessionLoaded({user: aUser()}))
    expect(types(emitted)).toEqual(types([loadBuildStats(), CoreActions.loadProjects(), CoreActions.loadServers(), CoreActions.loadLabelDefinitions()]))
    actions$.next(signedOut())
    expect(emitted, 'after signedOut again').toHaveLength(4)
  })
})
