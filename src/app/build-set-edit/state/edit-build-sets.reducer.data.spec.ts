import {editBuildSetReducer, INITIAL_STATE} from './edit-build-sets.reducer'
import * as EditActions from './edit-build-sets.actions'
import {IBuildSetTemplate} from '../../core'
import {someProjects} from '../../../testing/data'
import {deepFreeze} from '../../../testing/freeze'

describe('editBuildSetReducer and the data of a template', () => {
  const [backend] = someProjects()
  const withData = (data?: Record<string, unknown>) => deepFreeze(structuredClone({
    ...INITIAL_STATE, theTemplate: {
      id: 1, name: 'main', buildTemplates: [{id: 1, project: 'backend', branch: 'main', buildNumber: null, ...(data ? {data} : {})}]
    } as IBuildSetTemplate
  }))
  const update = (state: ReturnType<typeof withData>, data?: Record<string, unknown>) => editBuildSetReducer(state, EditActions.buildTemplateUpdated({
    buildTemplate: {project: backend, projectSelected: true, branch: backend.branches[0], buildNumber: null, data}
  })).theTemplate.buildTemplates[0]

  it('clears the stored data when the filter is emptied', () => {
    expect(update(withData({qa: 'passed'}))).toMatchObject({data: {}})
  })

  it('leaves a template without data without any', () => {
    expect(update(withData()).data).toBeUndefined()
  })
})
