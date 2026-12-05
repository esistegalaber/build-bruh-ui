import {TestBed} from '@angular/core/testing'
import {DeploymentList} from './deployment.list'
import {IDeployment} from '../../core'
import {build, someServers} from '../../../testing/data'
import {inTimeZone} from '../../../testing/timezone'

describe('DeploymentList', () => {
  const deployment = (id: number, serverName: string, builds: number): IDeployment => ({
    id, serverName, deployedAt: new Date(Date.now() - 3 * 24 * 3600 * 1000).toISOString(),
    builds: Array.from({length: builds}, (_, i) => build(100 * id + i, `service-${i + 1}`, 'main', i + 1)),
    data: {}
  })

  async function render(deployments: IDeployment[]) {
    const fixture = TestBed.createComponent(DeploymentList)
    fixture.componentRef.setInput('deployments', deployments)
    fixture.componentRef.setInput('servers', someServers())
    await fixture.whenStable()
    const el = fixture.nativeElement as HTMLElement
    return {el, rows: () => Array.from(el.querySelectorAll('[data-testid=row-of-deployment]')) as HTMLElement[]}
  }

  it('shows server, nickname, relative and exact time and the number of builds', async () => {
    const {rows} = await render([deployment(1, 'testserver', 3)])
    const text = rows()[0].querySelector('.collapse-title')!.textContent!.replace(/\s+/g, ' ')
    expect(text).toContain('testserver · Tester')
    expect(text).toContain('3 days ago')
    expect(text).toMatch(/\d{4}/)
    expect(rows()[0].querySelector('[data-testid=builds-of-deployment]')?.textContent?.trim()).toBe('3 builds')
  })

  it('keeps a deployment with many builds to one line, with the builds in the expandable part', async () => {
    const {rows} = await render([deployment(1, 'staging', 20), deployment(2, 'prod-1', 1)])
    expect(rows()[0].querySelector('[data-testid=builds-of-deployment]')?.textContent?.trim()).toBe('20 builds')
    expect(rows()[0].querySelector('.collapse-title [data-testid^=build-]')).toBeNull()
    expect(rows()[0].querySelectorAll('.collapse-content [data-testid=build-row]')).toHaveLength(20)
    expect(rows()[1].querySelector('[data-testid=builds-of-deployment]')?.textContent?.trim()).toBe('1 build')
    // prod-1 isn't among the known servers, so it has no nickname
    expect(rows()[1].querySelector('.collapse-title .font-semibold')?.textContent?.trim()).toBe('prod-1')
  })

  it('has an accessible expand checkbox', async () => {
    const {el} = await render([deployment(1, 'testserver', 1)])
    expect(el.querySelector('[data-testid=deployment-1]')?.getAttribute('aria-label')).toBe('Show the builds of the deployment to testserver')
  })

  describe.each([
    ['Europe/Berlin', 'Nov 22, 2026, 8:42 PM'],
    ['America/New_York', 'Nov 22, 2026, 2:42 PM'],
    ['Asia/Tokyo', 'Nov 23, 2026, 4:42 AM']
  ])('in %s', (timeZone, shown) => {
    inTimeZone(timeZone)

    it('shows the time of the deployment, which the API sends in UTC, in the browser\'s timezone', async () => {
      const {rows} = await render([{...deployment(1, 'testserver', 1), deployedAt: '2026-11-22T19:42:48Z'}])
      expect(rows()[0].querySelector('.collapse-title')!.textContent!.replace(/\s+/g, ' ')).toContain(`· ${shown}`)
    })
  })
})
