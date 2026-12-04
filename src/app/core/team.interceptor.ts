import {HttpInterceptorFn} from '@angular/common/http'

/** Stub: adds `X-Build-Bruh-Team` to `/api/v1` requests and turns a 401 from them into a sign-out. Not implemented yet. */
export const teamInterceptor: HttpInterceptorFn = (req, next) => next(req)
