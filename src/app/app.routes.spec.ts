import {TestBed} from '@angular/core/testing'
import {Route, provideRouter, Router} from '@angular/router'
import {provideStore} from '@ngrx/store'
import {provideEffects} from '@ngrx/effects'
import {appRoutes} from './app.routes'
import {INITIAL_SESSION_STATE} from './core/state/session/session.reducer'
import {signedInGuard} from './core/signed-in.guard'

describe('app routes', () => {
  interface Page {
    path: string
    guarded: boolean
  }

  const guards = (route: Route) => [...(route.canActivate ?? []), ...(route.canActivateChild ?? [])]

  /** every page (a route that isn't a redirect or a componentless parent) with its full path, and whether signedInGuard sits on it or above it */
  function pages(routes: Route[], prefix = '', guarded = false): Page[] {
    return routes.flatMap((route) => {
      const path = [prefix, route.path].filter(Boolean).join('/')
      const underGuard = guarded || guards(route).includes(signedInGuard)
      if (route.redirectTo !== undefined) return []
      if (route.children) return pages(route.children, path, underGuard)
      return [{path, guarded: underGuard}]
    })
  }

  // TC5
  it('puts every page except login under signedInGuard, and login not', () => {
    const all = pages(appRoutes)
    expect(all.map((page) => page.path).sort()).toEqual(
      ['build-sets', 'builds', 'deployments', 'edit-build-set', 'home', 'login', 'projects', 'servers', 'tokens'])
    const unguarded = all.filter((page) => !page.guarded).map((page) => page.path)
    expect(unguarded, 'pages without signedInGuard').toEqual(['login'])
  })

  // TC4 (task 02-gitlab-button, guard)
  it('lands a signed-out visitor who navigates to /tokens on /login', async () => {
    TestBed.configureTestingModule({
      providers: [provideRouter(appRoutes), provideStore({session: () => ({...INITIAL_SESSION_STATE, status: 'signedOut' as const})}), provideEffects()]
    })
    const router = TestBed.inject(Router)
    await router.navigateByUrl('/tokens')
    expect(router.url).toBe('/login')
  })

  // data-contract-copy TC2
  it('has no labels page', () => {
    const paths: (string | undefined)[] = []
    const collect = (routes: Route[]) => routes.forEach((route) => {
      paths.push(route.path)
      if (route.children) collect(route.children)
    })
    collect(appRoutes)
    expect(paths).not.toContain('labels')
    expect(pages(appRoutes).map((page) => page.path)).not.toContain('labels')
  })

  // TC5
  it('still redirects the empty path to home', () => {
    const redirects: Route[] = []
    const collect = (routes: Route[]) => routes.forEach((route) => {
      if (route.redirectTo !== undefined) redirects.push(route)
      if (route.children) collect(route.children)
    })
    collect(appRoutes)
    expect(redirects.map((route) => [route.path, route.redirectTo])).toContainEqual(['', 'home'])
  })
})
