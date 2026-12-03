import {ComponentFixture, TestBed} from '@angular/core/testing'
import {TokenForm} from './token.form'

describe('TokenForm', () => {
  let fixture: ComponentFixture<TokenForm>
  let created: string[]
  const byTestId = <T extends HTMLElement = HTMLElement>(id: string) => fixture.nativeElement.querySelector(`[data-testid="${id}"]`) as T

  async function render(creating = false) {
    fixture = TestBed.createComponent(TokenForm)
    fixture.componentRef.setInput('creating', creating)
    created = []
    fixture.componentInstance.create.subscribe((name) => created.push(name))
    await fixture.whenStable()
  }

  async function submit(name: string) {
    expect(byTestId('token-name'), 'the name field').toBeTruthy()
    const field = byTestId<HTMLInputElement>('token-name')
    field.value = name
    field.dispatchEvent(new Event('input'))
    await fixture.whenStable()
    expect(byTestId('token-create'), 'the Create button').toBeTruthy()
    byTestId<HTMLButtonElement>('token-create').click()
    await fixture.whenStable()
  }

  // TC4
  it.each([
    ['empty', ''],
    ['blank', '   '],
    ['101 characters long', 'x'.repeat(101)],
    ['101 characters long once trimmed', ' ' + 'x'.repeat(101) + ' ']
  ])('does not submit a name that is %s', async (_, name) => {
    await render()
    await submit(name)
    expect(created).toEqual([])
  })

  // TC4
  it.each([
    ['a name', 'Jenkins', 'Jenkins'],
    ['a name with spaces around it', '  Jenkins prod  ', 'Jenkins prod'],
    ['a name of 100 characters', 'x'.repeat(100), 'x'.repeat(100)],
    ['a name of 100 characters once trimmed', ' ' + 'x'.repeat(100) + ' ', 'x'.repeat(100)]
  ])('submits %s, trimmed', async (_, name, trimmed) => {
    await render()
    await submit(name)
    expect(created).toEqual([trimmed])
  })

  // TC4
  it('disables Create while the request runs, and does not submit then', async () => {
    await render(true)
    expect(byTestId<HTMLButtonElement>('token-create'), 'the Create button').toBeTruthy()
    expect(byTestId<HTMLButtonElement>('token-create').disabled).toBe(true)
    await submit('Jenkins')
    expect(created).toEqual([])
  })

  // TC4
  it('enables Create again when the request is done', async () => {
    await render(true)
    fixture.componentRef.setInput('creating', false)
    await fixture.whenStable()
    expect(byTestId<HTMLButtonElement>('token-create'), 'the Create button').toBeTruthy()
    expect(byTestId<HTMLButtonElement>('token-create').disabled).toBe(false)
  })
})
