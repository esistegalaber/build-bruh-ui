import {createFeatureSelector, createSelector} from "@ngrx/store";
import {SessionState} from "../model";

const selectSession = createFeatureSelector<SessionState>('session')

export const selectSessionStatus = createSelector(selectSession, (session) => session.status)
export const selectSignedInUser = createSelector(selectSession, (session) => session.user)
