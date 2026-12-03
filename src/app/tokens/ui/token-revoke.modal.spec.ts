import {ComponentFixture, TestBed} from '@angular/core/testing'
import {TokenRevokeModal} from './token-revoke.modal'
import {IToken} from '../../core'
import {aToken} from '../../../testing/data'

describe('TokenRevokeModal', () => {
  let fixture: ComponentFixture<TokenRevokeModal>
  let confirmed: IToken[]
  let cancelled: number
  const byTestId = (id: string) => fixture.nativeElement.querySelector(`[data-testid="${id}"]`) as HTMLElement
  const text = () => (fixture.nativeElement as HTMLElement).textContent!.replace(/\s+/g, ' ').trim()

  async function render(token: IToken | null) {
    fixture = TestBed.createComponent(TokenRevokeModal)
    fixture.componentRef.setInput('token', token)
    confirmed = []
    cancelled = 0
    fixture.componentInstance.confirmed.subscribe((t) => confirmed.push(t))
    fixture.componentInstance.cancelled.subscribe(() => cancelled++)
    await fixture.whenStable()
  }

  it('is closed without a token', async () => {
    await render(null)
    expect(byTestId('token-revoke-confirm')).toBeNull()
    expect(text()).not.toContain('Revoke')
  })

  it('names the token and warns, and confirms with it', async () => {
    const token = aToken({name: 'Jenkins'})
    await render(token)
    expect(text()).toContain('Revoke Jenkins? Pipelines using it stop working.')
    byTestId('token-revoke-confirm').click()
    expect(confirmed).toEqual([token])
    expect(cancelled).toBe(0)
  })

  it('moves the focus to Cancel when it opens', async () => {
    await render(aToken())
    expect(document.activeElement).toBe(byTestId('token-revoke-cancel'))
  })

  it.each(['token-revoke-cancel'])('reports cancel from %s, and only that', async (id) => {
    await render(aToken())
    byTestId(id).click()
    expect(cancelled).toBe(1)
    expect(confirmed).toEqual([])
  })
})
