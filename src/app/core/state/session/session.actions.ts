import {createAction, props} from "@ngrx/store";
import {IUser} from "../model";

export const sessionLoaded = createAction('[SESSION] Loaded', props<{ user: IUser }>())
export const signedOut = createAction('[SESSION] Signed out')
export const signOutRequested = createAction('[SESSION] Sign out requested')
export const organisationSwitched = createAction('[SESSION] Organisation switched', props<{ login: string }>())
