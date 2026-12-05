import {inject} from '@angular/core'
import {CanActivateChildFn, Router} from '@angular/router'
import {Store} from '@ngrx/store'
import {filter, map, take} from 'rxjs'
import {selectSessionStatus} from './state/session/session.selectors'

/** Waits until the session is known, then lets a signed-in user through and sends everyone else to `/login`. */
export const signedInGuard: CanActivateChildFn = () => {
  const router = inject(Router)
  return inject(Store).select(selectSessionStatus).pipe(
    filter((status) => status !== 'unknown'),
    take(1),
    map((status) => status === 'signedIn' || router.createUrlTree(['/login']))
  )
}
