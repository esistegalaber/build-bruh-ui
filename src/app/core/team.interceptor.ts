import {HttpErrorResponse, HttpInterceptorFn} from '@angular/common/http'
import {inject} from '@angular/core'
import {Router} from '@angular/router'
import {Store} from '@ngrx/store'
import {catchError, EMPTY, switchMap, take, throwError} from 'rxjs'
import {selectActiveOrganisation} from './state/session/session.selectors'
import {signedOut} from './state/session/session.actions'

const TEAM_HEADER = 'X-Build-Bruh-Team'
const API_PREFIX = '/api/v1/'

/**
 * Adds `X-Build-Bruh-Team` (the active organisation's login) to `/api/v1` requests, read from the store at send time,
 * and none when there is no active organisation. A 401 answer to such a request means the session has ended:
 * it signs the user out, opens `/login?expired` and swallows the error, so no effect raises an alert.
 * Other URLs and other statuses pass through unchanged.
 */
export const teamInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(API_PREFIX)) return next(req)
  const store = inject(Store)
  const router = inject(Router)
  return store.select(selectActiveOrganisation).pipe(
    take(1),
    switchMap((login) => next(login ? req.clone({setHeaders: {[TEAM_HEADER]: login}}) : req)),
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && error.status === 401) {
        store.dispatch(signedOut())
        void router.navigateByUrl('/login?expired')
        return EMPTY
      }
      return throwError(() => error)
    })
  )
}
