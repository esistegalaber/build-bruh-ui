import {ComponentFixture, TestBed} from '@angular/core/testing'
import {BuildTemplateForm} from './build-template.form'
import {EditableBuildTemplate, IProject} from '../../core'
import {someProjects} from '../../../testing/data'
import {deepFreeze} from '../../../testing/freeze'
import {TYPING_PAUSE_MS} from '../../ui/forms/store-draft'

describe('BuildTemplateForm', () => {
  const backend = someProjects()[0]
  let fixture: ComponentFixture<BuildTemplateForm>
  let updated: EditableBuildTemplate[]
  const byTestId = <T extends HTMLElement = HTMLElement>(id: string) => fixture.nativeElement.querySelector(`[data-testid="${id}"]`) as T
  /**
   * A row as the store sends it. Before the data contract a row had `labels`; it is kept here readable but not as an
   * own enumerable property, so the form renders either way and still has to leave labels out of the rows it reports.
   */
  const rowWith = (template: Partial<EditableBuildTemplate>) => {
    const row = {project: backend, projectSelected: true, branch: backend.branches[0], buildNumber: null, ...structuredClone(template)}
    Object.defineProperty(row, 'labels', {value: {}, enumerable: false})
    return deepFreeze(row as unknown as EditableBuildTemplate)
  }

  async function render(template: Partial<EditableBuildTemplate>) {
    fixture = TestBed.createComponent(BuildTemplateForm)
    fixture.componentRef.setInput('template', rowWith(template))
    updated = []
    fixture.componentInstance.templateUpdated.subscribe((t) => updated.push(t))
    await fixture.whenStable()
  }

  /** like a browser: input while typing or choosing, change and blur when done */
  async function change(element: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement, value: string) {
    element.value = value
    element.dispatchEvent(new Event('input'))
    element.dispatchEvent(new Event('change'))
    element.dispatchEvent(new Event('blur'))
    await fixture.whenStable()
  }

  it('shows an included project with its branch and build number', async () => {
    await render({buildNumber: 9})
    expect(byTestId<HTMLInputElement>('project-toggle').checked).toBe(true)
    expect(byTestId<HTMLSelectElement>('template-branch-select').selectedOptions[0].textContent?.trim()).toBe('main')
    expect(byTestId<HTMLInputElement>('template-build-number').value).toBe('9')
    expect(byTestId('template-pinned')).toBeTruthy()
  })

  it('shows an excluded project as one line without fields', async () => {
    await render({projectSelected: false, branch: null})
    expect(fixture.nativeElement.textContent).toContain('Not included')
    expect(byTestId('template-branch-select')).toBeNull()
    expect(byTestId('template-build-number')).toBeNull()
  })

  it('offers the project branches and a "Choose a branch" entry', async () => {
    await render({branch: null})
    const select = byTestId<HTMLSelectElement>('template-branch-select')
    expect(Array.from(select.options).map((o) => o.textContent?.trim())).toEqual(['Choose a branch', 'main', 'next', 'merged-feature'])
    expect(select.value).toBe('')
  })

  it('asks to add or remove the project', async () => {
    const added: IProject[] = []
    const removed: IProject[] = []
    await render({projectSelected: false, branch: null})
    fixture.componentInstance.projectAdded.subscribe((p) => added.push(p))
    fixture.componentInstance.projectRemoved.subscribe((p) => removed.push(p))
    byTestId('project-toggle').click()
    expect(added.map((p) => p.name)).toEqual(['backend'])
    fixture.componentRef.setInput('template', rowWith({projectSelected: true}))
    await fixture.whenStable()
    byTestId('project-toggle').click()
    expect(removed.map((p) => p.name)).toEqual(['backend'])
  })

  it('reports a new branch as a new row, without changing its input', async () => {
    await render({})
    await change(byTestId('template-branch-select'), 'next')
    expect(updated).toHaveLength(1)
    expect(updated.at(-1)).toMatchObject({branch: {name: 'next'}})
    expect(fixture.componentInstance.template().branch?.name).toBe('main')
  })

  describe('data filter', () => {
    const dataField = () => {
      const field = byTestId<HTMLTextAreaElement>('template-data')
      expect(field, 'the data filter field').not.toBeNull()
      return field
    }

    // filter-by-data TC6
    it('shows the stored data as indented JSON, and nothing for empty data', async () => {
      const data = {qa: 'passed', nested: {a: 1}}
      await render({data})
      expect(dataField().value).toBe(JSON.stringify(data, null, 2))
      fixture.componentRef.setInput('template', rowWith({data: {}}))
      await fixture.whenStable()
      expect(dataField().value).toBe('')
    })

    // filter-by-data TC6
    it('reports the parsed object when the field is edited to valid JSON', async () => {
      await render({data: {env: 'old'}})
      await change(dataField(), '{"qa":"passed"}')
      expect(byTestId('template-data-error')).toBeNull()
      expect(updated.length).toBeGreaterThan(0)
      expect(updated.at(-1)!.data).toEqual({qa: 'passed'})
    })

    // filter-by-data TC6 (blocking Save is checked on the page, edit-build-set.page.spec)
    it.each(['{', '[]', '"x"', '1'])('shows an error for the data %s, which is no JSON object', async (text) => {
      await render({data: {env: 'old'}})
      await change(dataField(), text)
      expect(byTestId('template-data-error')?.textContent?.trim(), 'the error message').toBeTruthy()
    })
  })

  // data-contract-copy TC4
  it('has no label filter input and no label hints', async () => {
    await render({buildNumber: 9})
    expect(byTestId('template-labels'), 'the label filter input').toBeNull()
    expect(byTestId('template-label-hints'), 'the label hints').toBeNull()
    expect(fixture.nativeElement.querySelector('[placeholder="key=value"]'), 'a key=value input').toBeNull()
    expect(fixture.nativeElement.querySelector('[aria-label*="Label filter"]'), 'a label filter by its aria-label').toBeNull()
  })

  // data-contract-copy TC4
  it('reports rows without labels', async () => {
    await render({})
    await change(byTestId('template-branch-select'), 'next')
    await change(byTestId('template-build-number'), '7')
    expect(updated.length).toBeGreaterThan(0)
    for (const row of updated) {
      expect(Object.keys(row), 'the keys of the reported row').not.toContain('labels')
    }
  })

  it('reports a typed build number once typing has paused, or when the field is left', async () => {
    vi.useFakeTimers({toFake: ['setTimeout', 'clearTimeout']})
    try {
      await render({})
      const number = byTestId<HTMLInputElement>('template-build-number')
      for (const value of ['1', '12']) {
        number.value = value
        number.dispatchEvent(new Event('input'))
      }
      await vi.advanceTimersByTimeAsync(TYPING_PAUSE_MS)
      await fixture.whenStable()
      expect(updated).toEqual([expect.objectContaining({buildNumber: 12})])

      number.value = ''
      number.dispatchEvent(new Event('input'))
      number.dispatchEvent(new Event('blur'))
      await fixture.whenStable()
      expect(updated.at(-1)?.buildNumber).toBeNull()
    } finally {
      vi.useRealTimers()
    }
  })

  it('shows the values of a new row from the store, such as after switching the build set', async () => {
    await render({buildNumber: 9})
    fixture.componentRef.setInput('template', rowWith({projectSelected: false, branch: null}))
    await fixture.whenStable()
    expect(fixture.nativeElement.textContent).toContain('Not included')
    fixture.componentRef.setInput('template', rowWith({branch: backend.branches[1], buildNumber: 3}))
    await fixture.whenStable()
    expect(byTestId<HTMLSelectElement>('template-branch-select').value).toBe('next')
    expect(byTestId<HTMLInputElement>('template-build-number').value).toBe('3')
    expect(updated).toHaveLength(0)
  })
})
