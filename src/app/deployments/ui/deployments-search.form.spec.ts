import {ComponentFixture, TestBed} from '@angular/core/testing'
import {DeploymentsSearchForm} from './deployments-search.form'
import {INITIAL_DEPLOYMENTS_STATE} from '../state/deployment.reducer'
import {IDeploymentSearch} from '../../core'
import {someServers} from '../../../testing/data'
import {deepFreeze} from '../../../testing/freeze'

describe('DeploymentsSearchForm', () => {
  let fixture: ComponentFixture<DeploymentsSearchForm>
  let updates: IDeploymentSearch[]
  const byTestId = <T extends HTMLElement = HTMLElement>(id: string) => fixture.nativeElement.querySelector(`[data-testid="${id}"]`) as T
  const searchWith = (search: Partial<IDeploymentSearch> = {}) =>
    deepFreeze({...structuredClone(INITIAL_DEPLOYMENTS_STATE.search), ...search})

  async function render(search: Partial<IDeploymentSearch> = {}) {
    fixture = TestBed.createComponent(DeploymentsSearchForm)
    fixture.componentRef.setInput('servers', someServers())
    fixture.componentRef.setInput('theSearch', searchWith(search))
    updates = []
    fixture.componentInstance.updateSearch.subscribe((s) => updates.push(s))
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

  it('offers all servers with their nicknames and shows the current search', async () => {
    await render({serverName: 'staging', pageSize: 25})
    expect(Array.from(byTestId<HTMLSelectElement>('server-select').options).map((o) => o.textContent?.trim()))
      .toEqual(['All servers', 'testserver · Tester', 'staging · Company Staging'])
    expect(byTestId<HTMLSelectElement>('server-select').value).toBe('staging')
    expect(byTestId<HTMLSelectElement>('page-size-select').value).toBe('25')
  })

  it('searches when a server or page size is chosen, without changing the store\'s search', async () => {
    await render()
    await choose('server-select', 'staging')
    expect(updates.at(-1)).toMatchObject({serverName: 'staging'})
    await choose('page-size-select', '25')
    expect(updates.at(-1)).toMatchObject({serverName: 'staging', pageSize: 25})
    expect(updates).toHaveLength(2)
    expect(fixture.componentInstance.theSearch().serverName).toBe('')
  })

  it('searches only once per change, also after the store has answered', async () => {
    await render()
    await choose('server-select', 'staging')
    fixture.componentRef.setInput('theSearch', deepFreeze(structuredClone(updates[0])))
    await fixture.whenStable()
    expect(updates).toHaveLength(1)
    expect(byTestId<HTMLSelectElement>('server-select').value).toBe('staging')
  })

  it('reloads once per click and asks for a reset without searching', async () => {
    await render({serverName: 'staging'})
    let resets = 0
    fixture.componentInstance.resetSearch.subscribe(() => resets++)
    byTestId('search-reset').click()
    await fixture.whenStable()
    expect(resets).toBe(1)
    expect(updates).toHaveLength(0)
    byTestId('search-reload').click()
    await fixture.whenStable()
    expect(updates).toEqual([expect.objectContaining({serverName: 'staging'})])
  })

  // filter-by-data TC4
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
