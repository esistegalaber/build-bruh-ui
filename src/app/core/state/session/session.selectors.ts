import {createFeatureSelector, createSelector} from "@ngrx/store";
import {IOrganisation, SessionState} from "../model";

const selectSession = createFeatureSelector<SessionState>('session')

export const selectSessionStatus = createSelector(selectSession, (session) => session.status)
export const selectSignedInUser = createSelector(selectSession, (session) => session.user)
export const selectOrganisations = createSelector(selectSession, (): IOrganisation[] => {
  throw new Error('not implemented: selectOrganisations')
})
export const selectActiveOrganisation = createSelector(selectSession, (): string | null => {
  throw new Error('not implemented: selectActiveOrganisation')
})
