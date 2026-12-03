import {Injectable} from "@angular/core";
import {createEffect} from "@ngrx/effects";
import {Action} from "@ngrx/store";
import {Observable} from "rxjs";

// not implemented yet: the effects load, create and revoke tokens
@Injectable()
export class TokensEffects {
  loadTokens$ = createEffect((): Observable<Action> => new Observable<Action>((subscriber) => subscriber.complete()))
  createToken$ = createEffect((): Observable<Action> => new Observable<Action>((subscriber) => subscriber.complete()))
  revokeToken$ = createEffect((): Observable<Action> => new Observable<Action>((subscriber) => subscriber.complete()))
}
