import {createReducer} from "@ngrx/store";
import {IToken} from "../../core";

export const FEATURE_TOKENS = 'tokens'

export interface TokensState {
  /** the active organisation's tokens, newest first */
  tokens: IToken[]
  /** the secret of the token just created; held only until the dialog is closed or the page left */
  createdSecret: string | null
  /** a create request is running */
  creating: boolean
}

export const INITIAL_TOKENS_STATE: TokensState = {
  tokens: [],
  createdSecret: null,
  creating: false
}

// not implemented yet
export const tokensReducer = createReducer(INITIAL_TOKENS_STATE)
