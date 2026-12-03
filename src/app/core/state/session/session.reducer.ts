import {createReducer, on} from "@ngrx/store";
import {SessionState} from "../model";
import {sessionLoaded, signedOut} from "./session.actions";

export const INITIAL_SESSION_STATE: SessionState = {
  status: 'unknown',
  user: null
}
export const sessionReducer = createReducer(
  INITIAL_SESSION_STATE,
  on(sessionLoaded, (_state: SessionState, {user}): SessionState => ({status: 'signedIn', user})),
  on(signedOut, (): SessionState => ({status: 'signedOut', user: null}))
)
