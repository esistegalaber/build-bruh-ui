import {TestBed} from '@angular/core/testing'
import {provideRouter} from '@angular/router'
import {RouterTestingHarness} from '@angular/router/testing'
import {LoginPage} from './login.page'

describe('LoginPage', () => {
  const GITHUB_START = '/api/auth/oauth2/authorization/github'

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
      gitlabButton: () => Array.from(el.querySelectorAll('button')).find((b) => text(b)?.includes('GitLab')) as HTMLButtonElement | undefined,
      alert: () => el.querySelector('[role="alert"]'),
      text
    }
  }

  // TC1
  it('offers GitHub as a link to the API, GitLab as a disabled coming-soon button, and no alert', async () => {
    const page = await render('/login')
    expect(page.headings()).toContain('Sign in')
    expect(page.githubLink()?.getAttribute('href')).toBe(GITHUB_START)
    const gitlab = page.gitlabButton()
    expect(gitlab, 'GitLab button').toBeTruthy()
    expect(gitlab?.disabled).toBe(true)
    expect(page.text(gitlab)).toContain('Coming soon')
    expect(page.alert()).toBeNull()
  })

  // TC2
  it('says that the sign-in did not work after a failed or cancelled one, and still offers GitHub', async () => {
    const page = await render('/login?error')
    expect(page.text(page.alert())).toBe("Sign-in didn't work. Please try again.")
    expect(page.githubLink()?.getAttribute('href')).toBe(GITHUB_START)
  })
})
