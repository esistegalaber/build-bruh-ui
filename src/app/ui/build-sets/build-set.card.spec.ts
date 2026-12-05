import {ComponentFixture, TestBed} from '@angular/core/testing'
import {provideRouter} from '@angular/router'
import {BuildSetCard} from './build-set.card'
import {IBuildSet} from '../../core'
import {build} from '../../../testing/data'

describe('BuildSetCard', () => {
  let fixture: ComponentFixture<BuildSetCard>
  const byTestId = (id: string) => fixture.nativeElement.querySelector(`[data-testid="${id}"]`) as HTMLElement

  async function render(buildSet: IBuildSet | null, summary = {name: buildSet?.name ?? 'main', projects: 2, pinned: 1},
                        loadFailed = false, name = buildSet?.name ?? 'main') {
    TestBed.configureTestingModule({providers: [provideRouter([])]})
    fixture = TestBed.createComponent(BuildSetCard)
    fixture.componentRef.setInput('name', name)
    fixture.componentRef.setInput('buildSet', buildSet)
    fixture.componentRef.setInput('loadFailed', loadFailed)
    fixture.componentRef.setInput('summary', summary)
    await fixture.whenStable()
  }

  it('shows the build set, its summary and its builds', async () => {
    await render({name: 'main', builds: {backend: build(9, 'backend', 'main', 9), frontend: build(40, 'frontend', 'main', 10)}})
    expect(byTestId('build-set-card').querySelector('h2')?.textContent?.trim()).toBe('Builds of main')
    expect(byTestId('build-set-card').textContent?.replace(/\s+/g, ' ')).toContain('2 projects, 1 pinned to a build number')
    expect(byTestId('build-9')).toBeTruthy()
    expect(byTestId('build-40')).toBeTruthy()
    expect(byTestId('build-set-empty')).toBeNull()
  })

  it('links to edit and clone, with the name encoded', async () => {
    await render({name: 'Environment of StageServer', builds: {}})
    expect(byTestId('build-set-edit').getAttribute('href')).toBe('/edit-build-set/Environment%20of%20StageServer')
    expect(byTestId('build-set-clone').getAttribute('href')).toBe('/edit-build-set/clone/Environment%20of%20StageServer')
  })

  it('shows an empty state without builds', async () => {
    await render({name: 'feature-test-stage-1', builds: {}}, {name: 'feature-test-stage-1', projects: 0, pinned: 0})
    expect(byTestId('build-set-empty').textContent).toContain('no builds yet')
    expect(byTestId('build-set-card').textContent).toContain('No projects yet')
  })

  it('asks to delete the build set', async () => {
    const buildSet = {name: 'main', builds: {}}
    await render(buildSet)
    const asked: string[] = []
    fixture.componentInstance.deleteBuildSet.subscribe((n) => asked.push(n))
    byTestId('build-set-delete').click()
    expect(asked).toEqual(['main'])
  })

  it('shows a loading status instead of builds, with the name and actions of the selected set', async () => {
    await render(null, {name: 'main', projects: 2, pinned: 1}, false, 'main')
    expect(byTestId('build-set-card').querySelector('[role="status"]')?.textContent?.trim()).toBe('Loading builds…')
    expect(byTestId('build-set-card').querySelector('h2')?.textContent?.trim()).toBe('Builds of main')
    expect(byTestId('build-set-edit').getAttribute('href')).toBe('/edit-build-set/main')
    expect(byTestId('build-set-empty')).toBeNull()
  })

  it('asks to delete the selected set while its builds load', async () => {
    await render(null)
    const asked: string[] = []
    fixture.componentInstance.deleteBuildSet.subscribe((n) => asked.push(n))
    byTestId('build-set-delete').click()
    expect(asked).toEqual(['main'])
  })

  it('says the builds could not be loaded after a failure', async () => {
    await render(null, undefined, true)
    const card = byTestId('build-set-card')
    expect(card.textContent?.replace(/\s+/g, ' ')).toContain("The builds of main couldn't be loaded. Select the set again to retry.")
    expect(card.querySelector('[role="status"]')).toBeNull()
    expect(byTestId('build-set-empty')).toBeNull()
  })

  // show-data TC4 (guard); name-row-toggle-by-data TC2 (the toggle's aria-label)
  it('still shows its builds through the accordion when they carry data', async () => {
    await render({name: 'main', builds: {
      backend: build(9, 'backend', 'main', 9, {revision: 'abc', tests: {status: 'ok'}}),
      frontend: build(40, 'frontend', 'main', 10, {})
    }})
    const card = byTestId('build-set-card')
    expect(card.querySelector('bb-builds-accordion'), 'the builds accordion').toBeTruthy()
    expect(card.querySelectorAll('[data-testid=build-row]')).toHaveLength(2)
    expect(byTestId('build-9').getAttribute('aria-label')).toBe('Show the data of backend main #9')
    expect(byTestId('build-40')).toBeTruthy()
    expect(byTestId('build-set-empty')).toBeNull()
  })

  describe('JSON view', () => {
    const main: IBuildSet = {name: 'main', builds: {backend: build(9, 'backend', 'main', 9), frontend: build(40, 'frontend', 'main', 10)}}
    const toggle = () => {
      const button = byTestId('build-set-json-toggle') as HTMLButtonElement | null
      expect(button, 'the JSON toggle').toBeTruthy()
      return button as HTMLButtonElement
    }
    const press = async () => {
      toggle().click()
      await fixture.whenStable()
    }

    // TC1
    it('replaces the builds with the API response, pretty-printed, when JSON is pressed', async () => {
      await render(main)
      await press()
      expect(fixture.nativeElement.querySelector('pre')?.textContent).toBe(JSON.stringify(main, null, 2))
      expect(byTestId('build-set-json')).toBeTruthy()
      expect(byTestId('build-9')).toBeNull()
      expect(byTestId('build-40')).toBeNull()
      expect(toggle().getAttribute('aria-pressed')).toBe('true')
    })

    // TC2
    it('shows the builds again when JSON is pressed a second time', async () => {
      await render(main)
      await press()
      expect(fixture.nativeElement.querySelector('pre')).toBeTruthy()
      await press()
      expect(byTestId('build-9')).toBeTruthy()
      expect(byTestId('build-40')).toBeTruthy()
      expect(byTestId('build-set-json')).toBeNull()
      expect(fixture.nativeElement.querySelector('pre')).toBeNull()
      expect(toggle().getAttribute('aria-pressed')).toBe('false')
    })

    // TC3
    it('shows the JSON instead of the empty state for a set without builds', async () => {
      const empty: IBuildSet = {name: 'feature-test-stage-1', builds: {}}
      await render(empty)
      await press()
      expect(fixture.nativeElement.querySelector('pre')?.textContent).toBe(JSON.stringify(empty, null, 2))
      expect(byTestId('build-set-empty')).toBeNull()
    })

    // TC4
    it.each([
      {case: 'while the set loads', buildSet: null, loadFailed: false},
      {case: 'after a load failure', buildSet: null, loadFailed: true},
    ])('disables the JSON toggle $case', async ({buildSet, loadFailed}) => {
      await render(buildSet, undefined, loadFailed)
      expect(toggle().disabled).toBe(true)
    })

    // TC5
    it('shows the builds, not the JSON, when another build set is selected', async () => {
      const other: IBuildSet = {name: 'release', builds: {backend: build(77, 'backend', 'release', 77)}}
      await render(main)
      await press()
      expect(byTestId('build-set-json')).toBeTruthy()
      fixture.componentRef.setInput('name', 'release')
      fixture.componentRef.setInput('buildSet', other)
      fixture.componentRef.setInput('summary', {name: 'release', projects: 1, pinned: 0})
      await fixture.whenStable()
      expect(byTestId('build-77')).toBeTruthy()
      expect(byTestId('build-set-json')).toBeNull()
      expect(fixture.nativeElement.querySelector('pre')).toBeNull()
      expect(toggle().getAttribute('aria-pressed')).toBe('false')
    })

    // TC6 (guard)
    it('shows the builds, not the JSON, by default', async () => {
      await render(main)
      expect(byTestId('build-9')).toBeTruthy()
      expect(byTestId('build-40')).toBeTruthy()
      expect(byTestId('build-set-json')).toBeNull()
      expect(fixture.nativeElement.querySelector('pre')).toBeNull()
      expect(toggle().getAttribute('aria-pressed')).toBe('false')
    })
  })
})
