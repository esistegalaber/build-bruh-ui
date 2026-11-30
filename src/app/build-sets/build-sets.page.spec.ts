import {TestBed} from '@angular/core/testing'
import {provideRouter} from '@angular/router'
import {MockStore, provideMockStore} from '@ngrx/store/testing'
import {BuildSetsPage} from './build-sets.page'
import * as BuildSetActions from './state/build-sets.actions'
import {FEATURE_BUILD_SETS} from './state/build-sets.model'
import {build} from '../../testing/data'
import {IBuildSet, theLabelDefinitions} from '../core'

describe('BuildSetsPage', () => {
  const summaries = [{name: 'main', projects: 2, pinned: 1}, {name: 'feature-test-stage-1', projects: 0, pinned: 0}]
  const templates = [
    {id: 1, name: 'main', buildTemplates: [
      {project: 'backend', branch: 'main', buildNumber: 9, labels: {}},
      {project: 'frontend', branch: 'main', buildNumber: null, labels: {}}
    ]},
    {id: 2, name: 'feature-test-stage-1', buildTemplates: []}
  ]
  const loadedMain = () => ({name: 'main', builds: {backend: build(9, 'backend', 'main', 9)}})

  /** The build sets slice as the page finds it: the selected set, what has loaded of it, and whether loading failed. */
  async function render(selected: string | null, buildSet: IBuildSet | null = selected ? loadedMain() : null, loadFailed = false) {
    TestBed.configureTestingModule({
      imports: [BuildSetsPage],
      providers: [
        provideRouter([]),
        provideMockStore({
          initialState: {[FEATURE_BUILD_SETS]: {templates, selected, buildSet, loadFailed}},
          selectors: [{selector: theLabelDefinitions, value: []}]
        })
      ]
    })
    const dispatched = vi.spyOn(TestBed.inject(MockStore), 'dispatch')
    const fixture = TestBed.createComponent(BuildSetsPage)
    await fixture.whenStable()
    const byTestId = (id: string) => fixture.nativeElement.querySelector(`[data-testid="${id}"]`) as HTMLElement
    const card = () => byTestId('build-set-card')
    const loadingStatus = () => card().querySelector('[role="status"]') as HTMLElement | null
    return {fixture, dispatched, byTestId, card, loadingStatus}
  }

  it('asks to choose a build set while none is selected', async () => {
    const {byTestId} = await render(null)
    expect(byTestId('build-set-none')).toBeTruthy()
    expect(byTestId('build-set-card')).toBeNull()
    expect(byTestId('build-set-add').getAttribute('href')).toBe('/edit-build-set')
  })

  it('loads the chosen build set', async () => {
    const {byTestId, dispatched} = await render(null)
    byTestId('build-set-name-main').click()
    expect(dispatched).toHaveBeenCalledWith(BuildSetActions.loadBuildSetOf({templateName: 'main'}))
  })

  // TC2
  it('shows the selected build set and its actions at once, while its builds load', async () => {
    const {byTestId, card, loadingStatus} = await render('main', null)
    expect(card().querySelector('h2')?.textContent?.trim()).toBe('Builds of main')
    expect(byTestId('build-set-edit').getAttribute('href')).toBe('/edit-build-set/main')
    expect(byTestId('build-set-clone').getAttribute('href')).toBe('/edit-build-set/clone/main')
    expect(loadingStatus()?.textContent?.trim()).toBe('Loading builds…')
    expect(byTestId('build-row')).toBeNull()
    expect(byTestId('build-set-empty')).toBeNull()
  })

  // TC3
  it('deletes the selected build set, named in the confirmation, while its builds load', async () => {
    const {fixture, byTestId, dispatched} = await render('main', null)
    byTestId('build-set-delete').click()
    await fixture.whenStable()
    expect(byTestId('delete-confirmation-dialog').textContent).toContain('Delete main?')
    byTestId('delete-confirm').click()
    await fixture.whenStable()
    expect(dispatched).toHaveBeenCalledWith(BuildSetActions.deleteBuildSetTemplate({name: 'main'}))
  })

  // TC6
  it('shows the loaded build set: heading, actions and builds', async () => {
    const {byTestId, card, loadingStatus} = await render('main')
    expect(card().querySelector('h2')?.textContent?.trim()).toBe('Builds of main')
    expect(byTestId('build-set-edit').getAttribute('href')).toBe('/edit-build-set/main')
    expect(byTestId('build-set-clone').getAttribute('href')).toBe('/edit-build-set/clone/main')
    expect(byTestId('build-9')).toBeTruthy()
    expect(loadingStatus()).toBeNull()
  })

  // TC10
  it('says the builds could not be loaded, and keeps the heading and actions of the selected set', async () => {
    const {byTestId, card, loadingStatus} = await render('main', null, true)
    expect(card().textContent?.replace(/\s+/g, ' ')).toContain("The builds of main couldn't be loaded. Select the set again to retry.")
    expect(loadingStatus()).toBeNull()
    expect(byTestId('build-row')).toBeNull()
    expect(card().querySelector('h2')?.textContent?.trim()).toBe('Builds of main')
    expect(byTestId('build-set-edit').getAttribute('href')).toBe('/edit-build-set/main')
    expect(byTestId('build-set-clone').getAttribute('href')).toBe('/edit-build-set/clone/main')
  })

  it('deletes only after the confirmation, which starts on Cancel', async () => {
    const {fixture, byTestId, dispatched} = await render('main')
    const dialog = byTestId('delete-confirmation-dialog')
    expect(dialog.classList).not.toContain('modal-open')
    byTestId('build-set-delete').click()
    await fixture.whenStable()
    expect(dialog.classList).toContain('modal-open')
    expect(dialog.textContent).toContain('Delete main?')
    expect(document.activeElement).toBe(byTestId('delete-cancel'))
    expect(dispatched).not.toHaveBeenCalledWith(BuildSetActions.deleteBuildSetTemplate({name: 'main'}))
    byTestId('delete-confirm').click()
    await fixture.whenStable()
    expect(dispatched).toHaveBeenCalledWith(BuildSetActions.deleteBuildSetTemplate({name: 'main'}))
    expect(dialog.classList).not.toContain('modal-open')
  })

  it.each([
    ['Cancel', (byTestId: (id: string) => HTMLElement) => byTestId('delete-cancel').click()],
    ['Escape', (byTestId: (id: string) => HTMLElement) =>
      byTestId('delete-confirmation-dialog').dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape'}))]
  ])('closes the confirmation with %s without deleting', async (_, close) => {
    const {fixture, byTestId, dispatched} = await render('main')
    byTestId('build-set-delete').click()
    await fixture.whenStable()
    close(byTestId)
    await fixture.whenStable()
    expect(byTestId('delete-confirmation-dialog').classList).not.toContain('modal-open')
    expect(dispatched).not.toHaveBeenCalledWith(BuildSetActions.deleteBuildSetTemplate({name: 'main'}))
  })
})
