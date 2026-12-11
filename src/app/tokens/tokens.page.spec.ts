import {TestBed} from '@angular/core/testing'
import {provideHttpClient} from '@angular/common/http'
import {HttpTestingController, provideHttpClientTesting} from '@angular/common/http/testing'
import {provideRouter} from '@angular/router'
import {MockStore, provideMockStore} from '@ngrx/store/testing'
import {TokensPage} from './tokens.page'
import {FEATURE_TOKENS, TokensState} from './state/tokens.reducer'
import * as TokenActions from './state/tokens.actions'
import {INITIAL_SESSION_STATE} from '../core/state/session/session.reducer'
import {IToken, SessionStatus} from '../core'
import {aToken, aUser, anOrganisation} from '../../testing/data'
import {inTimeZone} from '../../testing/timezone'

const SECRET = 'bruh_Zf3k9QpA0123456789abcdefghijklmnopqrstuvw'

describe('TokensPage', () => {
  inTimeZone('UTC')

  const jenkins = aToken({id: 42, name: 'Jenkins'})
  const revokedToken = aToken({id: 1, name: 'Old pipeline', revokedAt: '2026-12-05T12:00:00Z'})

  /** the store as it is for a visitor: the session (signed in with these organisations, `active` being the active one) and the tokens feature */
  function stateOf(session: { status: SessionStatus, active?: string | null, organisations?: string[] }, tokens: Partial<TokensState> = {}) {
    const organisations = (session.organisations ?? (session.active ? [session.active] : [])).map((login) => anOrganisation({login}))
    return {
      session: session.status === 'signedIn'
        ? {status: 'signedIn' as const, user: aUser(), organisations, activeOrganisation: session.active ?? null}
        : {...INITIAL_SESSION_STATE, status: session.status},
      [FEATURE_TOKENS]: {tokens: [] as IToken[], createdSecret: null, creating: false, ...tokens}
    }
  }

  async function render(initialState: ReturnType<typeof stateOf>) {
    TestBed.configureTestingModule({
      imports: [TokensPage],
      providers: [provideMockStore({initialState}), provideRouter([]), provideHttpClient(), provideHttpClientTesting()]
    })
    const store = TestBed.inject(MockStore)
    const dispatched = vi.spyOn(store, 'dispatch')
    const fixture = TestBed.createComponent(TokensPage)
    await fixture.whenStable()
    const el = fixture.nativeElement as HTMLElement
    const text = () => el.textContent!.replace(/\s+/g, ' ').trim()
    const byTestId = <T extends HTMLElement = HTMLElement>(id: string) => el.querySelector(`[data-testid="${id}"]`) as T
    const all = (id: string) => Array.from(el.querySelectorAll(`[data-testid="${id}"]`)) as HTMLElement[]
    /** the element, asserting it is there (so a missing one fails as an assertion) */
    const need = <T extends HTMLElement = HTMLElement>(id: string, what: string) => {
      expect(byTestId(id), what).toBeTruthy()
      return byTestId<T>(id)
    }
    const update = async (state: ReturnType<typeof stateOf>) => {
      store.setState(state)
      await fixture.whenStable()
    }
    return {fixture, store, dispatched, el, text, byTestId, all, need, update}
  }

  const signedIn = (tokens: Partial<TokensState> = {}, active = 'acme') => stateOf({status: 'signedIn', active}, tokens)

  // TC1
  it('asks for the active organisation\'s tokens when it opens', async () => {
    const {dispatched} = await render(signedIn())
    expect(dispatched).toHaveBeenCalledWith(TokenActions.tokensPageOpened())
  })

  // TC2
  it('lists the tokens of the store, with the form above the list', async () => {
    const {all, need, el} = await render(signedIn({tokens: [jenkins, revokedToken]}))
    expect(all('token-row'), 'the token rows').toHaveLength(2)
    expect(all('token-row')[0].textContent).toContain('Jenkins')
    const form = need('token-name', 'the name field')
    expect(form.compareDocumentPosition(el.querySelector('[data-testid="token-row"]')!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  // TC3
  it('says "No tokens yet" when the organisation has none', async () => {
    const {text, all} = await render(signedIn())
    expect(text()).toContain('No tokens yet')
    expect(all('token-row')).toHaveLength(0)
  })

  // TC4
  it.each(['acme', 'beta'])('dispatches create for the active organisation %s with the trimmed name', async (active) => {
    const {dispatched, need, fixture} = await render(signedIn({}, active))
    const field = need<HTMLInputElement>('token-name', 'the name field')
    field.value = '  Jenkins  '
    field.dispatchEvent(new Event('input'))
    await fixture.whenStable()
    need<HTMLButtonElement>('token-create', 'the Create button').click()
    await fixture.whenStable()
    expect(dispatched).toHaveBeenCalledWith(TokenActions.createToken({organisation: active, name: 'Jenkins'}))
  })

  // TC4
  it('disables Create while the create request runs', async () => {
    const {need, update} = await render(signedIn())
    expect(need<HTMLButtonElement>('token-create', 'the Create button').disabled).toBe(false)
    await update(signedIn({creating: true}))
    expect(need<HTMLButtonElement>('token-create', 'the Create button').disabled).toBe(true)
  })

  // TC5
  it('on success clears the field, lists the new token on top and opens the dialog with the secret', async () => {
    const {dispatched, need, byTestId, all, update, fixture} = await render(signedIn({tokens: [revokedToken]}))
    expect(byTestId('token-secret'), 'a secret before anything was created').toBeNull()
    const field = need<HTMLInputElement>('token-name', 'the name field')
    field.value = 'Jenkins'
    field.dispatchEvent(new Event('input'))
    await fixture.whenStable()
    need<HTMLButtonElement>('token-create', 'the Create button').click()
    await fixture.whenStable()
    expect(dispatched).toHaveBeenCalledWith(TokenActions.createToken({organisation: 'acme', name: 'Jenkins'}))
    await update(signedIn({tokens: [revokedToken], creating: true}))

    await update(signedIn({tokens: [jenkins, revokedToken], createdSecret: SECRET, creating: false}))
    expect(all('token-row').map((row) => row.textContent)).toEqual([expect.stringContaining('Jenkins'), expect.stringContaining('Old pipeline')])
    expect(need<HTMLInputElement>('token-name', 'the name field').value).toBe('')
    expect(need<HTMLInputElement>('token-secret', 'the secret field').value).toBe(SECRET)
  })

  // TC6
  it('closing the dialog dispatches secretDismissed, and the dialog is gone once the store has forgotten the secret', async () => {
    const {dispatched, need, byTestId, update} = await render(signedIn({tokens: [jenkins], createdSecret: SECRET}))
    expect(need<HTMLInputElement>('token-secret', 'the secret field').value).toBe(SECRET)
    need<HTMLButtonElement>('token-secret-close', 'the Close button').click()
    expect(dispatched).toHaveBeenCalledWith(TokenActions.secretDismissed())
    await update(signedIn({tokens: [jenkins], createdSecret: null}))
    expect(byTestId('token-secret')).toBeNull()
  })

  // TC6
  it('forgets the secret when the page is left', async () => {
    const {dispatched, fixture} = await render(signedIn({tokens: [jenkins], createdSecret: SECRET}))
    expect(dispatched).not.toHaveBeenCalledWith(TokenActions.tokensPageLeft())
    fixture.destroy()
    expect(dispatched).toHaveBeenCalledWith(TokenActions.tokensPageLeft())
  })

  describe('revoking', () => {
    const open = async () => {
      const page = await render(signedIn({tokens: [jenkins, revokedToken]}))
      expect(page.all('token-revoke'), 'the Revoke buttons').toHaveLength(1)
      page.all('token-revoke')[0].click()
      await page.fixture.whenStable()
      return page
    }

    // TC7
    it('asks first, naming the token', async () => {
      const page = await render(signedIn({tokens: [jenkins, revokedToken]}))
      expect(page.all('token-revoke'), 'the Revoke buttons').toHaveLength(1)
      expect(page.byTestId('token-revoke-confirm'), 'a confirmation before Revoke was clicked').toBeNull()
      page.all('token-revoke')[0].click()
      await page.fixture.whenStable()
      expect(page.dispatched).not.toHaveBeenCalledWith(TokenActions.revokeToken({id: 42}))
      expect(page.need('token-revoke-dialog', 'the confirmation').textContent!.replace(/\s+/g, ' '))
        .toContain('Revoke Jenkins? Pipelines using it stop working.')
      expect(page.need('token-revoke-confirm', 'the Revoke button of the confirmation')).toBeTruthy()
    })

    // TC7
    it('does nothing on cancel', async () => {
      const {dispatched, need, byTestId, fixture} = await open()
      need('token-revoke-cancel', 'the Cancel button').click()
      await fixture.whenStable()
      expect(byTestId('token-revoke-confirm')).toBeNull()
      expect(dispatched).not.toHaveBeenCalledWith(expect.objectContaining({type: TokenActions.revokeToken.type}))
    })

    // TC7
    it('revokes the token on confirm', async () => {
      const {dispatched, need, byTestId, fixture} = await open()
      need('token-revoke-confirm', 'the Revoke button of the confirmation').click()
      await fixture.whenStable()
      expect(dispatched).toHaveBeenCalledWith(TokenActions.revokeToken({id: 42}))
      expect(byTestId('token-revoke-confirm')).toBeNull()
    })

    // TC7
    it('shows the token as revoked once the store has it so, without a Revoke button', async () => {
      const {all, update, text} = await render(signedIn({tokens: [jenkins, revokedToken]}))
      expect(all('token-revoke'), 'the Revoke buttons').toHaveLength(1)
      await update(signedIn({tokens: [{...jenkins, revokedAt: '2026-12-05T12:00:00Z'}, revokedToken]}))
      expect(all('token-revoke')).toHaveLength(0)
      expect(text()).toContain('Revoked')
    })
  })

  // TC3 (task 02-gitlab-button)
  it('has no signed-out view of its own for a signed-out visitor, and calls no API', async () => {
    const {text, byTestId, all} = await render(stateOf({status: 'signedOut'}))
    const http = TestBed.inject(HttpTestingController)
    expect(byTestId('tokens-signed-out'), 'the signed-out view').toBeNull()
    expect(byTestId('tokens-sign-in'), 'the sign-in link').toBeNull()
    expect(text()).not.toContain('Sign in to manage tokens')
    expect(text()).not.toContain('No organisation')
    expect(byTestId('token-name')).toBeNull()
    expect(all('token-row')).toHaveLength(0)
    http.expectNone(() => true)
  })

  // TC9
  it('tells a signed-in user without an organisation so, and calls no API', async () => {
    const {text, byTestId} = await render(stateOf({status: 'signedIn', active: null, organisations: []}))
    const http = TestBed.inject(HttpTestingController)
    expect(text()).toContain('No organisation')
    expect(text()).not.toContain('Sign in to manage tokens')
    expect(byTestId('token-name')).toBeNull()
    http.expectNone(() => true)
  })

  // TC4 (task 03-bitbucket-button; replaces TC5 of 02-gitlab-button)
  it('names GitHub, GitLab and Bitbucket for a signed-in user without an organisation', async () => {
    const {byTestId} = await render(stateOf({status: 'signedIn', active: null, organisations: []}))
    const message = byTestId('tokens-no-organisation')
    expect(message, 'the no-organisation message').toBeTruthy()
    const text = message.textContent!.replace(/\s+/g, ' ')
    expect(text).toContain('GitHub')
    expect(text).toContain('GitLab')
    expect(text).toContain('Bitbucket workspace')
  })
})
