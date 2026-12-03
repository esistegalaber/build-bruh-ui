import {createReducer, on} from "@ngrx/store";
import {SessionState} from "../model";
import {sessionLoaded, signedOut} from "./session.actions";

export const INITIAL_SESSION_STATE: SessionState = {
  status: 'unknown',
  user: null,
  organisations: [],
  activeOrganisation: null
}
export const sessionReducer = createReducer(
  INITIAL_SESSION_STATE,
  on(sessionLoaded, (): SessionState => {
    throw new Error('not implemented: sessionLoaded holds the organisations and the active one')
  }),
  on(signedOut, (): SessionState => ({status: 'signedOut', user: null, organisations: [], activeOrganisation: null}))
)
