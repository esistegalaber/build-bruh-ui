import {Component} from '@angular/core'
import {TestBed} from '@angular/core/testing'
import {provideRouter, Route, Router} from '@angular/router'
import {MockStore, provideMockStore} from '@ngrx/store/testing'
import {editBuildSetRoutes} from './edit-build-set.routes'
import * as EditActions from './state/edit-build-sets.actions'
import * as CoreActions from '../core/actions'

@Component({template: ''})
class StubPage {}

describe('edit build set routes', () => {
  /** The real route tree with its guards, minus the lazily registered feature state and the page, which need no store of their own here. */
  function withoutFeatureState(routes: Route[]): Route[] {
    return routes.map(({providers, component, children, ...route}) => ({
      ...route,
      ...(component ? {component: StubPage} : {}),
      ...(children ? {children: withoutFeatureState(children)} : {})
    }))
  }

  async function open(url: string) {
    TestBed.configureTestingModule({
      providers: [provideRouter(withoutFeatureState(editBuildSetRoutes)), provideMockStore()]
    })
    const dispatched = vi.spyOn(TestBed.inject(MockStore), 'dispatch')
    await TestBed.inject(Router).navigateByUrl(url)
    return dispatched
  }

  // TC1
  it.each([
    '/new',
    '/staging',
    '/clone/staging'
  ])('fetches the projects when %s is opened', async (url) => {
    const dispatched = await open(url)
    expect(dispatched).toHaveBeenCalledWith(CoreActions.loadProjects())
  })

  // TC2 (guard)
  it.each([
    ['/new', EditActions.newBuildSet()],
    ['/staging', EditActions.loadBuildSetTemplate({name: 'staging'})],
    ['/clone/staging', EditActions.loadBuildSetTemplateToClone({name: 'staging'})]
  ])('still loads its build set when %s is opened', async (url, action) => {
    const dispatched = await open(url)
    expect(dispatched).toHaveBeenCalledWith(action)
  })
})
