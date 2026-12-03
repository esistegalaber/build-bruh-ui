import {ComponentFixture, TestBed} from '@angular/core/testing'
import {TokenForm} from './token.form'

describe('TokenForm clearing and hints', () => {
  let fixture: ComponentFixture<TokenForm>
  const field = () => fixture.nativeElement.querySelector('[data-testid="token-name"]') as HTMLInputElement

  async function type(value: string) {
    field().value = value
    field().dispatchEvent(new Event('input'))
    await fixture.whenStable()
  }

  beforeEach(async () => {
    fixture = TestBed.createComponent(TokenForm)
    await fixture.whenStable()
  })

  it('keeps the name while the request runs or fails, and clears it once the token was created', async () => {
    await type('Jenkins')
    fixture.componentRef.setInput('creating', true)
    await fixture.whenStable()
    fixture.componentRef.setInput('creating', false)
    await fixture.whenStable()
    expect(field().value).toBe('Jenkins')

    fixture.componentRef.setInput('created', true)
    await fixture.whenStable()
    expect(field().value).toBe('')
  })

  it('says so when the name is longer than 100 characters', async () => {
    await type('x'.repeat(101))
    expect(fixture.nativeElement.textContent).toContain('at most 100 characters')
    await type('x'.repeat(100))
    expect(fixture.nativeElement.textContent).not.toContain('at most 100 characters')
  })
})
