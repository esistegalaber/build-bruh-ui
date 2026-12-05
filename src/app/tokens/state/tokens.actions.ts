import {createAction, props} from "@ngrx/store";
import {IToken} from "../../core";

/** The page opened: load the active organisation's tokens. */
export const tokensPageOpened = createAction('[TOKENS] PAGE-OPENED')
/** The page was left: forget the secret. */
export const tokensPageLeft = createAction('[TOKENS] PAGE-LEFT')
export const tokensLoaded = createAction('[TOKENS] LOADED', props<{ tokens: IToken[] }>())
export const createToken = createAction('[TOKENS] CREATE', props<{ organisation: string, name: string }>())
export const tokenCreated = createAction('[TOKENS] CREATED', props<{ token: IToken, secret: string }>())
/** The create request failed: the form can be used again. */
export const createFailed = createAction('[TOKENS] CREATE-FAILED')
/** The dialog with the secret was closed. */
export const secretDismissed = createAction('[TOKENS] SECRET-DISMISSED')
export const revokeToken = createAction('[TOKENS] REVOKE', props<{ id: number }>())
export const tokenRevoked = createAction('[TOKENS] REVOKED', props<{ id: number, revokedAt: string }>())
