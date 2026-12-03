import {createReducer, on} from "@ngrx/store";
import {IToken} from "../../core";
import * as TokenActions from "./tokens.actions";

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

export const tokensReducer = createReducer(
  INITIAL_TOKENS_STATE,
  on(TokenActions.tokensLoaded, (state, {tokens}): TokensState => ({...state, tokens})),
  on(TokenActions.createToken, (state): TokensState => ({...state, creating: true})),
  on(TokenActions.tokenCreated, (state, {token, secret}): TokensState =>
    ({...state, tokens: [token, ...state.tokens], createdSecret: secret, creating: false})),
  on(TokenActions.createFailed, (state): TokensState => ({...state, creating: false})),
  on(TokenActions.secretDismissed, TokenActions.tokensPageLeft, (state): TokensState => ({...state, createdSecret: null})),
  on(TokenActions.tokenRevoked, (state, {id, revokedAt}): TokensState =>
    ({...state, tokens: state.tokens.map((token) => token.id === id ? {...token, revokedAt} : token)}))
)
