import {ActionReducer} from '@ngrx/store'

/** Stands in for the meta-reducer that clears the data slices on `organisationSwitched`. Not implemented yet. */
export function resetOnOrganisationSwitch<S>(reducer: ActionReducer<S>): ActionReducer<S> {
  return reducer
}
