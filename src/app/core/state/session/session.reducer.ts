import {createReducer, on} from "@ngrx/store";
import {IOrganisation, SessionState} from "../model";
import {organisationSwitched, sessionLoaded, signedOut} from "./session.actions";

/** The localStorage key of the organisation used last in this browser (one per browser, not per user). */
export const ACTIVE_ORGANISATION_KEY = 'bb.activeOrganisation'

export const INITIAL_SESSION_STATE: SessionState = {
  status: 'unknown',
  user: null,
  organisations: [],
  activeOrganisation: null
}

/** The remembered login, or null when none is stored or the storage can't be read. */
function remembered(): string | null {
  try {
    return localStorage.getItem(ACTIVE_ORGANISATION_KEY)
  } catch {
    return null
  }
}

/** The login, as the API sent it, of the remembered organisation (ignoring case) if the user still belongs to it, else of the first one, else null. */
function initialActive(organisations: IOrganisation[]): string | null {
  const last = remembered()?.toLowerCase()
  const match = last ? organisations.find((organisation) => organisation.login.toLowerCase() === last) : undefined
  return (match ?? organisations[0])?.login ?? null
}

export const sessionReducer = createReducer(
  INITIAL_SESSION_STATE,
  on(sessionLoaded, (_, {user}): SessionState => ({
    status: 'signedIn',
    user,
    organisations: user.organisations,
    activeOrganisation: initialActive(user.organisations)
  })),
  on(organisationSwitched, (state, {login}): SessionState => ({...state, activeOrganisation: login})),
  on(signedOut, (): SessionState => ({status: 'signedOut', user: null, organisations: [], activeOrganisation: null}))
)
