import {TestBed} from '@angular/core/testing'
import {AppLocation} from './app.location'

describe('AppLocation', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('hands the address to window.location.assign', () => {
    const assign = vi.fn()
    vi.stubGlobal('location', {assign})
    TestBed.inject(AppLocation).assign('/login')
    expect(assign).toHaveBeenCalledWith('/login')
  })
})
