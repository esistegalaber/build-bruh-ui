import {createFeatureSelector, createSelector} from "@ngrx/store";
import {IOrganisation, SessionState} from "../model";

const selectSession = createFeatureSelector<SessionState>('session')

export const selectSessionStatus = createSelector(selectSession, (session) => session.status)
export const selectSignedInUser = createSelector(selectSession, (session) => session.user)
export const selectOrganisations = createSelector(selectSession, (session): IOrganisation[] => session.organisations)
export const selectActiveOrganisation = createSelector(selectSession, (session): string | null => session.activeOrganisation)
