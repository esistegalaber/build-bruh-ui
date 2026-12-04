import {CanActivateChildFn} from '@angular/router'

/** Stub: lets signed-in users through and sends everyone else to `/login`. Not implemented yet. */
export const signedInGuard: CanActivateChildFn = () => {
  throw new Error('signedInGuard: not implemented')
}
