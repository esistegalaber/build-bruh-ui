import {ComponentFixture, TestBed} from '@angular/core/testing'
import {BuildTemplateList} from './build-template.list'
import {EditableBuildTemplate} from '../../core'
import {branch, project} from '../../../testing/data'

describe('BuildTemplateList and the data filters', () => {
  const names = ['auth', 'billing']
  const templates = (): EditableBuildTemplate[] => names.map((name, i) => ({
    project: project(i + 1, name, [branch(i + 1, 'main', i + 1)]),
    projectSelected: true,
    branch: branch(i + 1, 'main', i + 1),
    buildNumber: null
  }))
  let fixture: ComponentFixture<BuildTemplateList>
  let invalid: boolean[]
  const byTestId = (id: string) => fixture.nativeElement.querySelector(`[data-testid="${id}"]`) as HTMLElement
  const dataOf = (name: string) => byTestId('build-template-' + name).querySelector('[data-testid=template-data]') as HTMLTextAreaElement

  async function render() {
    fixture = TestBed.createComponent(BuildTemplateList)
    fixture.componentRef.setInput('templates', templates())
    invalid = []
    fixture.componentInstance.dataInvalid.subscribe((i) => invalid.push(i))
    await fixture.whenStable()
  }

  async function typeData(name: string, text: string) {
    const field = dataOf(name)
    field.value = text
    field.dispatchEvent(new Event('input'))
    await fixture.whenStable()
  }

  async function show(search: string) {
    const input = byTestId('project-search') as HTMLInputElement
    input.value = search
    input.dispatchEvent(new Event('input'))
    await fixture.whenStable()
  }

  it('reports that no data filter is invalid at first', async () => {
    await render()
    expect(invalid.at(-1)).toBe(false)
  })

  it('reports an invalid data filter of any project until every one is valid again', async () => {
    await render()
    await typeData('auth', '{')
    expect(invalid.at(-1)).toBe(true)
    await typeData('billing', '[]')
    await typeData('auth', '{}')
    expect(invalid.at(-1)).toBe(true)
    await typeData('billing', '')
    expect(invalid.at(-1)).toBe(false)
  })

  it('ignores an invalid data filter of a project that is not shown, which starts over when it is shown again', async () => {
    await render()
    await typeData('auth', '{')
    expect(invalid.at(-1)).toBe(true)
    await show('billing')
    expect(invalid.at(-1)).toBe(false)
    await show('')
    expect(invalid.at(-1)).toBe(false)
    expect(dataOf('auth').value).toBe('')
  })
})
