import {ActionReducer} from '@ngrx/store'
import {organisationSwitched} from './session/session.actions'

/** The slices that survive a switch of organisation: who is signed in, the layout and the alert are not the previous organisation's data. */
const KEPT_SLICES = ['session', 'nav', 'alert']

/**
 * Meta-reducer: on `organisationSwitched` every slice but `session`, `nav` and `alert` gets `undefined`, so its reducer (root or lazy)
 * starts again from its initial state and nothing of the previous organisation stays. Any other action passes through unchanged.
 */
export function resetOnOrganisationSwitch<S>(reducer: ActionReducer<S>): ActionReducer<S> {
  return (state, action) => {
    if (action.type !== organisationSwitched.type || !state) {
      return reducer(state, action)
    }
    const cleared = Object.fromEntries(
      Object.entries(state as Record<string, unknown>).map(([slice, value]) => [slice, KEPT_SLICES.includes(slice) ? value : undefined])
    )
    return reducer(cleared as S, action)
  }
}
