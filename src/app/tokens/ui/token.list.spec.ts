import {ComponentFixture, TestBed} from '@angular/core/testing'
import {TokenList} from './token.list'
import {IToken} from '../../core'
import {aToken} from '../../../testing/data'
import {deepFreeze} from '../../../testing/freeze'
import {inTimeZone} from '../../../testing/timezone'

/** Whether the text shows the date in one of the usual formats (2026-12-03, Dec 3, 2026, 3 Dec 2026, 12/3/2026, 3.12.2026). */
function showsDate(text: string, year: number, month: number, day: number): boolean {
  const name = new Date(Date.UTC(year, month - 1, day)).toLocaleString('en-US', {month: 'short', timeZone: 'UTC'})
  const longName = new Date(Date.UTC(year, month - 1, day)).toLocaleString('en-US', {month: 'long', timeZone: 'UTC'})
  const pad = (n: number) => String(n).padStart(2, '0')
  return [
    `${year}-${pad(month)}-${pad(day)}`, `${name} ${day}, ${year}`, `${longName} ${day}, ${year}`, `${day} ${name} ${year}`,
    `${day} ${longName} ${year}`, `${month}/${day}/${year}`, `${pad(month)}/${pad(day)}/${year}`, `${day}.${month}.${year}`,
    `${pad(day)}.${pad(month)}.${year}`
  ].some((shown) => text.includes(shown))
}

describe('TokenList', () => {
  inTimeZone('UTC')

  let fixture: ComponentFixture<TokenList>
  let revoked: IToken[]
  const rows = () => Array.from(fixture.nativeElement.querySelectorAll('[data-testid="token-row"]')) as HTMLElement[]
  const text = (element: Element) => element.textContent!.replace(/\s+/g, ' ').trim()

  const active = aToken({id: 2, name: 'Jenkins', prefix: 'Zf3k9QpA', createdAt: '2026-12-03T12:00:00Z', createdBy: 'octocat'})
  const revokedToken = aToken({id: 1, name: 'Old pipeline', prefix: 'Q1w2E3r4', createdAt: '2026-11-01T12:00:00Z', createdBy: 'hubot',
    revokedAt: '2026-12-05T12:00:00Z'})

  async function render(tokens: IToken[]) {
    fixture = TestBed.createComponent(TokenList)
    fixture.componentRef.setInput('tokens', deepFreeze(structuredClone(tokens)))
    revoked = []
    fixture.componentInstance.revoke.subscribe((token) => revoked.push(token))
    await fixture.whenStable()
  }

  // TC2
  it('shows a row per token, in the order given, with its name, prefix, creation and status', async () => {
    await render([active, revokedToken])
    expect(rows(), 'the rows').toHaveLength(2)
    expect(rows().map((row) => text(row).includes('Jenkins'))).toEqual([true, false])
    const first = text(rows()[0])
    expect(first).toContain('Jenkins')
    expect(first).toContain('bruh_Zf3k9QpA…')
    expect(first).toContain('octocat')
    expect(showsDate(first, 2026, 12, 3), `the creation date in "${first}"`).toBe(true)
    expect(first).toContain('Active')
    expect(first).not.toContain('Revoked')
  })

  // TC2
  it('mutes a revoked token, shows "Revoked <date>" and offers no Revoke button', async () => {
    await render([active, revokedToken])
    expect(rows(), 'the rows').toHaveLength(2)
    const [activeRow, revokedRow] = rows()
    const shown = text(revokedRow)
    expect(shown).toContain('Old pipeline')
    expect(shown).toContain('bruh_Q1w2E3r4…')
    expect(shown).toContain('hubot')
    expect(showsDate(shown, 2026, 11, 1), `the creation date in "${shown}"`).toBe(true)
    expect(shown).toMatch(/Revoked/)
    expect(showsDate(shown.slice(shown.indexOf('Revoked')), 2026, 12, 5), `the revocation date after "Revoked" in "${shown}"`).toBe(true)
    expect(shown).not.toContain('Active')
    expect(revokedRow.classList, 'the revoked row is muted').toContain('opacity-60')
    expect(revokedRow.querySelector('[data-testid="token-revoke"]'), 'a Revoke button on the revoked row').toBeNull()
    expect(activeRow.classList).not.toContain('opacity-60')
    expect(activeRow.querySelector('[data-testid="token-revoke"]'), 'a Revoke button on the active row').toBeTruthy()
  })

  // TC7
  it('reports the token of the Revoke button that was clicked', async () => {
    await render([active, revokedToken])
    expect(rows(), 'the rows').toHaveLength(2)
    expect(rows()[0].querySelector<HTMLButtonElement>('[data-testid="token-revoke"]'), 'the Revoke button').toBeTruthy()
    rows()[0].querySelector<HTMLButtonElement>('[data-testid="token-revoke"]')!.click()
    expect(revoked).toEqual([active])
  })

  // TC3
  it('says "No tokens yet" for an empty list', async () => {
    await render([])
    expect(rows()).toHaveLength(0)
    expect(text(fixture.nativeElement)).toContain('No tokens yet')
  })

  it('does not say "No tokens yet" while there are tokens', async () => {
    await render([active])
    expect(rows(), 'the rows').toHaveLength(1)
    expect(text(fixture.nativeElement)).not.toContain('No tokens yet')
  })
})
