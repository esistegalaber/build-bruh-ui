import {mapToEditableBuildTemplate} from './utils'
import {someProjects} from '../../../testing/data'

describe('mapToEditableBuildTemplate and data', () => {
  const [backend, frontend] = someProjects()

  // filter-by-data TC7: the stored data reaches the row, so that saving the row again keeps it
  it('carries the stored data of a template into its editable row', () => {
    const template = {
      name: 'main', buildTemplates: [
        {project: 'backend', branch: 'main', buildNumber: null, data: {qa: 'passed', nested: {a: 1}}},
        {project: 'frontend', branch: 'main', buildNumber: null, data: {}}
      ]
    }
    expect(mapToEditableBuildTemplate(backend, template).data).toEqual({qa: 'passed', nested: {a: 1}})
    expect(mapToEditableBuildTemplate(frontend, template).data ?? {}).toEqual({})
  })
})
