import {createFeatureSelector, createSelector} from "@ngrx/store";
import {FEATURE_TOKENS, TokensState} from "./tokens.reducer";

export const tokensState = createFeatureSelector<TokensState>(FEATURE_TOKENS)
export const theTokens = createSelector(tokensState, (state) => state.tokens)
export const theCreatedSecret = createSelector(tokensState, (state) => state.createdSecret)
export const isCreatingToken = createSelector(tokensState, (state) => state.creating)
