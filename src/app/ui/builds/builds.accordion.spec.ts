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
    // The legacy labels in this fixture are part of the object, so the JSON of the whole build shows them (show-build-json):
    // what must not appear is a chip or badge for them.
    expect(rows()[0].querySelector('.collapse-content .badge'), 'a badge in the expandable part').toBeNull()
    expect(rows()[0].querySelector('.collapse-content bb-label-chip'), 'a label chip in the expandable part').toBeNull()
  })

  // show-build-json TC2
  it('shows no "Build Bruh ID" field and no "Data" heading in the expandable part', async () => {
    const {rows, expand} = await render([build(10, 'backend', 'main', 10, {commit: 'abc'})])
    await expand(10)
    const content = rows()[0].querySelector('.collapse-content') as HTMLElement
    expect(content.textContent, 'the ID field label').not.toContain('Build Bruh ID')
    expect(content.querySelectorAll('dt, dd'), 'a definition list for the ID').toHaveLength(0)
    const headings = Array.from(content.querySelectorAll('*')).filter((e) =>
      Array.from(e.childNodes).filter((n) => n.nodeType === Node.TEXT_NODE).map((n) => n.textContent).join('').trim() === 'Data')
    expect(headings, 'a "Data" heading').toHaveLength(0)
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

  // data-contract-copy TC3 (adjusted by show-build-json: the JSON of the whole build may name the legacy labels, the chips must stay away)
  it('shows no label chip when a row is expanded', async () => {
    const {el, rows, expand} = await render([
      buildWith(10, [['integration-test', 'broken'], ['jenkins-build', 'http://j/1'], ['part-of-build-set', 'main']])])
    await expand(10)
    expect((el.querySelector('[data-testid=build-10]') as HTMLInputElement).checked, 'expanded').toBe(true)
    expect(el.querySelector('[data-testid=label-chip]'), 'a label chip').toBeNull()
    expect(el.querySelector('bb-label-chip'), 'a bb-label-chip').toBeNull()
    expect(el.querySelector('[data-testid=label-link]'), 'a label link').toBeNull()
    expect(rows()[0].querySelector('.collapse-content .badge'), 'a badge in the expandable part').toBeNull()
  })

  describe('one-line title', () => {
    // The element whose own text is exactly the given text (an icon inside it doesn't count).
    function showing(root: HTMLElement, text: string): HTMLElement {
      return Array.from(root.querySelectorAll('*')).find((e) =>
        Array.from(e.childNodes).filter((n) => n.nodeType === Node.TEXT_NODE).map((n) => n.textContent).join('').trim() === text) as HTMLElement
    }
    // The element, then its ancestors up to and including the title.
    function chain(start: HTMLElement, title: HTMLElement): HTMLElement[] {
      const list: HTMLElement[] = []
      for (let e: HTMLElement | null = start; e; e = e.parentElement) {
        list.push(e)
        if (e === title) break
      }
      return list
    }
    // The closest element that holds both.
    function lineOf(a: HTMLElement, b: HTMLElement): HTMLElement {
      let e: HTMLElement | null = a
      while (e && !e.contains(b)) e = e.parentElement
      return e as HTMLElement
    }
    const classesOf = (list: HTMLElement[]) => list.flatMap((e) => Array.from(e.classList))
    // The visible texts of the title in document order, with the element each one sits in.
    function texts(title: HTMLElement): {text: string, parent: HTMLElement}[] {
      const walker = document.createTreeWalker(title, NodeFilter.SHOW_TEXT)
      const found: {text: string, parent: HTMLElement}[] = []
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        const text = n.textContent?.trim()
        if (text) found.push({text, parent: n.parentElement as HTMLElement})
      }
      return found
    }
    async function title() {
      const {rows} = await render([buildWith(10)])
      return rows()[0].querySelector('.collapse-title') as HTMLElement
    }
    // The column tracks a list defines with a `grid-cols-[...]` class or a `grid-template-columns` style, split at the top level.
    function columnsOf(el: HTMLElement): string[] | undefined {
      const fromClass = Array.from(el.classList).map((c) => /^grid-cols-\[(.+)\]$/.exec(c)?.[1]).find((v) => v)
      const fromStyle = /grid-template-columns:\s*([^;]+)/.exec(el.getAttribute('style') ?? '')?.[1]
      const value = fromClass ?? fromStyle
      if (!value) return undefined
      const tracks: string[] = []
      let depth = 0
      let current = ''
      for (const ch of value.replaceAll('_', ' ')) {
        if (ch === '(') depth++
        if (ch === ')') depth--
        if (ch === ' ' && depth === 0) {
          if (current) tracks.push(current)
          current = ''
        } else {
          current += ch
        }
      }
      if (current) tracks.push(current)
      return tracks
    }
    async function twoRows() {
      const {rows} = await render([build(10, 'backend', 'main', 10, {}), build(3, 'ui-long-name', 'feature/x', 3, {})])
      const titles = rows().map((r) => r.querySelector('.collapse-title') as HTMLElement)
      return {rows: rows(), titles, list: lineOf(rows()[0], rows()[1])}
    }

    // align-build-row-columns TC1
    it('defines shared columns on the list and takes them over in every row title with subgrid', async () => {
      const {titles, list} = await twoRows()
      expect(list.classList.contains('grid'), 'the list is a grid').toBe(true)
      const tracks = columnsOf(list)
      expect(tracks, 'the columns of the list').toBeDefined()
      expect(tracks, 'icon, project, icon, branch, #N').toHaveLength(5)
      expect(tracks![3], 'the branch column may shrink and takes the rest').toMatch(/1fr/)
      for (const t of titles) {
        expect(t.classList.contains('grid'), 'a row title is a grid').toBe(true)
        const subgrid = Array.from(t.classList).some((c) => c.includes('subgrid')) || /grid-template-columns:\s*subgrid/.test(t.getAttribute('style') ?? '')
        expect(subgrid, 'a row title takes over the columns with subgrid').toBe(true)
        expect(Array.from(t.children).map((c) => c.textContent?.trim()), 'one cell per column').toHaveLength(5)
      }
      expect(Array.from(titles[1].children).map((c) => c.textContent?.trim()), 'the cells in column order')
        .toEqual(['folder', 'ui-long-name', 'call_split', 'feature/x', '#3'])
    })

    // align-build-row-columns TC2
    it('caps the project column at about half the width and truncates the project in its cell', async () => {
      const {titles, list} = await twoRows()
      const tracks = columnsOf(list)
      expect(tracks, 'the columns of the list').toBeDefined()
      const percents = Array.from((tracks?.[1] ?? '').matchAll(/(\d+(?:\.\d+)?)%/g)).map((m) => Number(m[1]))
      expect(percents.some((p) => p >= 40 && p <= 60), 'the project column is capped at about 50%').toBe(true)
      const project = showing(titles[0], 'backend')
      expect(project, 'the element showing the project').toBeTruthy()
      const classes = classesOf(chain(project, titles[0]).slice(0, -1))
      expect(classes, 'the project cell may shrink').toContain('min-w-0')
      expect(classes, 'the project cell cuts its text').toContain('truncate')
    })

    // build-row-on-one-line TC1, adjusted by align-build-row-columns TC3 (guard): the line may be a grid now
    it('puts the project and the branch on one line that does not wrap', async () => {
      const t = await title()
      const project = showing(t, 'backend')
      const branch = showing(t, 'main')
      expect(project, 'the element showing the project').toBeTruthy()
      expect(branch, 'the element showing the branch').toBeTruthy()
      const line = lineOf(project, branch)
      expect(line, 'an element holding both').toBeTruthy()
      expect(['flex', 'inline-flex', 'grid', 'inline-grid'].some((c) => line.classList.contains(c)), 'a flex or grid line').toBe(true)
      const wrapping = classesOf([...chain(project, t), ...chain(branch, t)]).filter((c) => /^(flex-col|flex-wrap|flex-col-reverse|flex-wrap-reverse)$/.test(c))
      expect(wrapping, 'classes that stack or wrap the line').toEqual([])
    })

    // build-row-on-one-line TC2
    it('shows an aria-hidden folder icon right before the project and no inventory_2 icon', async () => {
      const t = await title()
      const shown = texts(t)
      const at = shown.findIndex((s) => s.text === 'backend')
      expect(at, 'the project text').toBeGreaterThan(-1)
      const before = shown[at - 1]
      expect(before?.text, 'the text right before the project').toBe('folder')
      expect(before.parent.classList.contains('material-icons'), 'a Material icon').toBe(true)
      expect(before.parent.closest('[aria-hidden=true]'), 'an aria-hidden icon').toBeTruthy()
      expect(t.textContent, 'the old tile').not.toContain('inventory_2')
    })

    // build-row-on-one-line TC3, part of align-build-row-columns TC3 (guard)
    it('titles the project and the branch with their full text and truncates the branch', async () => {
      const t = await title()
      const project = showing(t, 'backend')
      const branch = showing(t, 'main')
      const line = lineOf(project, branch)
      // The element itself or an ancestor below the line may carry the attribute or the class.
      const own = (start: HTMLElement) => chain(start, t).slice(0, chain(start, t).indexOf(line))
      expect(own(project).map((e) => e.getAttribute('title')), 'the title of the project').toContain('backend')
      expect(own(branch).map((e) => e.getAttribute('title')), 'the title of the branch').toContain('main')
      const branchClasses = classesOf(own(branch))
      expect(branchClasses, 'the branch cuts its text').toContain('truncate')
      expect(branchClasses, 'the branch may shrink').toContain('min-w-0')
    })

    // build-row-on-one-line TC4, align-build-row-columns TC4, show-build-json TC4 (guard)
    it('guard: still shows project, branch and build number and names the toggle after them', async () => {
      const {el, rows} = await render([buildWith(10)])
      const t = rows()[0].querySelector('.collapse-title') as HTMLElement
      const shown = texts(t).map((s) => s.text)
      expect(shown).toContain('backend')
      expect(shown).toContain('main')
      expect(shown).toContain('#10')
      expect(el.querySelector('[data-testid=build-10]')?.getAttribute('aria-label')).toBe('Show the data of backend main #10')
    })

    // build-row-on-one-line TC5, align-build-row-columns TC4 (guard)
    it('guard: gives the project and the branch the same text style', async () => {
      const t = await title()
      const textStyle = (e: HTMLElement) => Array.from(new Set(classesOf(chain(e, t)).filter((c) => /^(text-|font-)/.test(c)))).sort()
      const project = showing(t, 'backend')
      const branch = showing(t, 'main')
      expect(project, 'the element showing the project').toBeTruthy()
      expect(branch, 'the element showing the branch').toBeTruthy()
      expect(textStyle(project)).toContain('font-semibold')
      expect(textStyle(branch)).toEqual(textStyle(project))
    })
  })

  describe('data', () => {
    const data = {
      revision: 'e6859b79b73630f6250f569a',
      tests: {integration: {status: 'ok', suites: [{name: 'unit', passed: 12}, {name: 'e2e', passed: 3}]}},
      tags: ['nightly', 'release']
    }

    // show-build-json TC1 (replaces show-data TC1: the whole build, not only its data)
    it('shows the whole build of an expanded row as pretty-printed JSON', async () => {
      const b = build(42, 'backend', 'main', 10, {commit: 'abc'})
      const {rows, expand} = await render([b])
      await expand(42)
      const shown = rows()[0].querySelector('[data-testid=build-data]')
      expect(shown, 'the build JSON').toBeTruthy()
      expect(shown?.textContent).toBe(JSON.stringify(b, null, 2))
    })

    // show-build-json TC3 (replaces show-data TC2: no "No data")
    it('shows the JSON of a build with empty data, with "data": {} and no "No data"', async () => {
      const {rows, expand} = await render([build(10, 'backend', 'main', 10, {})])
      await expand(10)
      const shown = rows()[0].querySelector('[data-testid=build-data]')
      expect(shown, 'the build JSON').toBeTruthy()
      expect(shown?.textContent).toContain('"data": {}')
      expect(rows()[0].textContent).not.toContain('No data')
    })
  })
})
