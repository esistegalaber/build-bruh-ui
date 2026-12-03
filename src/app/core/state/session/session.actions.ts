// STUB (red commit): the actions of the session slice.
import {createAction, props} from "@ngrx/store";
import {IUser} from "../model";

export const sessionLoaded = createAction('[SESSION] Loaded', props<{ user: IUser }>())
export const signedOut = createAction('[SESSION] Signed out')
