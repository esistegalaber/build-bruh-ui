import {Injectable, inject} from "@angular/core";
import {HttpClient, HttpErrorResponse} from "@angular/common/http";
import {Actions, createEffect, ofType, ROOT_EFFECTS_INIT} from "@ngrx/effects";
import {Action} from "@ngrx/store";
import {Router} from "@angular/router";
import {EMPTY, Observable, of, switchMap} from "rxjs";
import {catchError, map, tap} from "rxjs/operators";
import {IUser} from "../model";
import {organisationSwitched, sessionLoaded, signedOut, signOutRequested} from "./session.actions";
import {ACTIVE_ORGANISATION_KEY} from "./session.reducer";
import {backendErrorOccurred} from "../alerts/alert.actions";
import {loadBuildStats} from "../stats/stats.state";
import * as CoreActions from "../../actions";
import {AppLocation} from "../../app.location";

@Injectable()
export class SessionEffects {
  private actions$ = inject(Actions);
  private http = inject(HttpClient);
  private router = inject(Router);
  private location = inject(AppLocation);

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

  /** Loads the app-wide data (stats, projects, servers) once the session is loaded, never before and never when signed out. */
  loadAppData$ = createEffect((): Observable<Action> => this.actions$.pipe(
    ofType(sessionLoaded),
    switchMap((): Action[] => [loadBuildStats(), CoreActions.loadProjects(), CoreActions.loadServers()])
  ))

  /**
   * After a switch of organisation, goes to the home page (a page showing a named row would answer 404 for the new organisation) and loads the
   * app-wide data again; the meta-reducer has cleared the old. The home page loads its own data (it is open when the router is already there).
   */
  reloadOnOrganisationSwitch$ = createEffect((): Observable<Action> => this.actions$.pipe(
    ofType(organisationSwitched),
    switchMap(() => this.router.navigateByUrl('/home')),
    switchMap((): Action[] => [loadBuildStats(), CoreActions.loadProjects(), CoreActions.loadServers()])
  ))

  /**
   * Ends the session at the API, then loads /login as a full page, so that no store data of the previous user remains. A 401 means there was no
   * session to end. Any other failure is an alert, and the user stays signed in. (/api/auth/logout is not /api/v1: no team header.)
   */
  signOut$ = createEffect(() => this.actions$.pipe(
    ofType(signOutRequested),
    switchMap((): Observable<Action> => this.http.post<void>('/api/auth/logout', null).pipe(
      tap(() => this.location.assign('/login')),
      switchMap(() => EMPTY),
      catchError((errorResponse: HttpErrorResponse): Observable<Action> => {
        if (errorResponse.status === 401) {
          this.location.assign('/login')
          return EMPTY
        }
        return of(backendErrorOccurred({errorResponse}))
      })
    ))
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
