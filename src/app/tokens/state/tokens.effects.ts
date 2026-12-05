import {Injectable, inject} from "@angular/core";
import {HttpClient} from "@angular/common/http";
import {Actions, createEffect, ofType} from "@ngrx/effects";
import {Action, Store} from "@ngrx/store";
import {merge, Observable, of, switchMap, takeUntil} from "rxjs";
import {catchError, concatMap, filter, map, mergeMap, withLatestFrom} from "rxjs/operators";
import {Buildz, IToken, ITokenCreated, selectActiveOrganisation} from "../../core";
import {backendErrorOccurred} from "../../core/state/alerts/alert.actions";
import {organisationSwitched, sessionLoaded} from "../../core/state/session/session.actions";
import * as TokenActions from "./tokens.actions";

/** The user contract's token endpoint (not under `/api/v1`). */
const API = '/api/auth/token'

@Injectable()
export class TokensEffects {
  private actions$ = inject(Actions);
  private http = inject(HttpClient);
  private store = inject<Store<Buildz>>(Store);

  /**
   * Loads the active organisation's tokens when the page opens, and, while it is open, whenever the organisation is
   * switched or the session arrives (a direct visit opens the page before the API has said who is signed in).
   * Nothing is called while there is no active organisation: nobody is signed in, or the user has none.
   */
  loadTokens$ = createEffect((): Observable<Action> => this.actions$.pipe(
    ofType(TokenActions.tokensPageOpened),
    switchMap(() => merge(
      of(null),
      this.actions$.pipe(ofType(organisationSwitched, sessionLoaded))
    ).pipe(takeUntil(this.actions$.pipe(ofType(TokenActions.tokensPageLeft))))),
    withLatestFrom(this.store.select(selectActiveOrganisation)),
    filter(([, organisation]) => organisation !== null),
    switchMap(([, organisation]) => this.http.get<IToken[]>(API, {params: {organisation: organisation!}}).pipe(
      map((tokens): Action => TokenActions.tokensLoaded({tokens})),
      catchError((errorResponse) => of(backendErrorOccurred({errorResponse})))
    ))
  ))

  createToken$ = createEffect((): Observable<Action> => this.actions$.pipe(
    ofType(TokenActions.createToken),
    concatMap(({organisation, name}) => this.http.post<ITokenCreated>(API, {organisation, name}).pipe(
      map(({token, secret}): Action => TokenActions.tokenCreated({token, secret})),
      catchError((errorResponse): Observable<Action> => of(TokenActions.createFailed(), backendErrorOccurred({errorResponse})))
    ))
  ))

  revokeToken$ = createEffect((): Observable<Action> => this.actions$.pipe(
    ofType(TokenActions.revokeToken),
    mergeMap(({id}) => this.http.delete(`${API}/${id}`).pipe(
      // the API answers 204 with no body: the revocation date is the time of the answer
      map((): Action => TokenActions.tokenRevoked({id, revokedAt: new Date().toISOString()})),
      catchError((errorResponse) => of(backendErrorOccurred({errorResponse})))
    ))
  ))
}
