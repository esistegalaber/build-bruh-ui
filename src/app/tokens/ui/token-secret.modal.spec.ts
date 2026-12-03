import {ComponentFixture, TestBed} from '@angular/core/testing'
import {TokenSecretModal} from './token-secret.modal'

describe('TokenSecretModal', () => {
  const SECRET = 'bruh_Zf3k9QpA0123456789abcdefghijklmnopqrstuvw'
  let fixture: ComponentFixture<TokenSecretModal>
  let closed: number
  let writeText: ReturnType<typeof vi.fn>
  const byTestId = <T extends HTMLElement = HTMLElement>(id: string) => fixture.nativeElement.querySelector(`[data-testid="${id}"]`) as T
  const text = () => (fixture.nativeElement as HTMLElement).textContent!.replace(/\s+/g, ' ').trim()

  async function render(secret: string | null = SECRET) {
    writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', {value: {writeText}, configurable: true})
    fixture = TestBed.createComponent(TokenSecretModal)
    fixture.componentRef.setInput('secret', secret)
    closed = 0
    fixture.componentInstance.closed.subscribe(() => closed++)
    await fixture.whenStable()
  }

  // TC6
  it('shows the secret in a read-only field, and the warning that it is shown once', async () => {
    await render()
    expect(byTestId('token-secret'), 'the secret field').toBeTruthy()
    const field = byTestId<HTMLInputElement>('token-secret')
    expect(field.value).toBe(SECRET)
    expect(field.readOnly).toBe(true)
    expect(text()).toMatch(/Copy it now: it won['’]t be shown again/)
  })

  // TC6
  it('shows a secret only while it holds one', async () => {
    await render(null)
    expect(byTestId('token-secret')).toBeNull()
    expect(text()).not.toContain('Copy it now')

    fixture.componentRef.setInput('secret', SECRET)
    await fixture.whenStable()
    expect(byTestId('token-secret'), 'the secret field').toBeTruthy()
    expect(byTestId<HTMLInputElement>('token-secret').value).toBe(SECRET)

    fixture.componentRef.setInput('secret', null)
    await fixture.whenStable()
    expect(byTestId('token-secret')).toBeNull()
    expect(text()).not.toContain(SECRET)
  })

  // TC6
  it('copies the secret to the clipboard and says Copied', async () => {
    await render()
    expect(text()).not.toContain('Copied')
    expect(byTestId('token-secret-copy'), 'the Copy button').toBeTruthy()
    byTestId<HTMLButtonElement>('token-secret-copy').click()
    await fixture.whenStable()
    expect(writeText).toHaveBeenCalledWith(SECRET)
    expect(text()).toContain('Copied')
  })

  // TC6
  it('reports that it was closed, and only then', async () => {
    await render()
    expect(closed).toBe(0)
    expect(byTestId('token-secret-close'), 'the Close button').toBeTruthy()
    byTestId<HTMLButtonElement>('token-secret-close').click()
    expect(closed).toBe(1)
  })
})
