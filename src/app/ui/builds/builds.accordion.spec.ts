import {TestBed} from '@angular/core/testing'
import {BuildsAccordion} from './builds.accordion'
import {IBuild} from '../../core'
import {build} from '../../../testing/data'

/**
 * A build as the list gets it. `labels` is what the API sent before the data contract: a row must not show it,
 * whether or not the type still has it.
 */
function buildWith(id: number, labels: [string, string][] = []): IBuild {
  return {
    id, project: 'backend', branch: 'main', buildNumber: id, data: {},
    labels: labels.map(([key, value], i) => ({id: id * 10 + i, key, value}))
  } as unknown as IBuild
}

describe('BuildsAccordion', () => {
  async function render(builds: IBuild[]) {
    const fixture = TestBed.createComponent(BuildsAccordion)
    fixture.componentRef.setInput('builds', builds)
    await fixture.whenStable()
    const el = fixture.nativeElement as HTMLElement
    return {
      el, fixture,
      rows: () => Array.from(el.querySelectorAll('[data-testid=build-row]')) as HTMLElement[],
      expand: async (id: number) => {
        (el.querySelector(`[data-testid=build-${id}]`) as HTMLInputElement).click()
        await fixture.whenStable()
      }
    }
  }

  it('shows one row per build with project, branch and build number', async () => {
    const {el, rows} = await render([buildWith(9), buildWith(10)])
    expect(rows()).toHaveLength(2)
    expect(el.querySelector('[data-testid=build-9]')).toBeTruthy()
    expect(rows()[1].querySelector('.collapse-title')?.textContent?.replace(/\s+/g, ' ')).toContain('backend')
    expect(rows()[1].textContent).toContain('main')
    expect(rows()[1].textContent).toContain('#10')
  })

  it('shows neither test status nor revision, in the row or in its expandable part', async () => {
    const {rows} = await render([buildWith(1, [['integration-test', 'ok'], ['revision', 'e6859b79b73630f6250f569a']])])
    const title = rows()[0].querySelector('.collapse-title')?.textContent
    expect(rows()[0].querySelector('.collapse-title .badge')).toBeNull()
    expect(title).not.toContain('tests ok')
    expect(title).not.toContain('e6859b79b736')
    expect(rows()[0].querySelector('.collapse-content')?.textContent).not.toContain('e6859b79b73630f6250f569a')
  })

  it('lists only the build id in the expandable part', async () => {
    const {rows} = await render([buildWith(10, [['integration-test', 'broken'], ['revision', 'abc'], ['jenkins-build', 'http://j/1']])])
    const keys = Array.from(rows()[0].querySelectorAll('dt')).map((dt) => dt.textContent?.trim())
    expect(keys).toEqual(['Build Bruh ID'])
    expect(rows()[0].querySelector('dd')?.textContent?.trim()).toBe('10')
  })

  // branch-as-prominent-as-project TC1
  it('shows the branch with the same text style as the project in a collapsed row', async () => {
    const {rows} = await render([buildWith(10)])
    const title = rows()[0].querySelector('.collapse-title') as HTMLElement
    // The element whose own text is exactly the given text (an icon inside it doesn't count).
    const showing = (text: string) => Array.from(title.querySelectorAll('*')).find((e) =>
      Array.from(e.childNodes).filter((n) => n.nodeType === Node.TEXT_NODE).map((n) => n.textContent).join('').trim() === text) as HTMLElement
    // Size, weight and colour classes of the element and of the ancestors inside the title that style it.
    const textStyle = (start: HTMLElement) => {
      const classes = new Set<string>()
      for (let e: HTMLElement | null = start; e && e !== title; e = e.parentElement) {
        e.classList.forEach((c) => /^(text-|font-)/.test(c) && classes.add(c))
      }
      return Array.from(classes).sort()
    }
    const project = showing('backend')
    const branch = showing('main')
    expect(project, 'the element showing the project').toBeTruthy()
    expect(branch, 'the element showing the branch').toBeTruthy()
    expect(textStyle(project)).toContain('font-semibold')
    expect(textStyle(branch)).toEqual(textStyle(project))
  })

  // TC1
  it('names the expand checkbox after the data it shows, for screen readers', async () => {
    const {el} = await render([buildWith(10)])
    expect(el.querySelector('[data-testid=build-10]')?.getAttribute('aria-label')).toBe('Show the data of backend main #10')
  })

  // data-contract-copy TC3
  it('shows no label chip when a row is expanded', async () => {
    const {el, rows, expand} = await render([
      buildWith(10, [['integration-test', 'broken'], ['jenkins-build', 'http://j/1'], ['part-of-build-set', 'main']])])
    await expand(10)
    expect((el.querySelector('[data-testid=build-10]') as HTMLInputElement).checked, 'expanded').toBe(true)
    expect(el.querySelector('[data-testid=label-chip]'), 'a label chip').toBeNull()
    expect(el.querySelector('bb-label-chip'), 'a bb-label-chip').toBeNull()
    expect(el.querySelector('[data-testid=label-link]'), 'a label link').toBeNull()
    expect(rows()[0].querySelector('.collapse-content')?.textContent).not.toContain('integration-test')
  })

  describe('data', () => {
    const data = {
      revision: 'e6859b79b73630f6250f569a',
      tests: {integration: {status: 'ok', suites: [{name: 'unit', passed: 12}, {name: 'e2e', passed: 3}]}},
      tags: ['nightly', 'release']
    }

    // show-data TC1
    it('shows the data of an expanded build as pretty-printed JSON', async () => {
      const {rows, expand} = await render([build(10, 'backend', 'main', 10, data)])
      await expand(10)
      const shown = rows()[0].querySelector('[data-testid=build-data]')
      expect(shown, 'the build data').toBeTruthy()
      expect(shown?.textContent).toBe(JSON.stringify(data, null, 2))
      expect(rows()[0].textContent).not.toContain('No data')
    })

    // show-data TC2
    it('says "No data" for a build with empty data, instead of an empty block', async () => {
      const {rows, expand} = await render([build(10, 'backend', 'main', 10, {})])
      await expand(10)
      expect(rows()[0].querySelector('.collapse-content')?.textContent).toContain('No data')
      expect(rows()[0].querySelector('[data-testid=build-data]')).toBeNull()
    })
  })
})
