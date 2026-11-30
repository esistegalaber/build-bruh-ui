import {buildSetReducer, INITIAL_BUILD_SETS_STATE} from './build-sets.reducer'
import {theBuildSet, theBuildSetSummaries, theSelectedBuildSetName, theSelectedSummary} from './build-sets.selectors'
import * as BuildSetActions from './build-sets.actions'
import {BuildSetsState} from './build-sets.model'
import {build} from '../../../testing/data'
import {IBuildSetTemplate} from '../../core'

const templates = (): IBuildSetTemplate[] => [
  {
    id: 1, name: 'main', buildTemplates: [
      {project: 'backend', branch: 'main', buildNumber: 9, labels: {}},
      {project: 'frontend', branch: 'main', buildNumber: null, labels: {}}
    ]
  },
  {id: 2, name: 'feature-test-stage-1', buildTemplates: []}
]

describe('buildSetReducer', () => {
  const selectedMain = (): BuildSetsState => ({
    templates: templates(), selected: 'main', buildSet: {name: 'main', builds: {backend: build(9, 'backend', 'main', 9)}}, loadFailed: false
  })
  const loading = (selected: string): BuildSetsState => ({templates: templates(), selected, buildSet: null, loadFailed: false})

  it('starts without build sets and without a selection', () => {
    expect(buildSetReducer(undefined, {type: '@@init'})).toEqual({templates: [], selected: null, buildSet: null, loadFailed: false})
  })

  it('takes the loaded build sets', () => {
    const loaded = templates()
    expect(buildSetReducer(INITIAL_BUILD_SETS_STATE, BuildSetActions.buildSetTemplatesLoaded({templates: loaded})).templates).toBe(loaded)
  })

  it('remembers which build set is being loaded', () => {
    expect(buildSetReducer(INITIAL_BUILD_SETS_STATE, BuildSetActions.loadBuildSetOf({templateName: 'main'})).selected).toBe('main')
  })

  // TC1
  it('selects another build set at once and forgets the loaded one', () => {
    const loadedA: BuildSetsState = {...selectedMain(), selected: 'A', buildSet: {name: 'A', builds: {backend: build(9, 'backend', 'main', 9)}}}
    const next = buildSetReducer(loadedA, BuildSetActions.loadBuildSetOf({templateName: 'B'}))
    expect(next.selected).toBe('B')
    expect(next.buildSet).toBeNull()
    expect(next.loadFailed).toBe(false)
  })

  // TC4
  it('ignores a loaded build set that is not the selected one', () => {
    const buildSetA = {name: 'A', builds: {backend: build(9, 'backend', 'main', 9)}}
    const next = buildSetReducer(loading('B'), BuildSetActions.buildSetLoaded({buildSet: buildSetA}))
    expect(next.buildSet).toBeNull()
    expect(next.selected).toBe('B')
  })

  // TC5
  it('takes the loaded build set when it is the selected one', () => {
    const buildSet = {name: 'main', builds: {backend: build(9, 'backend', 'main', 9)}}
    expect(buildSetReducer(loading('main'), BuildSetActions.buildSetLoaded({buildSet})).buildSet).toBe(buildSet)
  })

  // TC8
  it('marks the load of the selected build set as failed, and ignores a failure of another one', () => {
    const failed = buildSetReducer(loading('main'), BuildSetActions.buildSetLoadFailed({templateName: 'main'}))
    expect(failed.loadFailed).toBe(true)
    expect(failed.buildSet).toBeNull()
    const before = loading('main')
    expect(buildSetReducer(before, BuildSetActions.buildSetLoadFailed({templateName: 'other'}))).toEqual(before)
  })

  // TC9
  it('forgets the failure when the build set is selected again', () => {
    const failed: BuildSetsState = {...loading('main'), loadFailed: true}
    const next = buildSetReducer(failed, BuildSetActions.loadBuildSetOf({templateName: 'main'}))
    expect(next.loadFailed).toBe(false)
    expect(next.buildSet).toBeNull()
  })

  it('drops a deleted build set and clears the selection when it was selected', () => {
    const next = buildSetReducer(selectedMain(), BuildSetActions.buildSetTemplateDeleted({name: 'main'}))
    expect(next.templates.map((t) => t.name)).toEqual(['feature-test-stage-1'])
    expect(next.selected).toBeNull()
    expect(next.buildSet).toBeNull()
  })

  it('keeps the selection when another build set was deleted', () => {
    const next = buildSetReducer(selectedMain(), BuildSetActions.buildSetTemplateDeleted({name: 'feature-test-stage-1'}))
    expect(next.templates.map((t) => t.name)).toEqual(['main'])
    expect(next.selected).toBe('main')
    expect(next.buildSet?.name).toBe('main')
  })
})

describe('build set selectors', () => {
  const state: BuildSetsState = {templates: templates(), selected: 'main', buildSet: {name: 'main', builds: {}}, loadFailed: false}
  const summaries = [{name: 'main', projects: 2, pinned: 1}, {name: 'feature-test-stage-1', projects: 0, pinned: 0}]

  it('summarize each build set: its projects and how many are pinned', () => {
    expect(theBuildSetSummaries.projector(state)).toEqual(summaries)
  })

  it('select the build set, the selected name and its summary', () => {
    expect(theBuildSet.projector(state)).toBe(state.buildSet)
    expect(theSelectedBuildSetName.projector(state)).toBe('main')
    expect(theSelectedSummary.projector(summaries, 'main')).toEqual(summaries[0])
    expect(theSelectedSummary.projector(summaries, null)).toBeNull()
  })
})
