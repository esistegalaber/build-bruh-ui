import {ComponentFixture, TestBed} from '@angular/core/testing'
import {BuildSearchForm} from './build-search.form'
import {INITIAL_BUILD_SEARCH} from '../state/builds.reducer'
import {IBuildSearchParams as Search, ISearchData} from '../../core'
import {deepFreeze} from '../../../testing/freeze'

/** The data filter's text across store updates and resets (the first behaviours are in the form's own spec). */
describe('BuildSearchForm data filter text', () => {
  let fixture: ComponentFixture<BuildSearchForm>
  let updates: Search[]
  let resets: number
  const byTestId = <T extends HTMLElement = HTMLElement>(id: string) => fixture.nativeElement.querySelector(`[data-testid="${id}"]`) as T
  const searchWith = (search: Partial<Search> = {}) => deepFreeze({...structuredClone(INITIAL_BUILD_SEARCH.search), ...search}) as Search

  async function render(search: Partial<Search> = {}) {
    fixture = TestBed.createComponent(BuildSearchForm)
    fixture.componentRef.setInput('available', {projectNames: ['backend'], projectBranches: {backend: ['main']}} as unknown as ISearchData)
    fixture.componentRef.setInput('theSearch', searchWith(search))
    updates = []
    resets = 0
    fixture.componentInstance.updateSearch.subscribe((s) => updates.push(s))
    fixture.componentInstance.resetSearch.subscribe(() => resets++)
    await fixture.whenStable()
  }

  async function typeData(text: string) {
    const field = byTestId<HTMLTextAreaElement>('data-filter-input')
    field.value = text
    field.dispatchEvent(new Event('input'))
    await fixture.whenStable()
  }

  it('shows the data of the store\'s search as indented JSON', async () => {
    await render({data: {qa: 'passed'}})
    expect(byTestId<HTMLTextAreaElement>('data-filter-input').value).toBe(JSON.stringify({qa: 'passed'}, null, 2))
  })

  it('searches when the text becomes a JSON object, without waiting for Reload', async () => {
    await render()
    await typeData('{"qa":"passed"}')
    expect(updates).toEqual([expect.objectContaining({data: {qa: 'passed'}})])
  })

  it('keeps the typed text when the store answers with the search, instead of reformatting it', async () => {
    await render()
    await typeData('{"qa":"passed"}')
    fixture.componentRef.setInput('theSearch', deepFreeze(structuredClone(updates.at(-1)!)))
    await fixture.whenStable()
    expect(byTestId<HTMLTextAreaElement>('data-filter-input').value).toBe('{"qa":"passed"}')
    expect(updates).toHaveLength(1)
  })

  it('does not search while the text is no JSON object, and searches without data once it is emptied again', async () => {
    await render({data: {qa: 'passed'}})
    await typeData('{"qa"')
    expect(updates).toHaveLength(0)
    await typeData('')
    expect(updates.at(-1)!.data).toBeUndefined()
    expect(Object.keys(updates.at(-1)!)).not.toContain('data')
  })

  it('clears text that is no JSON object when the filters are reset, also when the store\'s search stays the same', async () => {
    await render()
    await typeData('{')
    expect(byTestId('data-filter-error')).not.toBeNull()
    byTestId('search-reset').click()
    await fixture.whenStable()
    expect(resets).toBe(1)
    expect(byTestId<HTMLTextAreaElement>('data-filter-input').value).toBe('')
    expect(byTestId('data-filter-error')).toBeNull()
    expect(updates).toHaveLength(0)
  })

  it('shows the data of a new search from the store, such as after a reset', async () => {
    await render({data: {qa: 'passed'}})
    fixture.componentRef.setInput('theSearch', searchWith())
    await fixture.whenStable()
    expect(byTestId<HTMLTextAreaElement>('data-filter-input').value).toBe('')
    expect(updates).toHaveLength(0)
  })
})
