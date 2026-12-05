import {Injectable, inject} from "@angular/core";
import {HttpClient, HttpErrorResponse} from "@angular/common/http";
import {Actions, createEffect, ofType, ROOT_EFFECTS_INIT} from "@ngrx/effects";
import {Action} from "@ngrx/store";
import {Observable, of, switchMap} from "rxjs";
import {catchError, map, tap} from "rxjs/operators";
import {IUser} from "../model";
import {organisationSwitched, sessionLoaded, signedOut} from "./session.actions";
import {ACTIVE_ORGANISATION_KEY} from "./session.reducer";
import {backendErrorOccurred} from "../alerts/alert.actions";
import {loadBuildStats} from "../stats/stats.state";
import * as CoreActions from "../../actions";

@Injectable()
export class SessionEffects {
  private actions$ = inject(Actions);
  private http = inject(HttpClient);

  /** Asks the API who is signed in, once at start. A 401 only means nobody is; any other failure is signed out and an alert. */
  loadSession$ = createEffect((): Observable<Action> => this.actions$.pipe(
    ofType(ROOT_EFFECTS_INIT),
    switchMap(() => this.http.get<IUser>('/api/auth/user').pipe(
      map((user: IUser): Action => sessionLoaded({user})),
      catchError((errorResponse: HttpErrorResponse): Observable<Action> => errorResponse.status === 401
        ? of(signedOut())
        : of(signedOut(), backendErrorOccurred({errorResponse})))
    ))
  ))

  /** Loads the app-wide data (stats, projects, servers, label definitions) once the session is loaded, never before and never when signed out. */
  loadAppData$ = createEffect((): Observable<Action> => this.actions$.pipe(
    ofType(sessionLoaded),
    switchMap((): Action[] => [loadBuildStats(), CoreActions.loadProjects(), CoreActions.loadServers(), CoreActions.loadLabelDefinitions()])
  ))

  /** Remembers the active organisation in this browser. */
  rememberOrganisation$ = createEffect(() => this.actions$.pipe(
    ofType(organisationSwitched),
    tap(({login}) => {
      try {
        localStorage.setItem(ACTIVE_ORGANISATION_KEY, login)
      } catch {
        // storage is full or blocked: the switch still holds for this visit
      }
    })
  ), {dispatch: false})
}
