import {TestBed} from '@angular/core/testing'
import {provideRouter} from '@angular/router'
import {RouterTestingHarness} from '@angular/router/testing'
import {LoginPage} from './login.page'

describe('LoginPage', () => {
  const GITHUB_START = '/api/auth/oauth2/authorization/github'
  const GITLAB_START = '/api/auth/oauth2/authorization/gitlab'
  const BITBUCKET_START = '/api/auth/oauth2/authorization/bitbucket'

  async function render(url: string) {
    TestBed.configureTestingModule({providers: [provideRouter([{path: 'login', component: LoginPage}])]})
    const harness = await RouterTestingHarness.create()
    await harness.navigateByUrl(url, LoginPage)
    const el = harness.routeNativeElement as HTMLElement
    const text = (node: Element | null | undefined) => node?.textContent?.replace(/\s+/g, ' ').trim()
    return {
      el,
      headings: () => Array.from(el.querySelectorAll('h1, h2, h3')).map(text),
      githubLink: () => Array.from(el.querySelectorAll('a')).find((a) => text(a)?.includes('GitHub')) as HTMLAnchorElement | undefined,
      byTestId: (id: string) => el.querySelector(`[data-testid="${id}"]`) as HTMLElement | null,
      alert: () => el.querySelector('[role="alert"]'),
      text
    }
  }

  // TC1 (task 02-gitlab-button)
  it('offers GitLab as an enabled link to the API, without "Coming soon"', async () => {
    const page = await render('/login')
    const gitlab = page.byTestId('sign-in-gitlab')
    expect(gitlab, 'the GitLab sign-in').toBeTruthy()
    expect(gitlab?.tagName, 'a link').toBe('A')
    expect(gitlab?.getAttribute('href')).toBe(GITLAB_START)
    expect(gitlab?.hasAttribute('disabled'), 'disabled attribute').toBe(false)
    expect(gitlab?.getAttribute('aria-disabled'), 'aria-disabled').not.toBe('true')
    expect(gitlab?.classList.contains('btn-disabled'), 'btn-disabled class').toBe(false)
    expect(page.text(gitlab)).toContain('GitLab')
    expect(page.text(page.el)).not.toContain('Coming soon')
  })

  // TC2 (task 02-gitlab-button, guard)
  it('still offers GitHub as a link to the API, with no alert', async () => {
    const page = await render('/login')
    expect(page.headings()).toContain('Sign in')
    expect(page.byTestId('sign-in-github')?.getAttribute('href')).toBe(GITHUB_START)
    expect(page.githubLink()?.getAttribute('href')).toBe(GITHUB_START)
    expect(page.alert()).toBeNull()
  })

  // TC2
  it('says that the sign-in did not work after a failed or cancelled one, and still offers GitHub', async () => {
    const page = await render('/login?error')
    expect(page.text(page.alert())).toBe("Sign-in didn't work. Please try again.")
    expect(page.githubLink()?.getAttribute('href')).toBe(GITHUB_START)
  })

  // TC1 (task 03-bitbucket-button)
  it('offers Bitbucket as an enabled link to the API', async () => {
    const page = await render('/login')
    const bitbucket = page.byTestId('sign-in-bitbucket')
    expect(bitbucket, 'the Bitbucket sign-in').toBeTruthy()
    expect(bitbucket?.tagName, 'a link').toBe('A')
    expect(bitbucket?.getAttribute('href')).toBe(BITBUCKET_START)
    expect(bitbucket?.hasAttribute('disabled'), 'disabled attribute').toBe(false)
    expect(bitbucket?.getAttribute('aria-disabled'), 'aria-disabled').not.toBe('true')
    expect(bitbucket?.classList.contains('btn-disabled'), 'btn-disabled class').toBe(false)
    expect(page.text(bitbucket)).toBe('Bitbucket')
  })

  // TC2 (task 03-bitbucket-button, guard)
  it('still links GitHub and GitLab to their sign-in paths', async () => {
    const page = await render('/login')
    expect(page.byTestId('sign-in-github')?.getAttribute('href')).toBe(GITHUB_START)
    expect(page.byTestId('sign-in-gitlab')?.getAttribute('href')).toBe(GITLAB_START)
  })

  // TC3 (task 03-bitbucket-button, guard)
  it('shows the sign-in failed alert on /login?error', async () => {
    const page = await render('/login?error')
    expect(page.text(page.alert())).toBe("Sign-in didn't work. Please try again.")
  })

  // TC9 (task sign-in-and-team-header)
  const EXPIRED = 'Your session has ended. Please sign in again.'

  it('says that the session has ended on /login?expired, and still offers GitHub', async () => {
    const page = await render('/login?expired')
    expect(page.text(page.el)).toContain(EXPIRED)
    expect(page.text(page.el)).not.toContain("Sign-in didn't work")
    expect(page.githubLink()?.getAttribute('href')).toBe(GITHUB_START)
  })

  // TC9
  it.each(['/login', '/login?error'])('does not say that the session has ended on %s', async (url) => {
    const page = await render(url)
    expect(page.text(page.el)).not.toContain('session has ended')
  })
})
