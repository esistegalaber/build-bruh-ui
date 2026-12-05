import {ComponentFixture, TestBed} from '@angular/core/testing'
import {BuildSearchForm} from './build-search.form'
import {TYPING_PAUSE_MS} from '../../ui/forms/store-draft'
import {INITIAL_BUILD_SEARCH} from '../state/builds.reducer'
import {IBuildSearchParams, ISearchData} from '../../core'
import {deepFreeze} from '../../../testing/freeze'

describe('BuildSearchForm', () => {
  const available = {
    projectNames: ['backend', 'frontend'],
    projectBranches: {backend: ['main', 'next'], frontend: ['main']},
    // the label lists are what the API sent before the data contract; the form must offer nothing from them
    labelKeys: ['part-of-build-set', 'Revision', 'release.name'],
    labelDefinitions: []
  } as ISearchData
  let fixture: ComponentFixture<BuildSearchForm>
  let updates: IBuildSearchParams[]
  let resets: number
  const byTestId = <T extends HTMLElement = HTMLElement>(id: string) => fixture.nativeElement.querySelector(`[data-testid="${id}"]`) as T

  const searchWith = (search: Partial<IBuildSearchParams> = {}) => deepFreeze({...structuredClone(INITIAL_BUILD_SEARCH.search), ...search})

  async function render(search: Partial<IBuildSearchParams> = {}) {
    fixture = TestBed.createComponent(BuildSearchForm)
    fixture.componentRef.setInput('available', available)
    fixture.componentRef.setInput('theSearch', searchWith(search))
    updates = []
    resets = 0
    fixture.componentInstance.updateSearch.subscribe((s) => updates.push(s))
    fixture.componentInstance.resetSearch.subscribe(() => resets++)
    await fixture.whenStable()
  }

  /** what the page does: the store answers with the reported search */
  async function storeAnswers() {
    fixture.componentRef.setInput('theSearch', deepFreeze(structuredClone(updates.at(-1)!)))
    await fixture.whenStable()
  }

  async function type(id: string, value: string) {
    const input = byTestId<HTMLInputElement>(id)
    input.value = value
    input.dispatchEvent(new Event('input'))
    await fixture.whenStable()
  }

  async function choose(id: string, value: string) {
    const select = byTestId<HTMLSelectElement>(id)
    select.value = value
    // like a browser: a select fires input, then change
    select.dispatchEvent(new Event('input'))
    select.dispatchEvent(new Event('change'))
    await fixture.whenStable()
  }

  it('offers the projects, and the branches of the chosen project', async () => {
    await render({project: 'backend'})
    const options = (id: string) => Array.from(byTestId(id).querySelectorAll('option')).map((o) => o.textContent?.trim())
    expect(options('project-select')).toEqual(['All projects', 'backend', 'frontend'])
    expect(options('branch-select')).toEqual(['All branches', 'main', 'next'])
    expect(byTestId<HTMLSelectElement>('project-select').value).toBe('backend')
  })

  it('searches when a project is chosen, without changing the store\'s search', async () => {
    await render()
    await choose('project-select', 'frontend')
    expect(updates).toEqual([expect.objectContaining({project: 'frontend'})])
    expect(fixture.componentInstance.theSearch().project).toBe('')
  })

  it('searches with the chosen page size as a number', async () => {
    await render()
    expect(byTestId<HTMLSelectElement>('page-size-select').value).toBe('10')
    await choose('page-size-select', '25')
    expect(updates).toEqual([expect.objectContaining({pageSize: 25})])
  })

  it('searches only once per change, also after the store has answered', async () => {
    await render()
    await choose('project-select', 'frontend')
    await storeAnswers()
    await storeAnswers()
    expect(updates).toHaveLength(1)
    expect(byTestId<HTMLSelectElement>('project-select').value).toBe('frontend')
  })

  it('shows a new search from the store, such as after a reset', async () => {
    await render({project: 'backend', minBuildNumber: 5})
    fixture.componentRef.setInput('theSearch', searchWith())
    await fixture.whenStable()
    expect(byTestId<HTMLSelectElement>('project-select').value).toBe('')
    expect(byTestId<HTMLInputElement>('min-build-number-input').value).toBe('')
    expect(updates).toHaveLength(0)
  })

  it('reloads with the current search, once per click', async () => {
    await render({project: 'backend'})
    byTestId('search-reload').click()
    await fixture.whenStable()
    expect(updates).toEqual([expect.objectContaining({project: 'backend'})])
  })

  it('asks for a reset without searching', async () => {
    await render()
    byTestId('search-reset').click()
    await fixture.whenStable()
    expect(resets).toBe(1)
    expect(updates).toHaveLength(0)
  })

  describe('while a build number is typed', () => {
    // fake only the timers of the debounce, so Angular's own scheduling keeps working
    beforeEach(() => vi.useFakeTimers({toFake: ['setTimeout', 'clearTimeout']}))
    afterEach(() => vi.useRealTimers())

    /** types without waiting, like a fast typist */
    function typeFast(id: string, ...values: string[]) {
      const input = byTestId<HTMLInputElement>(id)
      for (const value of values) {
        input.value = value
        input.dispatchEvent(new Event('input'))
      }
    }

    async function pause(ms: number) {
      await vi.advanceTimersByTimeAsync(ms)
      await fixture.whenStable()
    }

    it('searches once, when typing has paused, with the numbers as numbers', async () => {
      await render()
      typeFast('min-build-number-input', '9', '99', '999')
      typeFast('max-build-number-input', '1', '12')
      await pause(TYPING_PAUSE_MS - 50)
      expect(updates).toHaveLength(0)
      await pause(50)
      expect(updates.at(-1)).toMatchObject({minBuildNumber: 999, maxBuildNumber: 12})
    })

    it('clears a build number when the field is emptied', async () => {
      await render({minBuildNumber: 5})
      typeFast('min-build-number-input', '')
      await pause(TYPING_PAUSE_MS)
      expect(updates.at(-1)?.minBuildNumber).toBeNull()
    })

    it('does not search for text that is no number', async () => {
      await render()
      typeFast('min-build-number-input', 'abc')
      await pause(TYPING_PAUSE_MS)
      expect(updates).toHaveLength(0)
    })

    it('does not search for keys that change nothing, such as Tab or the arrow keys', async () => {
      await render()
      byTestId('min-build-number-input').dispatchEvent(new KeyboardEvent('keyup', {key: 'Tab'}))
      await pause(TYPING_PAUSE_MS)
      expect(updates).toHaveLength(0)
    })

    it('takes the typed number along on Reload, right away and only once', async () => {
      await render()
      typeFast('min-build-number-input', '5')
      byTestId('search-reload').click()
      await fixture.whenStable()
      expect(updates).toEqual([expect.objectContaining({minBuildNumber: 5})])
      await pause(TYPING_PAUSE_MS)
      expect(updates).toHaveLength(1)
    })

    it('takes the typed number along when the field is left for a select', async () => {
      await render()
      typeFast('min-build-number-input', '5')
      byTestId('min-build-number-input').dispatchEvent(new Event('blur'))
      await choose('project-select', 'frontend')
      expect(updates.at(-1)).toMatchObject({minBuildNumber: 5, project: 'frontend'})
    })

    it('drops the waiting number when the store sends a new search, such as after a reset', async () => {
      await render()
      typeFast('min-build-number-input', '5')
      byTestId('search-reset').click()
      fixture.componentRef.setInput('theSearch', searchWith())
      await pause(TYPING_PAUSE_MS)
      expect(resets).toBe(1)
      expect(updates).toHaveLength(0)
    })

    it('drops the waiting number when the form goes away', async () => {
      await render()
      typeFast('min-build-number-input', '5')
      fixture.destroy()
      await vi.advanceTimersByTimeAsync(TYPING_PAUSE_MS)
      expect(updates).toHaveLength(0)
    })
  })

  // data-contract-copy TC4
  it('has no label key or value inputs, and no way to add a label filter', async () => {
    await render()
    for (const id of ['label-key-input', 'label-value-input', 'label-add', 'label-key-suggestions', 'label-value-hint', 'search-label']) {
      expect(byTestId(id), id).toBeNull()
    }
    expect(fixture.nativeElement.querySelector('datalist'), 'a datalist of label keys').toBeNull()
    expect(fixture.nativeElement.textContent).not.toContain('Label')
  })

  // data-contract-copy TC4
  it('searches without labels', async () => {
    await render({project: 'backend'})
    byTestId('search-reload').click()
    await fixture.whenStable()
    await choose('project-select', 'frontend')
    expect(updates).toHaveLength(2)
    for (const search of updates) {
      expect(Object.keys(search), 'the keys of the search').not.toContain('labels')
    }
  })

  // filter-by-data TC1, TC2 and TC3
  describe('data filter', () => {
    const dataField = () => {
      const field = byTestId<HTMLTextAreaElement>('data-filter-input')
      expect(field, 'the data filter field').not.toBeNull()
      expect(fixture.nativeElement.textContent, 'the field\'s label').toContain('Data filter (JSON)')
      return field
    }

    async function typeData(text: string) {
      const field = dataField()
      field.value = text
      field.dispatchEvent(new Event('input'))
      await fixture.whenStable()
    }

    it('searches with the JSON object typed into the data filter as data', async () => {
      await render()
      await typeData('{"qa":"passed"}')
      byTestId('search-reload').click()
      await fixture.whenStable()
      expect(updates.at(-1)).toMatchObject({data: {qa: 'passed'}})
    })

    it.each(['{', '[]', '"x"', '1'])('shows an error and disables submit for the data filter %s', async (text) => {
      await render()
      await typeData(text)
      expect(byTestId('data-filter-error')?.textContent?.trim(), 'the error message').toBeTruthy()
      expect(byTestId<HTMLButtonElement>('search-reload').disabled).toBe(true)
      byTestId('search-reload').click()
      await fixture.whenStable()
      expect(updates).toHaveLength(0)
    })

    it('searches without data when the data filter is emptied', async () => {
      await render({data: {qa: 'passed'}})
      await typeData('')
      byTestId('search-reload').click()
      await fixture.whenStable()
      expect(byTestId('data-filter-error')).toBeNull()
      expect(updates.length).toBeGreaterThan(0)
      expect(updates.at(-1)!.data).toBeUndefined()
    })
  })
})
