import {Route} from "@angular/router";
import {provideState} from "@ngrx/store";
import {provideEffects} from "@ngrx/effects";
import {TokensPage} from "./tokens.page";
import {FEATURE_TOKENS, tokensReducer} from "./state/tokens.reducer";
import {TokensEffects} from "./state/tokens.effects";

export const tokensRoutes: Route[] = [
  {
    path: '',
    component: TokensPage,
    providers: [
      provideState(FEATURE_TOKENS, tokensReducer),
      provideEffects(TokensEffects)
    ]
  }
]
