import {ComponentFixture, TestBed} from '@angular/core/testing'
import {Logo} from './logo'

describe('Logo', () => {
  let fixture: ComponentFixture<Logo>

  /** the fill a path gets: its own, else the nearest ancestor's */
  const fillOf = (path: Element) => path.closest('[fill]')?.getAttribute('fill')?.toLowerCase()

  // TC4
  it('fills the pipe with currentColor and the water with #0083EF', async () => {
    TestBed.configureTestingModule({imports: [Logo]})
    fixture = TestBed.createComponent(Logo)
    await fixture.whenStable()
    const svg = (fixture.nativeElement as HTMLElement).querySelector('svg')
    expect(svg, 'the logo SVG').toBeTruthy()
    const fills = Array.from(svg!.querySelectorAll('path')).map(fillOf)
    expect(fills, 'the pipe').toContain('currentcolor')
    expect(fills, 'the water').toContain('#0083ef')
    expect(fills.filter((f) => f !== 'currentcolor' && f !== '#0083ef'), 'any other fill').toEqual([])
  })
})
